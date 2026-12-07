import { SUPPORTED_L2_CHAIN_ID } from "@/utils/utils";
import { starknetRpcUrl } from "@/utils/starknet-rpc";
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { RpcProvider } from "starknet";
import { z } from "zod";

import { StakingAddresses } from "@realms-world/constants";

import { firstWeekStartSeconds, getPeriodRange } from "./velords-analytics";
import { readPoolRewards } from "./velords-pool.server";

const GetVelordsPoolRewardsInput = z.object({
  period: z.enum(["3m", "6m", "1y"]).optional(),
});

/** What the reward pool pays holders each week of the period, read from the pool's own ledger. */
export const getVelordsPoolRewards = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => GetVelordsPoolRewardsInput.parse(input))
  .handler(async (ctx) => {
    const period = ctx.data.period ?? "3m";
    const now = new Date();
    const { start, end } = getPeriodRange(period, now);
    const rewards = await readPoolRewards({
      provider: new RpcProvider({ nodeUrl: starknetRpcUrl }),
      poolAddress: StakingAddresses.rewardpool[SUPPORTED_L2_CHAIN_ID] as string,
      startSeconds: firstWeekStartSeconds(start),
      endSeconds: Math.floor(end.getTime() / 1000),
      nowMs: now.getTime(),
    });
    return { period, ...rewards };
  });

export const getVelordsPoolRewardsQueryOptions = (
  input?: z.infer<typeof GetVelordsPoolRewardsInput>,
) =>
  queryOptions({
    queryKey: ["velordsPoolRewards", input],
    queryFn: () => getVelordsPoolRewards({ data: input ?? {} }),
  });
