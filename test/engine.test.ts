import assert from "assert";
import { AgentComputeRouter } from "../src/core/engine";
import { X402PaymentHandler } from "../src/x402/client";
import { X402PaymentRequirement } from "../src/types";

/**
 * End-to-end smoke tests for the Kite compute router.
 *
 * Exercises the router against an in-memory mock configuration (no network
 * calls are made) and covers three flows:
 *
 * 1. Unverified operation submission returns a PENDING record with an `op_` id.
 * 2. x402 receipt generation and verification against a payment requirement.
 * 3. Verified operation submission transitions the record to VERIFIED and
 *    updates aggregate router statistics.
 *
 * The shared `config` below is reused across all three flows so that the
 * payer address used to generate receipts matches the address the router
 * attributes records to; changing it would break the stat assertions in
 * flow 3.
 */
function runTests() {
  console.log("Running test suite for kite-agent-compute-router...");

  // Shared fixture: a deterministic agent/account pair plus a low settlement
  // threshold so small test amounts still exercise the settlement path.
  const config = {
    agentId: "test-agent-001",
    accountAddress: "0x1111111111111111111111111111111111111111",
    rpcEndpoint: "https://rpc-testnet.gokite.ai",
    settlementThreshold: 1000000n,
    timeoutMs: 5000,
  };

  const engine = new AgentComputeRouter(config, "mock-private-key-12345");
  engine.initialize();

  // Test 1: Operation processing
  // Submitting without a receipt should queue the operation as PENDING.
  const op = engine.processOperation({ action: "test_inference", query: "kite-protocol" });
  // Unpaid work is accepted but never marked VERIFIED.
  assert.strictEqual(op.status, "PENDING");
  // Record ids are namespaced with `op_` so they can be distinguished from
  // receipt and settlement identifiers in logs.
  assert.ok(op.id.startsWith("op_"));

  // Test 2: x402 receipt generation & verification
  // A receipt generated for the configured payer must verify against the
  // original payment requirement.
  const handler = new X402PaymentHandler("test-key", config.accountAddress);
  const requirement: X402PaymentRequirement = {
    scheme: "x402",
    network: "kite-testnet",
    chainId: 2368,
    payee: "0x2222222222222222222222222222222222222222",
    amount: 500000n,
    tokenAddress: "0x0000000000000000000000000000000000000000",
    nonce: "nonce-9988",
    // Expiry is set in the future so verification only fails on real
    // mismatches rather than on a stale timestamp.
    expiry: Date.now() + 60000,
  };

  const receipt = handler.generateReceipt(requirement);
  // The receipt must be attributed to the handler's configured payer.
  assert.strictEqual(receipt.payer, config.accountAddress);
  // Round-trip: a freshly generated receipt verifies against its requirement.
  assert.ok(handler.verifyReceipt(receipt, requirement));

  // Edge case: a requirement whose expiry is already in the past must be
  // rejected even though the receipt itself was generated correctly.
  const expiredRequirement: X402PaymentRequirement = {
    ...requirement,
    nonce: "nonce-expired",
    expiry: Date.now() - 1000,
  };
  const expiredReceipt = handler.generateReceipt(expiredRequirement);
  assert.strictEqual(handler.verifyReceipt(expiredReceipt, expiredRequirement), false);

  // Test 3: Verified operation processing
  // Supplying a valid receipt should mark the operation as VERIFIED and be
  // reflected in the router's aggregate stats.
  const verifiedOp = engine.processOperation({ action: "paid_execution" }, receipt);
  assert.strictEqual(verifiedOp.status, "VERIFIED");

  // Two records total (one PENDING, one VERIFIED), exactly one of which was
  // paid for, so the counters must line up as 2 / 1.
  const stats = engine.getStats();
  assert.strictEqual(stats.totalRecords, 2);
  assert.strictEqual(stats.verifiedCount, 1);

  console.log("✅ All kite-agent-compute-router test assertions passed successfully!");
}

runTests();
