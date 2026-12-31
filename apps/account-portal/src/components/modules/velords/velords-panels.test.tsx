import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { ClaimRead } from "@/lib/claim-read";

import { VelordsRewardsView } from "./claim-rewards";
import { VelordsLockActivity } from "./lock-activity";
import { VelordsSourceBreakdown } from "./source-breakdown";
import { VelordsPosition } from "./velords-position";
import { StakeLordsView } from "./stake-lords";

vi.mock("./stake-dialog", () => ({ StakeDialog: () => null }));
vi.mock("./unlock-dialog", () => ({ UnlockDialog: () => null }));
vi.mock("@/components/icons/lords.svg?react", () => ({ default: () => null }));

const arcDash = (html: string) =>
  /stroke-dasharray="([\d.]+) 100"/.exec(html)?.[1];

describe("StakeLordsView", () => {
  it("fills the arc to the true share of staked against total", () => {
    const html = renderToStaticMarkup(
      <StakeLordsView stakedLords={202_000} availableLords={1_148_000} />,
    );

    expect(Number(arcDash(html))).toBeCloseTo(14.96, 2);
    expect(html).toContain(">15%<");
    expect(html).toContain("202,000");
    expect(html).toContain("1,350,000");
  });

  it("draws no fill at 0 and all of it at 100", () => {
    expect(
      arcDash(
        renderToStaticMarkup(
          <StakeLordsView stakedLords={0} availableLords={500} />,
        ),
      ),
    ).toBeUndefined();
    expect(
      arcDash(
        renderToStaticMarkup(
          <StakeLordsView stakedLords={500} availableLords={0} />,
        ),
      ),
    ).toBe("100");
  });

  it("states nothing about the share until both amounts are read", () => {
    const html = renderToStaticMarkup(<StakeLordsView availableLords={500} />);

    expect(arcDash(html)).toBeUndefined();
    expect(html).not.toContain("0%");
    expect(html).toContain("—");
  });

  it("scales from a viewBox instead of fixed radii, so it cannot outgrow its panel", () => {
    const html = renderToStaticMarkup(
      <StakeLordsView stakedLords={1} availableLords={1} />,
    );

    expect(html).toContain('viewBox="0 0 200 108"');
    expect(html).toContain("max-w-56");
    expect(html).not.toContain("recharts");
  });
});

describe("VelordsSourceBreakdown", () => {
  const sender =
    "0x0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcd";
  const html = renderToStaticMarkup(
    <VelordsSourceBreakdown
      addressUrl={(address) => `https://explorer.test/${address}`}
      data={[
        {
          sender,
          totalWei: (182_400n * 10n ** 18n).toString(),
          txCount: 12,
          sharePercent: "64.2",
        },
      ]}
    />,
  );

  it("keeps a full address out of the row, which is what made it scroll", () => {
    expect(html).not.toContain(`>${sender}<`);
    expect(html).toContain("whitespace-nowrap");
  });

  it("keeps the full address reachable", () => {
    expect(html).toContain(`href="https://explorer.test/${sender}"`);
    expect(html).toContain(`title="${sender}"`);
  });

  it("shows every column", () => {
    for (const heading of ["Source", "LORDS", "Share of listed", "Txs"]) {
      expect(html).toContain(`>${heading}<`);
    }
    expect(html).toContain(">182.4K<");
    expect(html).toContain(">64.2%<");
    expect(html).toContain(">12<");
  });
});

describe("VelordsRewardsView", () => {
  const render = (claimable: ClaimRead, canClaim = false) =>
    renderToStaticMarkup(
      <VelordsRewardsView
        claimable={claimable}
        recipient="0xabc"
        isRecipientValid
        canClaim={canClaim}
      />,
    );
  const amount = (html: string) => /realm-stat[^>]*>([^<]*)</.exec(html)?.[1];
  const claimButton = (html: string) =>
    /<button[^>]*>(?:(?!<\/button>).)*Claim LORDS<\/button>/.exec(html)?.[0];

  it("states 0 when the read returned 0, and offers no live claim", () => {
    const html = render({ status: "read", amount: 0n });
    expect(amount(html)).toBe("0");
    expect(claimButton(html)).toContain('disabled=""');
  });

  it("does not state a figure for a balance not read yet", () => {
    const html = render({ status: "unknown" });
    expect(amount(html)).toBe("—");
    expect(claimButton(html)).toContain('disabled=""');
  });

  it("shows a balance still reading as reading, never as 0 or unknown", () => {
    const html = render({ status: "reading" });
    expect(amount(html)).toBe("…");
    expect(html).not.toContain("Nothing to claim");
    expect(claimButton(html)).toContain('disabled=""');
  });

  it("says a failed read could not be read, and offers no claim", () => {
    const html = render({ status: "failed" }, true);
    expect(amount(html)).toBe("—");
    expect(html).toContain("Your claimable $LORDS could not be read. Reload the page to try again.");
    expect(claimButton(html)).toBeUndefined();
  });

  it("offers the claim for a balance it read", () => {
    const html = render({ status: "read", amount: 312_400_000_000_000_000_000n }, true);
    expect(amount(html)).toBe("312.4");
    expect(claimButton(html)).not.toContain('disabled=""');
  });
});

describe("burn-routed breakdown", () => {
  const render = (props: Partial<React.ComponentProps<typeof VelordsSourceBreakdown>>) =>
    renderToStaticMarkup(
      <VelordsSourceBreakdown data={[]} addressUrl={(a) => a} {...props} />,
    );

  it("says what it counts, since the pool's direct transfers have no source", () => {
    const html = render({});

    expect(html).toContain("Burn-routed rewards by source");
    expect(html).toContain(
      "Only $LORDS that arrived through the pool&#x27;s burn are listed. $LORDS sent straight to the pool have no recorded source, so these totals can be smaller than the chart.",
    );
    expect(html).toContain("No burn-routed $LORDS in this period.");
  });

  it("lets every header wrap and right-aligns the numeric ones, so four columns fit a 360 px card", () => {
    const html = renderToStaticMarkup(
      <VelordsSourceBreakdown
        addressUrl={(a) => a}
        data={[{ sender: "0x1", totalWei: "1", txCount: 1, sharePercent: "100" }]}
      />,
    );
    const headers = [...html.matchAll(/<th data-slot="table-head" class="([^"]*)"[^>]*>\s*([^<]+?)\s*</g)].map((m) => [m[2], m[1]]);

    expect(headers.map(([text]) => text)).toEqual(["Source", "LORDS", "Share of listed", "Txs"]);
    for (const [text, classes] of headers.slice(1)) {
      expect(classes, text).toContain("whitespace-normal");
      expect(classes, text).toContain("text-right");
    }
  });

  it("shows its own error under its title, never the empty state", () => {
    const html = render({ isError: true });

    expect(html).toContain("Burn-routed rewards by source");
    expect(html).toContain("Sources could not be loaded. Reload the page to try again.");
    expect(html).not.toContain("No burn-routed $LORDS");
  });

  it("says it is filtered, and offers to clear it", () => {
    const html = render({ filterLabel: "Game + Marketplace Fees" });

    expect(html).toContain(
      "Filtered to Game + Marketplace Fees. The chart and tiles show all pool rewards.",
    );
    expect(html).toContain(">Clear filter<");
    expect(html).toMatch(/<button[^>]*class="[^"]*\bh-auto min-h-6 px-1 py-0\.5\b[^"]*"[^>]*>Clear filter</);
  });
});

describe("lock activity", () => {
  it("says it could not be loaded when its read failed, never that nothing happened", () => {
    const html = renderToStaticMarkup(<VelordsLockActivity data={[]} isError />);

    expect(html).toContain("Lock activity");
    expect(html).toContain("Lock activity could not be loaded. Reload the page to try again.");
    expect(html).not.toContain("No lock activity");
  });

  it("writes each week as a short UTC date", () => {
    const html = renderToStaticMarkup(
      <VelordsLockActivity data={[{ week: "2026-11-26", updates: 4, uniqueWallets: 3 }]} />,
    );

    expect(html).toContain(">Nov 26<");
  });
});

describe("position rows", () => {
  const html = renderToStaticMarkup(
    <VelordsPosition
      balance="84,120"
      rewards={{ value: "~11.03 LORDS", range: "Nov 26 – Dec 3" }}
    />,
  );

  it("lets the label shrink and wrap, and keeps the holder's figure whole", () => {
    expect(html).toMatch(/<dt class="realm-label min-w-0">Last final week at your share</);
    expect(html).toMatch(/<dd class="shrink-0 text-right"/);
    expect(html).toMatch(/<div class="realm-stat text-sm font-semibold">~11\.03 LORDS</);
    expect(html).not.toContain("truncate");
  });
});
