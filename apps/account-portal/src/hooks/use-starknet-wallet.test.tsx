import type { WalletWithStarknetFeatures } from "@starknet-io/get-starknet-core";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { StarknetWalletPickerContext, useStarknetWallet } from "./use-starknet-wallet";

const mocks = vi.hoisted(() => ({ connect: vi.fn(), toast: vi.fn() }));

vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
vi.mock("@starknet-start/react", () => ({
  useAccount: () => ({ isConnected: false }),
  useConnect: () => ({ connectAsync: mocks.connect, connectors: [] }),
  useDisconnect: () => ({}),
}));

const wallet = { name: "Ready", accounts: [] } as unknown as WalletWithStarknetFeatures;

/** Asks the wallet to connect, as the wallet buttons do, and returns the message shown. */
async function connect() {
  let connectWallet: ReturnType<typeof useStarknetWallet>["connectWallet"] | undefined;
  const Probe = () => {
    connectWallet = useStarknetWallet().connectWallet;
    return null;
  };
  renderToStaticMarkup(
    <StarknetWalletPickerContext.Provider value={{ openPicker: vi.fn() }}>
      <Probe />
    </StarknetWalletPickerContext.Provider>,
  );
  expect(await connectWallet?.(wallet)).toBe(false);
  expect(mocks.toast).toHaveBeenCalledOnce();
  return mocks.toast.mock.calls[0]?.[0] as unknown;
}

describe("connecting a wallet", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each(["WebSocket connection closed", "Permission denied: wallet is locked", "The operation was aborted"])(
    "reports '%s' as a failure",
    async (message) => {
      mocks.connect.mockRejectedValue(new Error(message));
      expect(await connect()).toEqual({
        variant: "destructive",
        title: "Couldn't connect Ready",
        description: message,
      });
    },
  );

  it.each([
    ["a decline", new Error("User rejected request")],
    ["a decline by the Wallet API's code", { code: 113, message: "An error occurred (USER_REFUSED_OP)" }],
    ["a decline by the Wallet API's message alone", new Error("An error occurred (USER_REFUSED_OP)")],
    ["a decline by the EIP-1193 code", { code: 4001, message: "" }],
    ["a decline given as text", "User abort"],
    ["a closed prompt", new Error("User closed the popup")],
    ["a prompt closed by the user", new Error("Popup closed by user")],
  ])("reports no failure for %s", async (_, error) => {
    mocks.connect.mockRejectedValue(error);
    expect(await connect()).toEqual({
      title: "Connection canceled",
      description: "The Ready connection request was declined.",
    });
  });

  it("reports no failure when a closed prompt resolves without an account", async () => {
    mocks.connect.mockResolvedValue(undefined);
    expect(await connect()).toEqual({
      title: "Wallet not connected",
      description: "Ready didn't share an account. Please try again.",
    });
  });
});
