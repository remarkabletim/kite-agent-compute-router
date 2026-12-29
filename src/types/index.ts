/**
 * Core Type Definitions for kite-agent-compute-router
 * Compatible with KiteAI x402 Protocol Specifications (eip155:2368)
 */

/**
 * Payment requirement issued by a compute provider to an agent.
 *
 * Describes the exact x402 payment the agent must satisfy before a compute
 * execution is dispatched. All monetary values are expressed in the smallest
 * unit of `tokenAddress` (e.g. wei for ERC-20 tokens with 18 decimals).
 */
export interface X402PaymentRequirement {
  /** Payment scheme identifier; always `"x402"` for this protocol. */
  scheme: "x402";
  /** Target Kite network the payment must be settled on. */
  network: "kite-testnet" | "kite-mainnet";
  /** EIP-155 chain ID; `2368` for Kite Testnet. */
  chainId: number; // 2368 for Kite Testnet
  /** Address of the provider receiving the payment. */
  payee: string;
  /** Amount due, in the smallest unit of `tokenAddress`. */
  amount: bigint;
  /** Contract address of the ERC-20 token used for settlement. */
  tokenAddress: string;
  /** Unique nonce preventing replay of this payment requirement. */
  expiry: number;
  /** Unix epoch timestamp (seconds) after which the requirement is invalid. */
  nonce: string;
}

/**
 * Signed proof that an x402 payment was made for a compute execution.
 *
 * Produced by the payer and verified by the router before an
 * {@link ExecutionRecord} transitions to `"VERIFIED"`.
 */
export interface X402Receipt {
  /** Unique identifier for this receipt, used for deduplication. */
  receiptId: string;
  /** Address that funded the payment. */
  payer: string;
  /** Address that received the payment. */
  payee: string;
  /** Settled amount, in the smallest unit of the payment token. */
  amount: bigint;
  /** Signature over the receipt payload, verifiable against `payer`. */
  signature: string;
  /** Unix epoch timestamp (seconds) when the receipt was created. */
  timestamp: number;
  /** Block number of the on-chain settlement, if already mined. */
  blockNumber?: number;
}

/**
 * Runtime configuration for an agent registered with the compute router.
 */
export interface AgentConfig {
  /** Stable identifier for the agent within the router. */
  agentId: string;
  /** On-chain account address used to sign and settle payments. */
  accountAddress: string;
  /** JSON-RPC endpoint used for chain reads and settlement submission. */
  rpcEndpoint: string;
  /** Minimum accumulated amount (smallest token unit) before settling on-chain. */
  settlementThreshold: bigint;
  /** Maximum time (milliseconds) to wait for a provider response. */
  timeoutMs: number;
}

/**
 * Lifecycle record for a single compute execution request.
 *
 * Records start as `"PENDING"`, become `"VERIFIED"` once a valid
 * {@link X402Receipt} is attached, or `"FAILED"` if verification or
 * execution does not succeed.
 */
export interface ExecutionRecord {
  /** Unique identifier for the execution request. */
  id: string;
  /** Current lifecycle state of the execution. */
  status: "PENDING" | "VERIFIED" | "FAILED";
  /** Unix epoch timestamp (seconds) when the record was created. */
  timestamp: number;
  /** Digest of the request payload, used for integrity checks. */
  payloadDigest: string;
  /** Payment receipt, present once the execution has been verified. */
  receipt?: X402Receipt;
}

/**
 * Compile-time assertions guarding the public type contract.
 *
 * These helpers emit no runtime code; they only fail type-checking if the
 * interfaces above drift from the invariants the router relies on.
 */
type AssertTrue<T extends true> = T;
type AssertFalse<T extends false> = T;
type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

/** `ExecutionRecord.status` must remain a closed union of the three lifecycle states. */
export type _ExecutionStatusIsClosedUnion = AssertTrue<
  IsExact<ExecutionRecord["status"], "PENDING" | "VERIFIED" | "FAILED">
>;

/** A receipt is only attached once verification succeeds, so it must stay optional. */
export type _ReceiptIsOptional = AssertTrue<
  IsExact<ExecutionRecord["receipt"], X402Receipt | undefined>
>;

/** Monetary amounts must never degrade to `number` and lose precision. */
export type _AmountsAreBigInt = AssertTrue<
  IsExact<X402PaymentRequirement["amount"], bigint> &
    IsExact<X402Receipt["amount"], bigint> &
    IsExact<AgentConfig["settlementThreshold"], bigint>
>;

/** The x402 scheme identifier is fixed by the protocol. */
export type _SchemeIsX402 = AssertTrue<
  IsExact<X402PaymentRequirement["scheme"], "x402">
>;

/** `blockNumber` is only known after on-chain settlement, so it must stay optional. */
export type _BlockNumberIsOptional = AssertTrue<
  IsExact<X402Receipt["blockNumber"], number | undefined>
>;

/** Sanity check that the assertion helpers are wired up correctly. */
export type _AssertFalseWorks = AssertFalse<IsExact<"a", "b">>;
