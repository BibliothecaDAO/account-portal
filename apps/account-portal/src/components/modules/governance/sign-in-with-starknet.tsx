import type { ISiwsDomain, ISiwsMessage } from "@realms-world/siws";
import { useState } from "react";
import StarknetIcon from "@/components/icons/starknet.svg?react";
import { StarknetWalletButton } from "@/components/layout/starknet-wallet-button";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { isUserRejection } from "@/hooks/use-starknet-wallet";
import { authClient } from "@/utils/auth-client";
import { formatAddress } from "@/utils/utils";
import { useAccount, useSignTypedData } from "@starknet-start/react";
import { env } from "env";
import { LogOut } from "lucide-react";

import { SiwsTypedData } from "@realms-world/siws";

function getAuthHost() {
  const baseUrl = (import.meta.env.VITE_BASE_URL as string | undefined) ?? "";
  if (baseUrl) {
    try {
      return new URL(baseUrl).host;
    } catch {
      // Fall through to window location.
    }
  }
  return window.location.host;
}

function resolveSiwsChainId(chainId?: bigint) {
  if (chainId === BigInt("0x534e5f5345504f4c4941")) return "SN_SEPOLIA";
  if (chainId === BigInt("0x534e5f4d41494e")) return "SN_MAIN";
  return env.VITE_PUBLIC_CHAIN == "sepolia" ? "SN_SEPOLIA" : "SN_MAIN";
}

function createSiwsData(
  statement: string,
  address: string,
  nonce: string,
  chainId?: bigint,
) {
  const domain = getAuthHost();
  const origin = window.location.origin;
  const siwsDomain: ISiwsDomain = {
    version: "0.0.1",
    chainId: resolveSiwsChainId(chainId),
    name: domain,
    revision: "1",
  };
  const siwsMessage: ISiwsMessage = {
    address,
    statement,
    uri: origin,
    version: "0.0.5",
    nonce,
    issuedAt: new Date().toISOString(),
  };

  const signindata = new SiwsTypedData(siwsDomain, siwsMessage);
  return signindata;
}

export function Login() {
  const { address, chainId } = useAccount();
  const { data: session, refetch } = authClient.useSession();
  const [isSigningIn, setIsSigningIn] = useState(false);

  const { signTypedDataAsync } = useSignTypedData({});

  const signIn = async () => {
    if (!address) return;
    setIsSigningIn(true);
    try {
      const nonce = await authClient.siws.nonce({
        address: formatAddress(address),
      });
      // Without the server's nonce no signature can be verified, so none is asked for.
      if (!nonce.data?.nonce) throw new Error("No sign-in nonce");
      const signInData = createSiwsData(
        "Login to Realms.World with your Starknet Wallet",
        formatAddress(address),
        nonce.data.nonce,
        chainId,
      );
      let signature: Awaited<ReturnType<typeof signTypedDataAsync>>;
      try {
        signature = await signTypedDataAsync(signInData);
      } catch (error) {
        if (isUserRejection(error)) return;
        throw error;
      }
      const verified = await authClient.siws.verify({
        message: JSON.stringify(signInData),
        signature,
        address,
      });
      if (verified.error) throw new Error("Sign-in was not verified");
      await refetch();
      // refetch() resolves even when the read fails, so look at what it left behind.
      if (!authClient.$store.atoms.session?.get().data) {
        throw new Error("No session after sign-in");
      }
    } catch (error) {
      console.error("Could not sign in:", error);
      toast({
        variant: "destructive",
        title: "Could not sign in",
        description: "Try again.",
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  if (!address) {
    return <StarknetWalletButton className="w-full" />;
  }

  if (!session) {
    return (
      <Button
        type="button"
        onClick={() => void signIn()}
        disabled={isSigningIn}
      >
        <StarknetIcon className="mr-2 h-6 w-6" />
        Sign in to Edit Profile
      </Button>
    );
  }

  return (
    <div>
      <Button
        type="button"
        className="w-full"
        variant={"outline"}
        onClick={async () => {
          await authClient.signOut();
        }}
      >
        <LogOut />
        Logout
      </Button>
    </div>
  );
}
