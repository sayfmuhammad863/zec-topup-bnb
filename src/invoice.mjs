// ZecTopUpBNB invoice core.
// A payer funds a BNB Chain wallet by sending a shielded ZEC payment to a
// treasury shielded address. The private memo (visible only to the recipient)
// carries the BNB payout address + invoice id, so the public Zcash chain
// reveals neither payer, amount, nor the BNB destination.
// Settlement on BNB Chain is performed by the treasury after seeing the memo;
// this module never claims an automatic bridge.

export const MEMO_MAX_BYTES = 512;
const BSC_ADDRESS = /^0x[0-9a-fA-F]{40}$/;
// Shielded recipients only: unified (u1/utest1) or Sapling (zs/ztestsapling).
const SHIELDED = /^(utest1|u1|ztestsapling1|zs1)[0-9a-z]+$/i;
const AMOUNT = /^(0|[1-9]\d*)(\.\d{1,8})?$/;

export function isBscAddress(value) {
  return typeof value === "string" && BSC_ADDRESS.test(value);
}

export function isShieldedAddress(value) {
  return typeof value === "string" && SHIELDED.test(value.trim());
}

export function networkOfShielded(value) {
  if (!isShieldedAddress(value)) return null;
  const v = value.trim().toLowerCase();
  return v.startsWith("utest1") || v.startsWith("ztestsapling1")
    ? "testnet"
    : "mainnet";
}

/** Validate a decimal ZEC string; returns canonical string or throws. */
export function parseZecAmount(value) {
  if (typeof value !== "string" || !AMOUNT.test(value.trim())) {
    throw new Error("amount must be a decimal ZEC string, max 8 decimals");
  }
  const v = value.trim();
  // Reject zero without floating point.
  if (/^0(\.0+)?$/.test(v)) throw new Error("amount must be greater than zero");
  return v;
}

export function buildMemo({ invoiceId, bscAddress }) {
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(invoiceId ?? "")) {
    throw new Error("invoiceId must be 4-32 chars [A-Za-z0-9_-]");
  }
  if (!isBscAddress(bscAddress)) throw new Error("invalid BNB Chain address");
  const memo = `ZTB1|inv:${invoiceId}|bsc:${bscAddress.toLowerCase()}`;
  if (new TextEncoder().encode(memo).length > MEMO_MAX_BYTES) {
    throw new Error("memo exceeds 512 bytes");
  }
  return memo;
}

export function parseMemo(memo) {
  if (typeof memo !== "string") return null;
  const m = memo.match(/^ZTB1\|inv:([A-Za-z0-9_-]{4,32})\|bsc:(0x[0-9a-fA-F]{40})$/);
  if (!m) return null;
  return { invoiceId: m[1], bscAddress: m[2].toLowerCase() };
}

/**
 * Create a payable invoice. `expectedNetwork` guards against paying a
 * mainnet treasury from a testnet wallet or vice versa (the Noir SDK cannot
 * switch networks; mode is chosen inside the wallet).
 */
export function createInvoice({
  invoiceId,
  treasuryShielded,
  amountZec,
  bscAddress,
  expectedNetwork = "testnet",
}) {
  const network = networkOfShielded(treasuryShielded);
  if (!network) throw new Error("treasury must be a shielded Zcash address");
  if (network !== expectedNetwork) {
    throw new Error(
      `treasury is ${network} but expected ${expectedNetwork}; set Noir Wallet mode to match`,
    );
  }
  return {
    invoiceId,
    network,
    to: treasuryShielded.trim(),
    amount: parseZecAmount(amountZec),
    memo: buildMemo({ invoiceId, bscAddress }),
    fundingSource: "shielded",
    bscAddress: bscAddress.toLowerCase(),
  };
}

/** Shape expected by @noir-wallet/sdk wallet.zcash.sendTransaction(). */
export function toSendParams(invoice) {
  return {
    to: invoice.to,
    amount: invoice.amount,
    memo: invoice.memo,
    fundingSource: "shielded",
  };
}
