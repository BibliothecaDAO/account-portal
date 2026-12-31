import { z } from "zod";

const envSchema = z.object({
  // Version and chain info
  VITE_PUBLIC_CHAIN: z
    .enum(["sepolia", "mainnet", "testnet", "local"]) // Add other chains as needed
    .default("mainnet"),
  VITE_BASE_URL: z.string().url().optional(),
  VITE_PUBLIC_IMAGE_CDN_URL: z.string().url().optional(),
  VITE_PUBLIC_IMAGE_PROXY_URL: z.string().url().optional(),
  VITE_PUBLIC_IPFS_GATEWAY: z.string().url().optional(),
  VITE_TORII_API_URL: z.string().url().optional(),
  VITE_PUBLIC_SLOT: z.string().default("eternum-prod"),
  VITE_ALCHEMY_API_KEY: z.string().optional(),
});

// A setting left blank, as in a copied .env.example, is a setting that is not set.
const envInput = Object.fromEntries(
  Object.entries(import.meta.env).filter(([, value]) => value !== ""),
);

let env: z.infer<typeof envSchema>;
try {
  env = envSchema.parse(envInput);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error(
      "❌ Invalid environment variables:",
      JSON.stringify(error.errors, null, 2),
    );
  }
  throw new Error("Invalid environment variables");
}

// This file also ships to the browser; only the server's log says what the deploy is missing.
if (import.meta.env.SSR) {
  for (const name of [
    "VITE_PUBLIC_CHAIN",
    "VITE_PUBLIC_SLOT",
    "VITE_ALCHEMY_API_KEY",
    "VITE_BASE_URL",
  ]) {
    if (envInput[name] === undefined) console.warn(`${name} is not set`);
  }
}

export { env };

// Type for your validated env
export type Env = z.infer<typeof envSchema>;
