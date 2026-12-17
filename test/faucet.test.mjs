import { test } from "node:test";
import assert from "node:assert/strict";
import { isShieldedTestnetAddress, buildFauzecClaim, summarizeFaucetResponse } from "../src/faucet.mjs";

const UTEST = "utest1" + "q".repeat(60);

test("accepts shielded testnet addresses only", () => {
  assert.equal(isShieldedTestnetAddress(UTEST), true);
  assert.equal(isShieldedTestnetAddress("ztestsapling" + "a".repeat(60)), true);
  assert.equal(isShieldedTestnetAddress("tm" + "a".repeat(33)), false); // transparent testnet
  assert.equal(isShieldedTestnetAddress("u1" + "q".repeat(60)), false); // mainnet unified
  assert.equal(isShieldedTestnetAddress(""), false);
  assert.equal(isShieldedTestnetAddress(null), false);
});

test("builds Fauzec claim request, rejects transparent/mainnet", () => {
  const { url, init } = buildFauzecClaim(UTEST);
  assert.equal(url, "https://fauzec.com/api/v1/claim");
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), { address: UTEST });
  assert.throws(() => buildFauzecClaim("t1" + "a".repeat(33)), /shielded testnet/);
});

test("summarizes faucet responses honestly", () => {
  assert.deepEqual(summarizeFaucetResponse({ txid: "abc", status: "sent" }),
    { ok: true, txid: "abc", status: "sent", detail: null });
  assert.equal(summarizeFaucetResponse({ error: "rate limited" }).ok, false);
  assert.equal(summarizeFaucetResponse(null).ok, false);
});
