import test from "node:test";
import assert from "node:assert/strict";
import { b21RawFromUsdtRawAtFixedPrice, b21RawToDecimal, usdtRawToDecimal } from "./math";

test("b21RawFromUsdtRawAtFixedPrice converts 1 USDT to 83.33333333 B21 (8 dp)", () => {
  const usdtRaw = 1_000_000n;
  const b21Raw = b21RawFromUsdtRawAtFixedPrice(usdtRaw);
  assert.equal(b21RawToDecimal(b21Raw), "83.33333333");
});

test("usdtRawToDecimal formats USDT 6dp", () => {
  assert.equal(usdtRawToDecimal(12_345_678n), "12.345678");
});
