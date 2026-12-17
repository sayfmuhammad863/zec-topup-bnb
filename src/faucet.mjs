// TAZ (Zcash testnet) faucet helpers for ZecTopUpBNB.
//
// Verified 2026-12-18 from public sources:
// - Fauzec: POST https://fauzec.com/api/v1/claim, 1 TAZ per address per 24h,
//   accepts utest1 / ztestsapling shielded addresses only (no transparent).
//   Status: GET https://fauzec.com/api/v1/status/testnet/
// - Valar: https://faucet.testnet.valargroup.dev/ POST /api/claim,
//   0.125 TAZ per IP per day, accepts utest1 among others.
// - zcash-faucet CLI: `npx zcash-faucet@1.2.1 <utest1...>` proof-of-work,
//   0.1 TAZ, no account (appliedzcash.com, checked 13 Dec 2026).
// TAZ is valueless testnet currency. Never reuse a testnet seed for funds.

export const FAUZEC_CLAIM_URL = "https://fauzec.com/api/v1/claim";
export const FAUZEC_STATUS_URL = "https://fauzec.com/api/v1/status/testnet/";

/** Shielded testnet addresses Fauzec accepts: unified utest1 or Sapling ztestsapling. */
export function isShieldedTestnetAddress(address) {
  if (typeof address !== "string") return false;
  const a = address.trim();
  if (a.startsWith("utest1")) return /^utest1[0-9a-z]{20,}$/.test(a);
  if (a.startsWith("ztestsapling")) return /^ztestsapling[0-9a-z]{20,}$/.test(a);
  return false;
}

export function buildFauzecClaim(address) {
  const a = typeof address === "string" ? address.trim() : "";
  if (!isShieldedTestnetAddress(a)) {
    throw new Error(
      "Fauzec only accepts shielded testnet addresses (utest1... or ztestsapling...); " +
        "transparent/mainnet addresses are rejected",
    );
  }
  return {
    url: FAUZEC_CLAIM_URL,
    init: {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: a }),
    },
  };
}

/** Normalize a Fauzec claim/status JSON payload into a small honest summary. */
export function summarizeFaucetResponse(payload) {
  if (!payload || typeof payload !== "object") {
    return { ok: false, detail: "empty or non-JSON faucet response" };
  }
  const txid = payload.txid ?? payload.txId ?? payload.transaction_id ?? null;
  const status = payload.status ?? payload.state ?? null;
  const error = payload.error ?? payload.message ?? null;
  return {
    ok: Boolean(txid) || status === "sent" || status === "queued" || status === "pending",
    txid: typeof txid === "string" ? txid : null,
    status: typeof status === "string" ? status : null,
    detail: typeof error === "string" ? error : null,
  };
}
