import { env } from "env";

/** Public endpoints that need no key and answer from a browser and from the server. */
const PUBLIC_RPC_URLS = {
  mainnet: "https://starknet-rpc.publicnode.com",
  sepolia: "https://starknet-sepolia-rpc.publicnode.com",
};

/**
 * Starknet JSON-RPC endpoint for reads and server-side verification: Alchemy with a key, a public
 * endpoint without one. Cartridge's public `x/starknet` endpoints answer 403 and 410.
 */
export function getStarknetRpcUrl(network: "mainnet" | "sepolia") {
  if (!env.VITE_ALCHEMY_API_KEY) return PUBLIC_RPC_URLS[network];
  return `https://starknet-${network}.g.alchemy.com/starknet/version/rpc/v0_9/${env.VITE_ALCHEMY_API_KEY}`;
}

/** RPC endpoint for the chain this deployment targets (from `VITE_PUBLIC_CHAIN`). */
export const starknetRpcUrl = getStarknetRpcUrl(
  env.VITE_PUBLIC_CHAIN === "sepolia" ? "sepolia" : "mainnet",
);
