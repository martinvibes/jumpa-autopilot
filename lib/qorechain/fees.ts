// Fees the saver's own transactions pay. Import-free, so screens can quote them.

/** uqor per unit of gas: the SDK's default price, above the chain's 0.1 floor. */
export const GAS_PRICE_UQOR = 0.15;

/** Gas the saver's hybrid-signed transactions reserve by default. */
export const OWNER_GAS = 800_000;

/** A bank send; one hybrid-signed MsgSend uses about half of this. */
export const SEND_GAS = 400_000;

/** A Cosmos fee is the full reservation, used or not. */
export const feeUqor = (gas: number) => BigInt(Math.ceil(gas * GAS_PRICE_UQOR));

/** Allowance for the vault call's own EVM gas, about 0.005 QOR at testnet prices. */
export const EVM_GAS_ALLOWANCE_UQOR = 10_000n;

export const SEND_FEE_UQOR = feeUqor(SEND_GAS);

/** A vault move: the window that scopes it, plus the EVM call. An upper bound. */
export const VAULT_FEE_UQOR = feeUqor(OWNER_GAS) + EVM_GAS_ALLOWANCE_UQOR;
