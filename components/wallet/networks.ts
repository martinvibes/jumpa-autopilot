/** The two lanes into one QoreChain wallet: same key, two address formats. */
export type DepositNetworkId = "native" | "evm";

export type DepositNetwork = {
  id: DepositNetworkId;
  name: string;
  caption: string;
};

export const DEPOSIT_NETWORKS: DepositNetwork[] = [
  {
    id: "native",
    name: "QoreChain testnet",
    caption: "qor1 address, for native QOR sends",
  },
  {
    id: "evm",
    name: "QoreChain EVM testnet",
    caption: "0x address, for EVM wallets on chain ID 9800",
  },
];
