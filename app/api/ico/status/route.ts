import { NextRequest, NextResponse } from "next/server";
import { verifySessionJwt } from "@/lib/auth/jwt";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("b21_session")?.value;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const session = await verifySessionJwt(token);
  const walletAddress = session.address?.toLowerCase();
  if (!walletAddress) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("wallet_address", walletAddress)
    .maybeSingle();
  if (userError) return NextResponse.json({ error: userError.message }, { status: 500 });
  if (!user?.id) return NextResponse.json({ deposits: [], swaps: [] });

  const userId = user.id as string;

  const { data: deposits, error: depositsError } = await supabase
    .from("ico_deposits")
    .select("id,tx_hash,log_index,from_address,to_address,usdt_amount_decimal,block_number,detected_at,confirmed_at,status")
    .eq("user_id", userId)
    .order("detected_at", { ascending: false })
    .limit(50);
  if (depositsError) return NextResponse.json({ error: depositsError.message }, { status: 500 });

  const { data: swaps, error: swapsError } = await supabase
    .from("ico_swaps")
    .select("id,deposit_id,payout_address,b21_amount_decimal,treasury_tx_hash,status,attempts,last_error,created_at,sent_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (swapsError) return NextResponse.json({ error: swapsError.message }, { status: 500 });

  return NextResponse.json({ deposits: deposits ?? [], swaps: swaps ?? [] });
}

