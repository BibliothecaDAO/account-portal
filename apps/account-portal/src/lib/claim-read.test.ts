import { describe, expect, it } from "vitest";

import { formatClaimRead, hasClaimable, callClaimRead, toClaimRead } from "./claim-read";

describe("toClaimRead", () => {
  it("keeps a returned 0 as a read", () => {
    expect(toClaimRead(0n, false, false)).toEqual({ status: "read", amount: 0n });
  });

  it("does not turn a missing value into 0", () => {
    expect(toClaimRead(undefined, false, false)).toEqual({ status: "unknown" });
    expect(toClaimRead(null, false, false)).toEqual({ status: "unknown" });
  });

  it("calls a read in flight reading, not unknown", () => {
    expect(toClaimRead(undefined, false, true)).toEqual({ status: "reading" });
  });

  it("calls an error with no value a failed read", () => {
    expect(toClaimRead(undefined, true, false)).toEqual({ status: "failed" });
  });

  it("calls a refetch that fails a failed read, whatever it read before", () => {
    expect(toClaimRead(0n, true, false)).toEqual({ status: "failed" });
    expect(toClaimRead(5n, true, false)).toEqual({ status: "failed" });
  });

  it("keeps the value read while a later refetch reloads", () => {
    expect(toClaimRead(5n, false, true)).toEqual({ status: "read", amount: 5n });
  });
});

describe("callClaimRead", () => {
  it("reads the claimed amount from the low word", () => {
    expect(callClaimRead(["0x10f0cf064dd59200000", "0x0"], false, false)).toEqual({
      status: "read",
      amount: 5_000n * 10n ** 18n,
    });
  });

  it("adds a non-zero high word above the low word", () => {
    expect(callClaimRead(["0x5", "0x2"], false, false)).toEqual({
      status: "read",
      amount: 5n + (2n << 128n),
    });
  });

  it("keeps a returned 0 as a read", () => {
    expect(callClaimRead(["0x0", "0x0"], false, false)).toEqual({ status: "read", amount: 0n });
  });

  it("is reading while the call runs, and not known when none runs", () => {
    expect(callClaimRead(undefined, false, true)).toEqual({ status: "reading" });
    expect(callClaimRead(undefined, false, false)).toEqual({ status: "unknown" });
  });

  it("calls a failed call a failed read, not 0", () => {
    expect(callClaimRead(undefined, true, false)).toEqual({ status: "failed" });
  });

  it("calls a refetch that fails a failed read, whatever it returned before", () => {
    expect(callClaimRead(["0x0", "0x0"], true, false)).toEqual({ status: "failed" });
    expect(callClaimRead(["0x10f0cf064dd59200000", "0x0"], true, false)).toEqual({ status: "failed" });
  });

  it("calls a result that is not two hex words a failed read", () => {
    expect(callClaimRead([], false, false)).toEqual({ status: "failed" });
    expect(callClaimRead(["0x1"], false, false)).toEqual({ status: "failed" });
    expect(callClaimRead(["0x1", "0x0", "0x0"], false, false)).toEqual({ status: "failed" });
    expect(callClaimRead(["not a number", "0x0"], false, false)).toEqual({ status: "failed" });
    expect(callClaimRead([1, 0], false, false)).toEqual({ status: "failed" });
    expect(callClaimRead("0x1", false, false)).toEqual({ status: "failed" });
  });
});

describe("display", () => {
  it("states a figure only for a read", () => {
    expect(formatClaimRead({ status: "read", amount: 0n })).toBe("0");
    expect(formatClaimRead({ status: "unknown" })).toBe("—");
    expect(formatClaimRead({ status: "failed" })).toBe("—");
    expect(formatClaimRead({ status: "reading" })).toBe("…");
  });

  it("offers a claim only for a read above 0", () => {
    expect(hasClaimable({ status: "read", amount: 1n })).toBe(true);
    expect(hasClaimable({ status: "read", amount: 0n })).toBe(false);
    expect(hasClaimable({ status: "failed" })).toBe(false);
    expect(hasClaimable({ status: "reading" })).toBe(false);
  });
});
