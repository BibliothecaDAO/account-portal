import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const SETTINGS = [
  "VITE_PUBLIC_CHAIN",
  "VITE_PUBLIC_SLOT",
  "VITE_ALCHEMY_API_KEY",
  "VITE_BASE_URL",
];

describe("a server with settings missing", () => {
  const warn = vi.spyOn(console, "warn");

  beforeEach(() => {
    vi.resetModules();
    warn.mockReset();
    for (const name of [...SETTINGS, "DATABASE_URL"]) vi.stubEnv(name, "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("runs on mainnet defaults and logs each missing setting once, by name", async () => {
    const { env } = await import("env");
    await import("env");

    expect(env.VITE_PUBLIC_CHAIN).toBe("mainnet");
    expect(env.VITE_PUBLIC_SLOT).toBe("eternum-prod");
    expect(env.VITE_ALCHEMY_API_KEY).toBeUndefined();
    expect(warn.mock.calls).toEqual(SETTINGS.map((name) => [`${name} is not set`]));
  });

  it("keeps every setting that is present and logs nothing", async () => {
    vi.stubEnv("VITE_PUBLIC_CHAIN", "sepolia");
    vi.stubEnv("VITE_PUBLIC_SLOT", "slot");
    vi.stubEnv("VITE_ALCHEMY_API_KEY", "key");
    vi.stubEnv("VITE_BASE_URL", "https://portal.example");
    const { env } = await import("env");

    expect(env).toMatchObject({
      VITE_PUBLIC_CHAIN: "sepolia",
      VITE_PUBLIC_SLOT: "slot",
      VITE_ALCHEMY_API_KEY: "key",
      VITE_BASE_URL: "https://portal.example",
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("reads Starknet from a public endpoint only when there is no Alchemy key", async () => {
    const { getStarknetRpcUrl } = await import("@/utils/starknet-rpc");
    expect(getStarknetRpcUrl("mainnet")).toBe("https://starknet-rpc.publicnode.com");
    expect(getStarknetRpcUrl("sepolia")).toBe("https://starknet-sepolia-rpc.publicnode.com");

    vi.resetModules();
    vi.stubEnv("VITE_ALCHEMY_API_KEY", "key");
    const keyed = await import("@/utils/starknet-rpc");
    expect(keyed.getStarknetRpcUrl("sepolia")).toBe(
      "https://starknet-sepolia.g.alchemy.com/starknet/version/rpc/v0_9/key",
    );
  });

  it("loads the database client and fails each kind of query, not the import", async () => {
    const { db } = await import("@realms-world/db/client");
    const { sql } = await import("@realms-world/db");
    const { delegateProfiles } = await import("@realms-world/db/schema");

    expect(warn.mock.calls).toEqual([["DATABASE_URL is not set"]]);
    const cause = { cause: { message: "DATABASE_URL is not set" } };
    await expect(db.execute(sql`select 1`)).rejects.toMatchObject(cause);
    await expect(db.select().from(delegateProfiles)).rejects.toMatchObject(cause);
    await expect(db.query.delegateProfiles.findFirst()).rejects.toMatchObject(cause);
  });

  it("refuses Drizzle's own commands without a database", async () => {
    await expect(import("../../../../packages/db/drizzle.config")).rejects.toThrow(
      "DATABASE_URL is not set",
    );
  });
});
