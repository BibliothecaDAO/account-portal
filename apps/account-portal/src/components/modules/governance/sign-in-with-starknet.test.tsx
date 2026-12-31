import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authClient } from "@/utils/auth-client";

import { Login } from "./sign-in-with-starknet";

const mocks = vi.hoisted(() => ({
  nonce: vi.fn(),
  verify: vi.fn(),
  sign: vi.fn(),
  readSession: vi.fn<[], Promise<Response>>(),
  toast: vi.fn(),
  click: undefined as ((event: unknown) => unknown) | undefined,
  type: undefined as string | undefined,
}));

vi.mock("@/components/icons/starknet.svg?react", () => ({ default: () => null }));
vi.mock("@/components/layout/starknet-wallet-button", () => ({
  StarknetWalletButton: () => null,
}));
vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
// The session is the real client's, over a stubbed network; only the sign-in calls are replaced.
vi.mock("@/utils/auth-client", async (importActual) => {
  vi.stubGlobal("fetch", mocks.readSession); // The client keeps the fetch it finds when it is made.
  const { authClient: real } = await importActual<{ authClient: typeof authClient }>();
  return {
    authClient: {
      useSession: real.useSession,
      $store: real.$store,
      siws: { nonce: mocks.nonce, verify: mocks.verify },
    },
  };
});
vi.mock("@starknet-start/react", () => ({
  useAccount: () => ({ address: "0xabc", chainId: BigInt("0x534e5f4d41494e") }),
  useConnect: () => ({}),
  useDisconnect: () => ({}),
  useSignTypedData: () => ({ signTypedDataAsync: mocks.sign, isPending: false }),
}));
vi.mock("@/components/ui/button", () => ({
  Button: ({ onClick, type }: { onClick?: (event: unknown) => unknown; type?: string }) => {
    mocks.click = onClick;
    mocks.type = type;
    return null;
  },
}));

const FAILED = {
  variant: "destructive",
  title: "Could not sign in",
  description: "Try again.",
};

const SESSION = { session: { id: "s" }, user: { id: "u" } };
const setSession = (data: unknown) => {
  const session = authClient.$store.atoms.session;
  session?.set({ ...session.get(), data });
};

/** Presses the button and waits for everything the press started. */
async function pressSignIn() {
  renderToStaticMarkup(<Login />);
  await Promise.resolve(mocks.click?.({ preventDefault: () => undefined })).catch(() => undefined);
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("Login", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("window", { location: { host: "portal.example", origin: "https://portal.example" } });
    mocks.nonce.mockResolvedValue({ data: { nonce: "n0nce" }, error: null });
    mocks.sign.mockResolvedValue(["0x1", "0x2"]);
    mocks.verify.mockResolvedValue({ data: { token: "t" }, error: null });
    mocks.readSession.mockImplementation(() => Promise.resolve(Response.json(SESSION)));
    setSession(null);
  });

  it("signs the server's nonce, verifies it and refreshes the session", async () => {
    await pressSignIn();
    expect(mocks.sign.mock.calls[0]?.[0]).toMatchObject({ message: { nonce: "n0nce" } });
    expect(mocks.verify).toHaveBeenCalledWith(
      expect.objectContaining({ signature: ["0x1", "0x2"], address: "0xabc" }),
    );
    await vi.waitFor(() => {
      expect(authClient.$store.atoms.session?.get()).toMatchObject({ data: SESSION, isRefetching: false });
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mocks.readSession).toHaveBeenCalledOnce();
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it.each([
    ["answers with an error", () => Promise.resolve({ data: null, error: { status: 500 } })],
    ["cannot be reached", () => Promise.reject(new TypeError("fetch failed"))],
  ])("never asks for a signature when the nonce request %s, and says so", async (_, reply) => {
    mocks.nonce.mockImplementation(reply);
    await pressSignIn();
    expect(mocks.sign).not.toHaveBeenCalled();
    expect(mocks.toast.mock.calls).toEqual([[FAILED]]);
  });

  it("says so when the signature is not verified", async () => {
    mocks.verify.mockResolvedValue({ data: null, error: { status: 401 } });
    await pressSignIn();
    expect(mocks.toast.mock.calls).toEqual([[FAILED]]);
    expect(mocks.readSession).not.toHaveBeenCalled();
  });

  it.each([
    ["fails with a 500", () => Response.json({ message: "down" }, { status: 500 })],
    ["finds no session", () => Response.json(null)],
  ])("says so when the signature is verified but the session read %s", async (_, reply) => {
    mocks.readSession.mockImplementation(() => Promise.resolve(reply()));
    await pressSignIn();
    await vi.waitFor(() => {
      expect(mocks.toast.mock.calls).toEqual([[FAILED]]);
    });
    expect(mocks.verify).toHaveBeenCalledOnce();
    expect(mocks.readSession).toHaveBeenCalledOnce();
  });

  it.each([
    ["sign-in", null],
    ["logout", SESSION],
  ])("never submits the profile form around it from the %s button", (_, session) => {
    setSession(session);
    renderToStaticMarkup(<Login />);
    expect(mocks.type).toBe("button");
  });

  it("says nothing when the person declines to sign", async () => {
    mocks.sign.mockRejectedValue(new Error("User rejected request"));
    await pressSignIn();
    expect(mocks.verify).not.toHaveBeenCalled();
    expect(mocks.toast).not.toHaveBeenCalled();
  });

  it.each([
    "Unsupported typed data",
    "WebSocket connection closed",
    "Permission denied: wallet is locked",
  ])("says so when the wallet fails with '%s'", async (message) => {
    mocks.sign.mockRejectedValue(new Error(message));
    await pressSignIn();
    expect(mocks.toast.mock.calls).toEqual([[FAILED]]);
  });
});
