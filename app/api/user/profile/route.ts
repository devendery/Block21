import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { verifySessionJwt } from "@/lib/auth/jwt";

function normalizeUsername(input: unknown) {
  const username = typeof input === "string" ? input.trim() : "";
  if (username.length < 3) return { ok: false as const, error: "Username must be at least 3 characters." };
  if (username.length > 24) return { ok: false as const, error: "Username must be 24 characters or less." };
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return { ok: false as const, error: "Username can contain only letters, numbers, and underscores." };
  }
  return { ok: true as const, value: username };
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const address = url.searchParams.get("address")?.trim();
  if (!address || !ethers.isAddress(address)) {
    return NextResponse.json({ username: null }, { status: 200 });
  }

  let supabase;
  try {
    supabase = getSupabaseServerClient();
  } catch {
    return NextResponse.json({ username: null }, { status: 200 });
  }
  let data: any;
  let error: any;
  try {
    const res = await supabase
      .from("users")
      .select("username")
      .eq("wallet_address", address.toLowerCase())
      .maybeSingle();
    data = res.data;
    error = res.error;
  } catch {
    return NextResponse.json({ username: null }, { status: 200 });
  }

  if (error) {
    const msg = typeof error?.message === "string" ? error.message : "";
    if (msg.toLowerCase().includes("fetch failed")) {
      return NextResponse.json({ username: null }, { status: 200 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ username: data?.username ?? null });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get("b21_session")?.value;
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const session = await verifySessionJwt(token);
  const walletAddress = session.address?.toLowerCase();
  if (!walletAddress || !ethers.isAddress(walletAddress)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const normalized = normalizeUsername(body?.username);
  if (!normalized.ok) {
    return NextResponse.json({ error: normalized.error }, { status: 400 });
  }

  let supabase;
  try {
    supabase = getSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "server_not_configured" }, { status: 500 });
  }
  const { error } = await supabase
    .from("users")
    .upsert({ wallet_address: walletAddress, username: normalized.value }, { onConflict: "wallet_address" });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, username: normalized.value });
}
