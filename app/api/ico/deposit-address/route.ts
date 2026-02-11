import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { verifySessionJwt } from "@/lib/auth/jwt";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function deriveDepositAddress(mnemonic: string, derivationIndex: number) {
  const path = `m/44'/60'/0'/0/${derivationIndex}`;
  const wallet = ethers.HDNodeWallet.fromPhrase(mnemonic, undefined, path);
  return wallet.address;
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("b21_session")?.value;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const mnemonic = process.env.ICO_HD_MNEMONIC;
  const fallbackDepositAddress = process.env.ICO_FALLBACK_DEPOSIT_ADDRESS;
  if (!mnemonic && fallbackDepositAddress && ethers.isAddress(fallbackDepositAddress)) {
    return NextResponse.json({ depositAddress: fallbackDepositAddress.toLowerCase(), derivationIndex: null });
  }
  if (!mnemonic) return NextResponse.json({ error: "missing_ico_mnemonic" }, { status: 500 });

  const session = await verifySessionJwt(token);
  const walletAddress = session.address?.toLowerCase();
  if (!walletAddress) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = getSupabaseServerClient();

  const { data: userRow, error: userError } = await supabase
    .from("users")
    .upsert({ wallet_address: walletAddress }, { onConflict: "wallet_address" })
    .select("id,wallet_address")
    .single();
  if (userError) return NextResponse.json({ error: userError.message }, { status: 500 });

  const userId = userRow.id as string;

  const { data: existing, error: existingError } = await supabase
    .from("ico_deposit_addresses")
    .select("deposit_address,derivation_index")
    .eq("user_id", userId)
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingError) return NextResponse.json({ error: existingError.message }, { status: 500 });

  if (existing?.deposit_address) {
    return NextResponse.json({
      depositAddress: existing.deposit_address,
      derivationIndex: existing.derivation_index,
    });
  }

  const { data: lastRow, error: lastError } = await supabase
    .from("ico_deposit_addresses")
    .select("derivation_index")
    .order("derivation_index", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) return NextResponse.json({ error: lastError.message }, { status: 500 });

  const nextIndex = ((lastRow?.derivation_index as number | undefined) ?? -1) + 1;
  const depositAddress = deriveDepositAddress(mnemonic, nextIndex).toLowerCase();

  const { error: insertError } = await supabase.from("ico_deposit_addresses").insert({
    user_id: userId,
    deposit_address: depositAddress,
    derivation_index: nextIndex,
    active: true,
  });
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  return NextResponse.json({ depositAddress, derivationIndex: nextIndex });
}
