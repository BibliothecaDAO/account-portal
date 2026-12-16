import type { getBridgeWithdrawalMessage } from "@/lib/bridge-withdrawal";
import { StarknetMessaging } from "@/abi/L1/StarknetMessaging";
import { useReadContract } from "wagmi";

export function useWithdrawalMessageCount({
  route,
  messageHash,
}: ReturnType<typeof getBridgeWithdrawalMessage>) {
  return useReadContract({
    address: route.messagingAddress,
    abi: StarknetMessaging,
    functionName: "l2ToL1Messages",
    args: [messageHash],
    chainId: route.l1ChainId,
    query: { refetchInterval: 10_000, refetchIntervalInBackground: false },
  });
}
