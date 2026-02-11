import { ethers } from "ethers";
import { getICOConfig } from "./config";
import { b21Abi, usdtAbi } from "./contracts";
import { b21RawFromUsdtRawAtFixedPrice, b21RawToDecimal, usdtRawToDecimal } from "./math";
import { getSupabase } from "./supabase";
import {
  fetchQueuedSwaps,
  getCursor,
  getOrCreateRateSnapshot,
  getUserPayoutAddress,
  insertDeposit,
  listActiveDepositAddresses,
  listConfirmedDeposits,
  markDepositsConfirmed,
  markSwapRetry,
  markSwapSent,
  setCursor,
  upsertSwap,
} from "./repo";

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function toLowerAddress(addr: string) {
  return addr.toLowerCase();
}

export async function runWorker() {
  const config = getICOConfig();
  const supabase = getSupabase(config);
  const provider = new ethers.JsonRpcProvider(config.polygonRpcUrl);
  const chainId = 137;

  const usdtIface = new ethers.Interface(usdtAbi);
  const transferEvent = usdtIface.getEvent("Transfer");
  if (!transferEvent) {
    throw new Error("USDT ABI missing Transfer event");
  }
  const transferTopic = transferEvent.topicHash;

  const treasury = new ethers.Wallet(config.treasuryPrivateKey, provider);
  const b21 = new ethers.Contract(config.b21ContractAddress, b21Abi, treasury);

  let addressMap = new Map<string, { id: string; userId: string }>();
  let lastAddressRefreshAt = 0;

  const refreshAddresses = async () => {
    const rows = await listActiveDepositAddresses(supabase);
    addressMap = new Map(rows.map((r) => [toLowerAddress(r.deposit_address), { id: r.id, userId: r.user_id }]));
    lastAddressRefreshAt = Date.now();
  };

  await refreshAddresses();

  let cursor = await getCursor(supabase, { chainId, contractAddress: config.usdtContractAddress });
  const currentBlock = await provider.getBlockNumber();
  if (cursor === 0) {
    cursor = Math.max(0, currentBlock - 5000);
    await setCursor(supabase, { chainId, contractAddress: config.usdtContractAddress, lastProcessedBlock: cursor });
  }

  for (;;) {
    const head = await provider.getBlockNumber();

    if (Date.now() - lastAddressRefreshAt > 30_000) {
      await refreshAddresses();
    }

    const fromBlock = cursor + 1;
    const toBlock = Math.min(head, fromBlock + config.scanChunkSize - 1);

    if (fromBlock <= toBlock) {
      const logs = await provider.getLogs({
        address: config.usdtContractAddress,
        fromBlock,
        toBlock,
        topics: [transferTopic],
      });

      for (const log of logs) {
        const decoded = usdtIface.parseLog(log);
        if (!decoded) continue;
        const from = toLowerAddress(decoded.args.from as string);
        const to = toLowerAddress(decoded.args.to as string);
        const value = decoded.args.value as bigint;
        const match = addressMap.get(to);
        if (!match) continue;

        await insertDeposit(supabase, {
          userId: match.userId,
          depositAddressId: match.id,
          txHash: log.transactionHash,
          logIndex: log.index,
          fromAddress: from,
          toAddress: to,
          usdtAmountRaw: value.toString(),
          usdtAmountDecimal: usdtRawToDecimal(value),
          blockNumber: log.blockNumber,
          confirmationsRequired: config.confirmationsRequired,
        });
      }

      cursor = toBlock;
      await setCursor(supabase, { chainId, contractAddress: config.usdtContractAddress, lastProcessedBlock: cursor });
    }

    await markDepositsConfirmed(supabase, { confirmedBeforeBlock: head - config.confirmationsRequired });

    const rateSnapshotId = await getOrCreateRateSnapshot(supabase, {
      roundId: "default",
      rateUsdtPerB21: "0.012",
      blockNumber: head,
    });

    const confirmedDeposits = await listConfirmedDeposits(supabase, 200);
    for (const d of confirmedDeposits) {
      const payoutAddress = await getUserPayoutAddress(supabase, d.user_id);
      const usdtRaw = BigInt(d.usdt_amount_raw);
      const b21Raw = b21RawFromUsdtRawAtFixedPrice(usdtRaw);
      await upsertSwap(supabase, {
        depositId: d.id,
        userId: d.user_id,
        payoutAddress,
        rateSnapshotId,
        b21AmountRaw: b21Raw.toString(),
        b21AmountDecimal: b21RawToDecimal(b21Raw),
      });
    }

    const swaps = await fetchQueuedSwaps(supabase, 10);
    for (const s of swaps) {
      try {
        const amount = BigInt(s.b21_amount_raw);
        const tx = await b21.transfer(s.payout_address, amount);
        await tx.wait(1);
        await markSwapSent(supabase, { swapId: s.id, txHash: tx.hash as string });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        await markSwapRetry(supabase, { swapId: s.id, errorMessage: msg.slice(0, 500) });
      }
    }

    await sleep(5000);
  }
}

runWorker().catch((e) => {
  console.error(e);
  process.exit(1);
});
