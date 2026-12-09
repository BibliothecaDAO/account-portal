import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { VelordsRewards } from "./claim-rewards";

const mocks = vi.hoisted(() => ({
  claimable: { data: undefined as unknown, isError: false, isLoading: false },
}));

vi.mock("@/components/icons/lords.svg?react", () => ({ default: () => null }));
vi.mock("@/hooks/use-toast", () => ({ toast: vi.fn() }));
vi.mock("@/hooks/use-velords-claimable", () => ({
  useVeLordsClaimable: () => mocks.claimable,
}));
vi.mock("@starknet-start/react", () => ({
  useAccount: () => ({ address: "0xabc" }),
  useContract: () => ({ contract: { populate: () => ({}) } }),
  useSendTransaction: () => ({ sendAsync: vi.fn(), isPending: false }),
}));

const claimResult = (amount: bigint) => [`0x${amount.toString(16)}`, "0x0"];
const render = () => renderToStaticMarkup(<VelordsRewards />);
const amount = (html: string) => /realm-stat[^>]*>([^<]*)</.exec(html)?.[1];
const claimButton = (html: string) =>
  /<button[^>]*>(?:(?!<\/button>).)*Claim LORDS<\/button>/.exec(html)?.[0];

describe("VelordsRewards", () => {
  beforeEach(() => {
    mocks.claimable = { data: undefined, isError: false, isLoading: false };
  });

  it("shows a claim read still running as reading, never as 0 or unknown", () => {
    mocks.claimable = { data: undefined, isError: false, isLoading: true };
    expect(amount(render())).toBe("…");
  });

  it("does not state a figure when no read runs", () => {
    expect(amount(render())).toBe("—");
  });

  it("says a failed read could not be read", () => {
    mocks.claimable = { data: undefined, isError: true, isLoading: false };
    const html = render();
    expect(amount(html)).toBe("—");
    expect(html).toContain("Your claimable LORDS could not be read. Reload the page to try again.");
  });

  it.each([
    ["0", 0n],
    ["312.4", 312_400_000_000_000_000_000n],
  ])("says a refetch that fails after reading %s could not be read, and offers no claim", (figure, claimable) => {
    mocks.claimable = { data: claimResult(claimable), isError: false, isLoading: false };
    expect(amount(render())).toBe(figure);

    mocks.claimable = { data: claimResult(claimable), isError: true, isLoading: false };
    const html = render();
    expect(amount(html)).toBe("—");
    expect(html).toContain("Your claimable LORDS could not be read. Reload the page to try again.");
    expect(claimButton(html)).toBeUndefined();

    mocks.claimable = { data: claimResult(claimable), isError: false, isLoading: false };
    expect(amount(render())).toBe(figure);
  });

  it("offers the claim for an amount it read", () => {
    mocks.claimable = { data: claimResult(312_400_000_000_000_000_000n), isError: false, isLoading: false };
    expect(claimButton(render())).not.toContain('disabled=""');
  });
});
