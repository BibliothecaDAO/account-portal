import { describe, expect, it } from "vitest";

import {
  CollectionAddresses,
  LORDS,
  LORDS_BRIDGE_ADDRESS,
  REALMS_BRIDGE_ADDRESS,
  SnapshotSpaceAddresses,
  STARKNET_MESSAGING,
  StakingAddresses,
} from "@realms-world/constants";

const addressMaps: Record<string, unknown> = {
  CollectionAddresses,
  StakingAddresses,
  SnapshotSpaceAddresses,
  REALMS_BRIDGE_ADDRESS,
  LORDS_BRIDGE_ADDRESS,
  STARKNET_MESSAGING,
  LORDS: Object.fromEntries(
    Object.entries(LORDS).map(([chain, token]) => [chain, token.address]),
  ),
};

function collectAddresses(value: unknown, path: string): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, inner]) =>
      collectAddresses(inner, `${path}.${key}`),
    );
  }
  return [];
}

describe("constants address maps", () => {
  const filled = Object.entries(addressMaps)
    .flatMap(([name, map]) => collectAddresses(map, name))
    .filter(([, address]) => address !== "");

  it("reads every map", () => {
    expect(filled.length).toBeGreaterThan(30);
  });

  it.each(filled)("%s is 0x followed by hex only", (_path, address) => {
    expect(address).toMatch(/^0x[0-9a-fA-F]+$/);
  });
});
