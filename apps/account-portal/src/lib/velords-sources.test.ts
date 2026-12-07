import { describe, expect, it } from "vitest";

import { getVelordsSourceLabel, normalizeSourceFilter } from "./velords-sources";

/** The burner as the stored rows spell it: lowercase, 0x and 64 hex digits. */
const STORED = "0x045c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5";

describe("normalizeSourceFilter", () => {
  it("brings the burner without its leading zero to the stored form, so it matches its rows", () => {
    expect(normalizeSourceFilter("0x45c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5")).toBe(STORED);
  });

  it("brings mixed case and stray spaces to the stored form", () => {
    expect(normalizeSourceFilter(` 0x045C587318C9EBCF2FBE21FEBF288EE2E3597A21CD48676005A5770A50D433C5 `)).toBe(STORED);
  });

  it("leaves the stored form alone", () => {
    expect(normalizeSourceFilter(STORED)).toBe(STORED);
  });

  it("only lowercases what is not an address, so it matches nothing it should not", () => {
    expect(normalizeSourceFilter("Not An Address")).toBe("not an address");
  });

  it("is the form the label lookup recognises, whichever spelling the link used", () => {
    expect(getVelordsSourceLabel(normalizeSourceFilter("0x45c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5"))).toBe(
      "Game + Marketplace Fees",
    );
  });
});
