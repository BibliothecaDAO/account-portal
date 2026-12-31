import { formatAddress, SUPPORTED_L2_CHAIN_ID } from "@/utils/utils";

import { StakingAddresses } from "@realms-world/constants";

const SOURCE_LABELS: Record<string, string> = {
  "0x045c587318c9ebcf2fbe21febf288ee2e3597a21cd48676005a5770a50d433c5":
    "Game + Marketplace Fees",
  "0x047230028629128ac5bfbb384d32f925e70e329b624fc5d82e9c60f5746795cd":
    "Crypts",
};

/**
 * The form a sender is stored in: lowercase, `0x` and 64 hex digits. A valid address in any other
 * spelling (no leading zero, mixed case) is brought to it; anything else is only lowercased.
 */
export function normalizeSourceFilter(source: string): string {
  return formatAddress(source.trim()).toLowerCase();
}

export function getVelordsSourceLabel(sender: string): string {
  // The same normalization the filter uses, so a spelling that matches rows also finds its label.
  const normalizedSender = normalizeSourceFilter(sender);
  const velordsAddress = formatAddress(
    StakingAddresses.velords[SUPPORTED_L2_CHAIN_ID] as string,
  );

  if (normalizedSender === velordsAddress) {
    return "veLords Exit Fees";
  }

  return SOURCE_LABELS[normalizedSender] ?? sender;
}

