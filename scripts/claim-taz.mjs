#!/usr/bin/env node
// Claim free TAZ (Zcash testnet, valueless) from Fauzec for a shielded
// testnet address. Dry-run by default; pass --confirm to actually POST.
// Usage: node scripts/claim-taz.mjs utest1... [--confirm]
import { buildFauzecClaim, summarizeFaucetResponse } from "../src/faucet.mjs";

const address = process.argv[2];
const confirm = process.argv.includes("--confirm");
if (!address) {
  console.error("usage: node scripts/claim-taz.mjs <utest1...> [--confirm]");
  process.exit(2);
}
const { url, init } = buildFauzecClaim(address); // throws on transparent/mainnet
if (!confirm) {
  console.log(JSON.stringify({ dryRun: true, url, body: JSON.parse(init.body) }, null, 2));
  console.log("Re-run with --confirm to claim 1 TAZ (limit: 1 per address per 24h).");
  process.exit(0);
}
const res = await fetch(url, init);
const text = await res.text();
let payload = null;
try { payload = JSON.parse(text); } catch { /* keep null */ }
console.log(JSON.stringify({ httpStatus: res.status, ...summarizeFaucetResponse(payload) }, null, 2));
if (!res.ok) process.exit(1);
