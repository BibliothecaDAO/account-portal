import { formatNumber } from "@/utils/utils";
import { formatEther } from "viem";

import { UNKNOWN_VALUE } from "./velords-utils";

/** A claimable LORDS balance. Only a read that returned states a figure, so a reading, unknown or failed read never shows as 0. */
export type ClaimRead =
  | { status: "reading" }
  | { status: "unknown" }
  | { status: "failed" }
  | { status: "read"; amount: bigint };

/**
 * An error wins over any cached value, so a refetch that fails never keeps an earlier figure or its Claim. Otherwise the
 * value read is the figure, a read in flight is reading, and anything else is not known.
 */
export function toClaimRead(value: unknown, isError: boolean, isLoading: boolean): ClaimRead {
  if (isError) return { status: "failed" };
  if (typeof value === "bigint") return { status: "read", amount: value };
  return isLoading ? { status: "reading" } : { status: "unknown" };
}

/**
 * The amount a `claim` call returns: its u256 as `[low, high]` hex words. An error, even with an earlier result cached,
 * or a result that is not two hex words is a failed read.
 */
export function callClaimRead(result: unknown, isError: boolean, isLoading: boolean): ClaimRead {
  if (isError || result === undefined) return toClaimRead(undefined, isError, isLoading);
  if (!Array.isArray(result) || result.length !== 2) return { status: "failed" };
  const [low, high] = result as unknown[];
  if (typeof low !== "string" || typeof high !== "string") return { status: "failed" };
  try {
    return { status: "read", amount: BigInt(low) + (BigInt(high) << 128n) };
  } catch {
    return { status: "failed" };
  }
}

export function hasClaimable(read: ClaimRead): boolean {
  return read.status === "read" && read.amount > 0n;
}

export function formatClaimRead(read: ClaimRead): string {
  if (read.status === "read") return formatNumber(Number(formatEther(read.amount)));
  return read.status === "reading" ? "…" : UNKNOWN_VALUE;
}
