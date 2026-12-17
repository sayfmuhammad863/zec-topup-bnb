# ZecTopUpBNB

Fund a BNB Chain wallet with a **shielded ZEC payment** through Noir Wallet.
Built for the BNB Chain Privacy Hackathon — Shielded Labs × NoirWallet track
("Bringing ZEC to BNB Chain", $10,000 pool, submissions close
15 Jan 2027 23:59 UTC; official announcement:
https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes).

## How it works

1. The payer enters a treasury shielded address (`utest1…` on testnet),
   an amount in ZEC, and the BNB Chain address to fund.
2. The app builds an invoice whose **private memo** encodes
   `ZTB1|inv:<invoiceId>|bsc:<bnbAddress>` (≤512 bytes, shielded-only).
3. Payment goes through the official `@noir-wallet/sdk` (pinned 2.0.0):
   `wallet.zcash.sendTransaction({ to, amount, memo, fundingSource: "shielded" })`.
   The wallet shows its own approval screen; the app never sees keys.
4. On the public Zcash chain, payer, amount and BNB destination stay hidden.
   The treasury reads the memo and settles on BNB Chain.

Honest scope: settlement is treasury-performed, **not** an automatic
trustless bridge. Transparent treasury addresses are rejected by design
(they would leak payer and amount), as are mainnet/testnet mismatches —
the SDK cannot switch networks, mode is chosen inside Noir Wallet
(Developer Settings → Testnet Mode).

## Status

- Invoice core + Noir adapter implemented; `npm test` — 6 tests passing
  (memo round-trip, transparent-treasury rejection, network-mismatch
  rejection, amount validation, address/id validation, memo tamper rejection).
- Adapter loads against the real `@noir-wallet/sdk@2.0.0` package.
- **Not yet done:** a real shielded testnet transfer (needs the Noir Wallet
  extension in a browser + testnet ZEC from a faucet), public repo/demo
  hosting, pitch video, X thread, HackQuest submission. No reward received.

## Run

```sh
npm install
npm test
# serve index.html over http(s) with the Noir Wallet extension installed
```

## Testnet runbook (verified 2026-12-18)

1. Install Noir Wallet only from the official Chrome Web Store listing linked
   at https://docs.zknoir.com/wallet-guide/install-and-setup/ — create a
   throwaway wallet, never record/share its recovery phrase, never fund it
   with real assets.
2. Switch to testnet inside the wallet: Settings → Developer Settings →
   Testnet Mode (wallet locks/reloads; SDK `switchNetwork()` always throws).
   Copy the shielded testnet address (`utest1…`).
3. Get free TAZ (valueless): `npm run claim:taz -- <utest1…> --confirm`
   (Fauzec API, 1 TAZ/address/24h, shielded addresses only), or Valar faucet
   https://faucet.testnet.valargroup.dev/ (0.125 TAZ/IP/day), or
   `npx zcash-faucet@1.2.1 <utest1…>` (proof-of-work, 0.1 TAZ, no account).
4. Serve `index.html`, connect Noir, send a small shielded payment with the
   invoice memo, record the txid. Explorer: https://zexplorer.app/testnet/tx/<txid>

Status update 2026-12-18: faucet claim helper + CLI added
(`src/faucet.mjs`, `scripts/claim-taz.mjs`, dry-run by default, transparent/
mainnet addresses rejected); `npm test` — 9 tests passing. Still not done:
extension install + real shielded testnet transfer + X thread + HackQuest
submit. Pitch video: `video/zec-topup-bnb-pitch-vo.mp4` (voice-over +
live demo run). No reward received.
