import { describe, expect, it } from "vitest";

import { formatNumber, shortenName } from "./utils";

describe("shortenName", () => {
  it("leaves a name that fits alone, without an ellipsis", () => {
    expect(shortenName("alexander.stark")).toBe("alexander.stark");
    expect(shortenName("abcdefghijklmnopqr")).toBe("abcdefghijklmnopqr");
  });

  it("cuts a name past the limit at the limit, so the ellipsis means something was cut", () => {
    expect(shortenName("abcdefghijklmnopqrs")).toBe("abcdefghijklmnopqr...");
    expect(shortenName("ALEXANDERTHEGREAT.STARK")).toBe("alexanderthegreat....");
  });

  it("honors the limit it is given", () => {
    expect(shortenName("abcdefghij", 5)).toBe("abcde...");
    expect(shortenName("abcde", 5)).toBe("abcde");
  });
});

describe("formatNumber", () => {
  it("writes a missing number as an em dash, as the rest of the app does", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatNumber(undefined)).toBe("—");
  });

  it("groups digits and rounds to the digits asked", () => {
    expect(formatNumber(2186.3335, 1)).toBe("2,186.3");
    expect(formatNumber(0, 2)).toBe("0");
  });
});
