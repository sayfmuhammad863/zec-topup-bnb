import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createInvoice,
  parseMemo,
  parseZecAmount,
  toSendParams,
} from "../src/invoice.mjs";

const BSC = "0x38c78871EF7f068AaCfc0b3C33124A1cc4e47C41";
const TREASURY_TESTNET = "utest1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq";

test("creates a testnet shielded invoice with private memo carrying BNB address", () => {
  const inv = createInvoice({
    invoiceId: "inv-001",
    treasuryShielded: TREASURY_TESTNET,
    amountZec: "0.01",
    bscAddress: BSC,
  });
  assert.equal(inv.network, "testnet");
  assert.equal(inv.fundingSource, "shielded");
  assert.deepEqual(parseMemo(inv.memo), {
    invoiceId: "inv-001",
    bscAddress: BSC.toLowerCase(),
  });
  assert.deepEqual(toSendParams(inv), {
    to: TREASURY_TESTNET,
    amount: "0.01",
    memo: inv.memo,
    fundingSource: "shielded",
  });
});

test("rejects transparent treasury (would leak payer/amount)", () => {
  assert.throws(
    () =>
      createInvoice({
        invoiceId: "inv-002",
        treasuryShielded: "tmExampleTransparentAddress",
        amountZec: "0.01",
        bscAddress: BSC,
      }),
    /shielded/,
  );
});

test("rejects network mismatch mainnet treasury in testnet mode", () => {
  assert.throws(
    () =>
      createInvoice({
        invoiceId: "inv-003",
        treasuryShielded: "u1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq",
        amountZec: "0.01",
        bscAddress: BSC,
        expectedNetwork: "testnet",
      }),
    /mainnet but expected testnet/,
  );
});

test("amount validation: no floats, no zero, max 8 decimals", () => {
  assert.equal(parseZecAmount("1.50000000"), "1.50000000");
  for (const bad of ["0", "0.000", "-1", "1e-3", "0.000000001", "", 0.01]) {
    assert.throws(() => parseZecAmount(bad));
  }
});

test("rejects bad BNB address and bad invoice id", () => {
  assert.throws(() =>
    createInvoice({
      invoiceId: "inv-004",
      treasuryShielded: TREASURY_TESTNET,
      amountZec: "0.01",
      bscAddress: "0x1234",
    }),
  );
  assert.throws(() =>
    createInvoice({
      invoiceId: "x|bsc:evil",
      treasuryShielded: TREASURY_TESTNET,
      amountZec: "0.01",
      bscAddress: BSC,
    }),
  );
});

test("parseMemo rejects foreign or tampered memos", () => {
  assert.equal(parseMemo("hello"), null);
  assert.equal(parseMemo(`ZTB1|inv:inv-001|bsc:${BSC}|extra:1`), null);
  assert.equal(parseMemo(null), null);
});
