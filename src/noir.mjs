// Thin adapter over the official @noir-wallet/sdk (browser-only).
// The SDK wraps the provider injected by the Noir Wallet extension; it does
// not custody keys. Every send opens the wallet approval screen.
import { getNoirWallet } from "@noir-wallet/sdk";
import { toSendParams } from "./invoice.mjs";

export function requireWallet(getWallet = getNoirWallet) {
  const wallet = getWallet();
  if (!wallet) {
    throw new Error(
      "Noir Wallet extension not detected. Install it, set Developer Settings to Testnet Mode, then reload.",
    );
  }
  return wallet;
}

/** Must be called from a deliberate button click (opens authorization). */
export async function connect(getWallet) {
  const wallet = requireWallet(getWallet);
  const connection = await wallet.zcash.connect();
  return {
    shielded: connection.shielded,
    transparent: connection.transparent,
    accounts: connection.accounts ?? [],
  };
}

export async function existingConnection(getWallet) {
  const wallet = getWallet ? getWallet() : getNoirWallet();
  if (!wallet) return null;
  return wallet.zcash.getAccounts();
}

export async function shieldedBalance(getWallet) {
  const wallet = requireWallet(getWallet);
  const balance = await wallet.zcash.getBalance();
  return { available: balance.available, shielded: balance.shielded };
}

/** Pay an invoice shielded-to-shielded; resolves to the Zcash txid. */
export async function payInvoice(invoice, getWallet) {
  const wallet = requireWallet(getWallet);
  const txid = await wallet.zcash.sendTransaction(toSendParams(invoice));
  if (typeof txid !== "string" || txid.length === 0) {
    throw new Error("wallet returned no txid");
  }
  return txid;
}
