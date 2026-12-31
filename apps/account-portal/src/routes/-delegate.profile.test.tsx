import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Route } from "./delegate.profile";

const mocks = vi.hoisted(() => ({
  profile: {} as Record<string, unknown>,
  refetch: vi.fn(),
  clicks: {} as Record<string, () => unknown>,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({ options }),
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: { kind: string }) =>
    options.kind === "profile"
      ? { isLoading: false, isError: false, refetch: mocks.refetch, ...mocks.profile }
      : { data: undefined },
  useQueryClient: () => ({}),
}));
vi.mock("@starknet-start/react", () => ({ useAccount: () => ({ address: "0xabc" }) }));
vi.mock("@/hooks/use-stark-name", () => ({ useStarkDisplayName: () => "loaf.stark" }));
vi.mock("@/lib/getDelegates", () => ({
  getDelegateByIDQueryOptions: () => ({ kind: "delegate" }),
  getDelegateProfileQueryOptions: () => ({ kind: "profile" }),
}));
vi.mock("@/utils/auth", () => ({ auth: {} }));
vi.mock("@/utils/auth-client", () => ({
  authClient: { useSession: () => ({ data: null }) },
}));
vi.mock("@/components/layout/login-card", () => ({ LoginCard: () => null }));
vi.mock("@/components/modules/governance/sign-in-with-starknet", () => ({
  Login: () => <i>Sign in</i>,
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick }: { children?: React.ReactNode; onClick?: () => unknown }) => {
    if (onClick && typeof children === "string") mocks.clicks[children] = onClick;
    return <button>{children}</button>;
  },
}));

const Page = (Route as unknown as { options: { component: React.FC } }).options.component;
const render = (profile: Record<string, unknown>) => {
  mocks.profile = profile;
  return renderToStaticMarkup(<Page />);
};

describe("your delegate profile", () => {
  beforeEach(() => {
    mocks.clicks = {};
    mocks.refetch.mockReset();
  });

  it("says a failed read failed, with a retry, and never shows a form or sign-in", () => {
    const html = render({ data: undefined, isError: true });
    expect(html).not.toContain("<form");
    expect(html).not.toContain("Sign in");
    expect(html).toContain("Your profile could not be loaded.");

    mocks.clicks["Try again"]?.();
    expect(mocks.refetch).toHaveBeenCalledOnce();
  });

  it.each([{ isLoading: true }, { isLoading: false }])(
    "shows a skeleton, not a form or sign-in, before the read finishes (%o)",
    (state) => {
      const html = render({ data: undefined, ...state });
      expect(html).toContain('data-slot="skeleton"');
      expect(html).not.toContain("<form");
      expect(html).not.toContain("Sign in");
      expect(html).not.toContain("could not be loaded");
    },
  );

  it("shows the empty form and sign-in to someone with no profile yet", () => {
    const html = render({ data: null });
    expect(html).toContain("<form");
    expect(html).toContain("Sign in");
  });

  it("fills the form with the saved profile, and keeps it when a later refetch fails", () => {
    const data = { statement: "I vote on everything.", interests: [] };
    expect(render({ data })).toContain("I vote on everything.</textarea>");
    expect(render({ data, isError: true })).toContain("I vote on everything.</textarea>");
  });
});
