import type { NormalizedBridgeRequest } from "@realms-world/bridge";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWithdrawalMessageCount } from "@/hooks/bridge/useWithdrawalMessageCount";
import { useWriteFinalizeWithdrawRealms } from "@/hooks/bridge/useWriteFinalizeWithdrawRealms";
import { getBridgeEventExplorer } from "@/lib/bridge-history";
import {
  getBridgeWithdrawalMessage,
  getReceiptWithdrawals,
} from "@/lib/bridge-withdrawal";
import { starknetRpcUrl } from "@/utils/starknet-rpc";
import { useQuery } from "@tanstack/react-query";
import { env } from "env";
import { RpcProvider } from "starknet";
import { useAccount } from "wagmi";

const network = env.VITE_PUBLIC_CHAIN === "sepolia" ? "sepolia" : "mainnet";

function RecoveredWithdrawal({
  request,
}: {
  request: NormalizedBridgeRequest;
}) {
  const { address, chainId } = useAccount();
  const message = getBridgeWithdrawalMessage(network, request);
  const count = useWithdrawalMessageCount(message);
  const {
    withdraw,
    isPending,
    isError,
    data: hash,
  } = useWriteFinalizeWithdrawRealms();
  const { ownerL1, tokenIds } = request;
  return (
    <div className="space-y-2 rounded-md border p-3">
      <p className="text-foreground font-medium">
        Realms {tokenIds.map((id) => `#${id}`).join(", ")}
      </p>
      <p className="break-all">Ethereum recipient: {ownerL1}</p>
      {hash ? (
        <a
          className="text-primary underline"
          href={
            getBridgeEventExplorer(
              network,
              String(message.route.l1ChainId),
              hash,
            ).url
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          View submitted withdrawal on Etherscan
        </a>
      ) : count.isError ? (
        <p>Could not check Ethereum. Retrying…</p>
      ) : count.data === undefined ? (
        <p>Checking Ethereum…</p>
      ) : count.data === 0n ? (
        <p>This withdrawal is still processing or has already been claimed.</p>
      ) : address?.toLowerCase() !== ownerL1 ? (
        <p>Connect the recipient’s Ethereum wallet to claim.</p>
      ) : chainId !== message.route.l1ChainId ? (
        <p>Switch your wallet to Ethereum {network} to claim.</p>
      ) : (
        <>
          <Button
            size="sm"
            disabled={isPending}
            onClick={() => withdraw(message)}
          >
            {isPending ? "Confirm in wallet…" : "Complete Withdraw"}
          </Button>
          {isError && (
            <p role="alert">Withdrawal was not submitted. Try again.</p>
          )}
        </>
      )}
    </div>
  );
}

export function WithdrawalLookup() {
  const [input, setInput] = useState("");
  const [hash, setHash] = useState("");
  const lookup = useQuery({
    queryKey: ["bridge-withdrawal", network, hash],
    enabled: !!hash,
    retry: false,
    queryFn: async () => {
      const provider = new RpcProvider({ nodeUrl: starknetRpcUrl });
      const receipt = await provider.getTransactionReceipt(hash);
      if (!("messages_sent" in receipt)) throw new Error("Receipt unavailable");
      return getReceiptWithdrawals(network, receipt);
    },
  });
  return (
    <div className="text-muted-foreground mb-4 space-y-2 text-sm">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          const value = input.trim();
          if (hash === value) void lookup.refetch();
          else setHash(value);
        }}
      >
        <label className="block" htmlFor="withdrawal-hash">
          Missing a withdrawal? Enter the Starknet transaction hash.
        </label>
        <div className="flex gap-2">
          <Input
            id="withdrawal-hash"
            placeholder="0x…"
            required
            pattern="\s*0x[0-9a-fA-F]{1,64}\s*"
            title="Enter a hexadecimal Starknet transaction hash starting with 0x"
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setHash("");
            }}
          />
          <Button variant="outline" disabled={lookup.isFetching}>
            {lookup.isFetching ? "Checking…" : "Find"}
          </Button>
        </div>
      </form>
      <div role="status" className="space-y-2">
        {lookup.isError ? (
          <p>Could not read this transaction. Check the hash and try again.</p>
        ) : lookup.data?.length === 0 ? (
          <p>No Realm withdrawal found in this transaction.</p>
        ) : (
          lookup.data?.map((request) => (
            <RecoveredWithdrawal key={request.requestKey} request={request} />
          ))
        )}
      </div>
    </div>
  );
}
