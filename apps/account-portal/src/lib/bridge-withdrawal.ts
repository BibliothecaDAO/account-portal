import type { BridgeNetwork } from "@realms-world/bridge";
import { encodePacked, keccak256 } from "viem";

import {
  decodeBridgePayload,
  getBridgeNetworkConfig,
  normalizeBridgeRequest,
} from "@realms-world/bridge";

export function getReceiptWithdrawals(
  network: BridgeNetwork,
  receipt: {
    execution_status: string;
    messages_sent: {
      from_address: string;
      to_address: string;
      payload: string[];
    }[];
  },
) {
  if (receipt.execution_status !== "SUCCEEDED") return [];
  const route = getBridgeNetworkConfig(network);
  return receipt.messages_sent
    .filter(
      ({ from_address, to_address }) =>
        BigInt(from_address) === BigInt(route.l2BridgeAddress) &&
        BigInt(to_address) === BigInt(route.l1BridgeAddress),
    )
    .map(({ payload }) =>
      decodeBridgePayload(network, "withdrawal", payload.map(BigInt)),
    )
    .filter(({ tokenIds }) => tokenIds.length > 0);
}

export function getBridgeWithdrawalMessage(
  network: BridgeNetwork,
  request: {
    reqHash: bigint | string;
    ownerL1: bigint | string;
    ownerL2: bigint | string;
    tokenIds: readonly (bigint | string)[];
  },
) {
  const route = getBridgeNetworkConfig(network);
  const normalized = normalizeBridgeRequest(network, "withdrawal", request);
  const payload = normalized.payload.map(BigInt);
  const messageHash = keccak256(
    encodePacked(
      ["uint256", "uint256", "uint256", "uint256[]"],
      [
        BigInt(route.l2BridgeAddress),
        BigInt(route.l1BridgeAddress),
        BigInt(payload.length),
        payload,
      ],
    ),
  );

  return { messageHash, payload, route };
}
