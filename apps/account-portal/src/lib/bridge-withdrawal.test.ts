import { describe, expect, it } from "vitest";

import {
  getBridgeWithdrawalMessage,
  getReceiptWithdrawals,
} from "./bridge-withdrawal";

describe("withdrawal recovery from the December 13 receipt (#419)", () => {
  const message = {
    from_address:
      "0x13ae4e41ff29ee8311c84b024ac59a0c13f73fa1ba0cea02fbbf7880ec4835a",
    to_address: "0xa425fa1678f7a5dafe775bea3f225c4129cdbd25",
    payload: [
      "0x3cc317ccfd5fbc8901b7dc9b7726ea83",
      "0x6b0f37104185ada71abf5043507f972c",
      "0x782ad0abd502d94e205a407aa8cd0dd024983799",
      "0x2c2d509793bff9ffcdbebef4d556eb7c43f88a0cbb7225affdd5ac4ef62afac",
      "0x2",
      "0x41a",
      "0x0",
      "0xdf9",
      "0x0",
    ],
  };
  const receipt = { execution_status: "SUCCEEDED", messages_sent: [message] };

  it("recovers the exact Ethereum claim and excludes unrelated messages", () => {
    const requests = getReceiptWithdrawals("mainnet", {
      ...receipt,
      messages_sent: [
        { ...message, from_address: "0x1" },
        { ...message, to_address: "0x2" },
        message,
      ],
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].tokenIds).toEqual(["1050", "3577"]);
    const claim = getBridgeWithdrawalMessage("mainnet", requests[0]);
    expect(claim.payload).toEqual(message.payload.map(BigInt));
    expect(claim.messageHash).toBe(
      "0x90d43a021e7cd14b12813e63eebb7d74cb5dabdab35842bdba075f9211de274a",
    );
  });

  it("rejects wrong-network, reverted and truncated withdrawals", () => {
    expect(getReceiptWithdrawals("sepolia", receipt)).toEqual([]);
    expect(
      getReceiptWithdrawals("mainnet", {
        ...receipt,
        execution_status: "REVERTED",
      }),
    ).toEqual([]);
    expect(() =>
      getReceiptWithdrawals("mainnet", {
        ...receipt,
        messages_sent: [{ ...message, payload: message.payload.slice(0, -1) }],
      }),
    ).toThrow(/token count/);
  });
});

describe("L2 to L1 bridge withdrawal message", () => {
  it("reproduces the claimable mainnet message submitted by the bridge", () => {
    const message = getBridgeWithdrawalMessage("mainnet", {
      reqHash:
        "29203180383865108853271511929568201527851933988734205666355769646386238819128",
      ownerL1: "0xa66e02ad85461dbcb2800ccb8634f07c7497b9f2",
      ownerL2:
        "0x0721a6ca61a1ce9ed7d4d00ede9b5a75683de5620cb686e41416afef5db37ae6",
      tokenIds: [5973n],
    });

    expect(message.payload).toEqual([
      47517515292735721064405039216284240696n,
      85820433918194192604413931283368440047n,
      950145783199168457770625727422270971785256614386n,
      3225647039305201276101055897319319046098565249073506167455632960755000900326n,
      1n,
      5973n,
      0n,
    ]);
    expect(message.messageHash).toBe(
      "0x3c2721c0e264f084cee8283b69f7f573a75a21e8d281790eccafec626f2393a6",
    );
  });
});
