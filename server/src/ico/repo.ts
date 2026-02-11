import type { SupabaseClient } from "@supabase/supabase-js";

export type DepositAddressRow = {
  id: string;
  user_id: string;
  deposit_address: string;
};

export type DepositRow = {
  id: string;
  user_id: string;
  deposit_address_id: string;
  tx_hash: string;
  log_index: number;
  to_address: string;
  usdt_amount_raw: string;
  usdt_amount_decimal: number;
  block_number: number;
  confirmations_required: number;
  status: string;
};

export type SwapRow = {
  id: string;
  deposit_id: string;
  user_id: string;
  payout_address: string;
  b21_amount_raw: string;
  b21_amount_decimal: number;
  status: string;
  attempts: number;
};

export async function getCursor(
  supabase: SupabaseClient,
  input: { chainId: number; contractAddress: string }
) {
  const contractAddress = input.contractAddress.toLowerCase();
  const { data, error } = await supabase
    .from("chain_cursors")
    .select("last_processed_block")
    .eq("chain_id", input.chainId)
    .eq("contract_address", contractAddress)
    .maybeSingle();
  if (error) throw error;
  return (data?.last_processed_block as number | undefined) ?? 0;
}

export async function setCursor(
  supabase: SupabaseClient,
  input: { chainId: number; contractAddress: string; lastProcessedBlock: number }
) {
  const contractAddress = input.contractAddress.toLowerCase();
  const { error } = await supabase.from("chain_cursors").upsert(
    {
      chain_id: input.chainId,
      contract_address: contractAddress,
      last_processed_block: input.lastProcessedBlock,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "chain_id,contract_address" }
  );
  if (error) throw error;
}

export async function listActiveDepositAddresses(supabase: SupabaseClient): Promise<DepositAddressRow[]> {
  const { data, error } = await supabase
    .from("ico_deposit_addresses")
    .select("id,user_id,deposit_address")
    .eq("active", true);
  if (error) throw error;
  return (data ?? []) as DepositAddressRow[];
}

export async function insertDeposit(
  supabase: SupabaseClient,
  input: {
    userId: string;
    depositAddressId: string;
    txHash: string;
    logIndex: number;
    fromAddress: string;
    toAddress: string;
    usdtAmountRaw: string;
    usdtAmountDecimal: string;
    blockNumber: number;
    confirmationsRequired: number;
  }
) {
  const { error } = await supabase.from("ico_deposits").upsert(
    {
      user_id: input.userId,
      deposit_address_id: input.depositAddressId,
      tx_hash: input.txHash,
      log_index: input.logIndex,
      from_address: input.fromAddress,
      to_address: input.toAddress.toLowerCase(),
      usdt_amount_raw: input.usdtAmountRaw,
      usdt_amount_decimal: input.usdtAmountDecimal,
      block_number: input.blockNumber,
      confirmations_required: input.confirmationsRequired,
      status: "detected",
      detected_at: new Date().toISOString(),
    },
    { onConflict: "tx_hash,log_index" }
  );
  if (error) throw error;
}

export async function markDepositsConfirmed(supabase: SupabaseClient, input: { confirmedBeforeBlock: number }) {
  const { error } = await supabase
    .from("ico_deposits")
    .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
    .eq("status", "detected")
    .lte("block_number", input.confirmedBeforeBlock);
  if (error) throw error;
}

export async function getOrCreateRateSnapshot(
  supabase: SupabaseClient,
  input: { roundId: string; rateUsdtPerB21: string; blockNumber: number | null }
) {
  const { data: existing, error: existingError } = await supabase
    .from("ico_rate_snapshots")
    .select("id")
    .eq("round_id", input.roundId)
    .eq("rate_usdt_per_b21", input.rateUsdtPerB21)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.id) return existing.id as string;

  const { data, error } = await supabase
    .from("ico_rate_snapshots")
    .insert({
      round_id: input.roundId,
      rate_usdt_per_b21: input.rateUsdtPerB21,
      block_number: input.blockNumber,
      created_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function listConfirmedDeposits(supabase: SupabaseClient, limit: number): Promise<DepositRow[]> {
  const { data, error } = await supabase
    .from("ico_deposits")
    .select("id,user_id,deposit_address_id,tx_hash,log_index,to_address,usdt_amount_raw,usdt_amount_decimal,block_number,confirmations_required,status")
    .eq("status", "confirmed")
    .order("confirmed_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as DepositRow[];
}

export async function getUserPayoutAddress(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("users").select("wallet_address").eq("id", userId).single();
  if (error) throw error;
  return data.wallet_address as string;
}

export async function upsertSwap(
  supabase: SupabaseClient,
  input: {
    depositId: string;
    userId: string;
    payoutAddress: string;
    rateSnapshotId: string | null;
    b21AmountRaw: string;
    b21AmountDecimal: string;
  }
) {
  const { error } = await supabase.from("ico_swaps").upsert(
    {
      deposit_id: input.depositId,
      user_id: input.userId,
      payout_address: input.payoutAddress.toLowerCase(),
      rate_snapshot_id: input.rateSnapshotId,
      b21_amount_raw: input.b21AmountRaw,
      b21_amount_decimal: input.b21AmountDecimal,
      status: "queued",
      attempts: 0,
      created_at: new Date().toISOString(),
    },
    { onConflict: "deposit_id" }
  );
  if (error) throw error;
}

export async function fetchQueuedSwaps(supabase: SupabaseClient, limit: number): Promise<SwapRow[]> {
  const { data, error } = await supabase
    .from("ico_swaps")
    .select("id,deposit_id,user_id,payout_address,b21_amount_raw,b21_amount_decimal,status,attempts")
    .in("status", ["queued", "retry"])
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as SwapRow[];
}

export async function markSwapSent(supabase: SupabaseClient, input: { swapId: string; txHash: string }) {
  const { error } = await supabase
    .from("ico_swaps")
    .update({ status: "sent", treasury_tx_hash: input.txHash, sent_at: new Date().toISOString() })
    .eq("id", input.swapId);
  if (error) throw error;
}

export async function markSwapRetry(supabase: SupabaseClient, input: { swapId: string; errorMessage: string }) {
  const { data, error } = await supabase
    .from("ico_swaps")
    .select("attempts")
    .eq("id", input.swapId)
    .single();
  if (error) throw error;
  const attempts = (data.attempts as number) + 1;
  const { error: updError } = await supabase
    .from("ico_swaps")
    .update({ status: "retry", attempts, last_error: input.errorMessage })
    .eq("id", input.swapId);
  if (updError) throw updError;
}

