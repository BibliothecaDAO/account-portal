import type { getBridgeWithdrawalMessage } from "@/lib/bridge-withdrawal";
import { StarknetBridgeRealms } from "@/abi/L1/StarknetBridgeRealms";
import { useWriteContract } from "wagmi";

export function useWriteFinalizeWithdrawRealms(
  onSuccess?: (hash: string) => void,
) {
  const { writeContract, data, isPending, isError } = useWriteContract();
  function withdraw({
    route,
    payload,
  }: ReturnType<typeof getBridgeWithdrawalMessage>) {
    writeContract(
      {
        address: route.l1BridgeAddress,
        chainId: route.l1ChainId,
        abi: StarknetBridgeRealms,
        functionName: "withdrawTokens",
        args: [payload],
      },
      { onSuccess },
    );
  }
  return { withdraw, data, isPending, isError };
}
