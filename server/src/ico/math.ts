export const USDT_DECIMALS = 6n;
export const B21_DECIMALS = 8n;

export function formatDecimal(amountRaw: bigint, decimals: bigint): string {
  const base = 10n ** decimals;
  const sign = amountRaw < 0n ? "-" : "";
  const v = amountRaw < 0n ? -amountRaw : amountRaw;
  const whole = v / base;
  const frac = v % base;
  if (frac === 0n) return `${sign}${whole.toString()}`;
  const fracStr = frac.toString().padStart(Number(decimals), "0").replace(/0+$/, "");
  return `${sign}${whole.toString()}.${fracStr}`;
}

export function usdtRawToDecimal(usdtRaw: bigint): string {
  return formatDecimal(usdtRaw, USDT_DECIMALS);
}

export function b21RawToDecimal(b21Raw: bigint): string {
  return formatDecimal(b21Raw, B21_DECIMALS);
}

export function b21RawFromUsdtRawAtFixedPrice(usdtRaw: bigint): bigint {
  return (usdtRaw * 100000n) / 12n;
}
