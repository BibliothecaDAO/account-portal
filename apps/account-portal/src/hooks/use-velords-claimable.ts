import type { Address } from "@starknet-start/react";
import { SUPPORTED_L2_CHAIN_ID } from "@/utils/utils";
import { useProvider } from "@starknet-start/react";
import { useQuery } from "@tanstack/react-query";

import { StakingAddresses } from "@realms-world/constants";

const VELORDS_CLAIMABLE_REFETCH_INTERVAL_MS = 15_000;

/**
 * The raw `[low, high]` result of calling the reward pool's `claim` entrypoint for the recipient. A call runs the
 * entrypoint read-only with no account, so it reads the same for a multisig as for any other address.
 */
export function useVeLordsClaimable(recipient: Address | undefined) {
  const { provider } = useProvider();
  const rewardPoolAddress = StakingAddresses.rewardpool[SUPPORTED_L2_CHAIN_ID];

  return useQuery({
    queryKey: ["veLordsClaimable", rewardPoolAddress, recipient],
    queryFn: () => {
      if (!rewardPoolAddress || !recipient) throw new Error("reward pool and recipient are required");
      return provider.callContract({
        contractAddress: rewardPoolAddress,
        entrypoint: "claim",
        calldata: [recipient],
      });
    },
    enabled: !!recipient && !!rewardPoolAddress,
    refetchInterval: VELORDS_CLAIMABLE_REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
