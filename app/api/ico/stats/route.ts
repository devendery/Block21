import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

type HistoryItem = {
  date: string;
  wallet: string;
  usdt: number;
  tokens: number;
  txHash: string;
  status: string;
};

export async function GET() {
  let supabase;
  try {
    supabase = getSupabaseServerClient();
  } catch {
    return NextResponse.json({ totalRaised: 0, investors: 0, tokensAllocated: 0, history: [] });
  }

  const { data: deposits, error: depositsError } = await supabase
    .from("ico_deposits")
    .select("user_id,usdt_amount_decimal,status")
    .in("status", ["confirmed"])
    .order("detected_at", { ascending: false })
    .limit(5000);
  if (depositsError) return NextResponse.json({ error: depositsError.message }, { status: 500 });

  const totalRaised = (deposits ?? []).reduce((sum, d: any) => sum + Number(d.usdt_amount_decimal ?? 0), 0);
  const investors = new Set((deposits ?? []).map((d: any) => d.user_id)).size;

  const { data: swaps, error: swapsError } = await supabase
    .from("ico_swaps")
    .select("b21_amount_decimal,status,treasury_tx_hash,created_at,users(wallet_address),ico_deposits(usdt_amount_decimal,tx_hash,detected_at)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (swapsError) return NextResponse.json({ error: swapsError.message }, { status: 500 });

  const tokensAllocated = (swaps ?? [])
    .filter((s: any) => (s.status as string) === "sent")
    .reduce((sum: number, s: any) => sum + Number(s.b21_amount_decimal ?? 0), 0);

  const history: HistoryItem[] = (swaps ?? []).map((s: any) => {
    const wallet = (s.users?.wallet_address as string | undefined) ?? "";
    const depositUsdt = Number(s.ico_deposits?.usdt_amount_decimal ?? 0);
    const tokens = Number(s.b21_amount_decimal ?? 0);
    const date = (s.ico_deposits?.detected_at as string | undefined) ?? (s.created_at as string);
    const txHash = (s.treasury_tx_hash as string | undefined) ?? (s.ico_deposits?.tx_hash as string | undefined) ?? "";
    return {
      date,
      wallet,
      usdt: depositUsdt,
      tokens,
      txHash,
      status: (s.status as string) ?? "PENDING",
    };
  });

  return NextResponse.json({
    totalRaised,
    investors,
    tokensAllocated,
    history,
  });
}
