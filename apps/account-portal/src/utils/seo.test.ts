import { describe, expect, it } from "vitest";

import { shareImageUrl } from "./seo";

describe("shareImageUrl", () => {
  it("is absolute from the deploy's origin, so a link preview can fetch it", () => {
    expect(shareImageUrl("https://account.realms.world")).toBe(
      "https://account.realms.world/brand/share.png",
    );
    expect(shareImageUrl("https://account.realms.world/")).toBe(
      "https://account.realms.world/brand/share.png",
    );
  });

  it("keeps the path when the deploy names no origin", () => {
    expect(shareImageUrl("")).toBe("/brand/share.png");
  });
});
