# kite-agent-compute-router

[![KiteAI Ecosystem](https://img.shields.io/badge/Ecosystem-KiteAI-blue.svg)](https://gokite.ai)
[![Protocol](https://img.shields.io/badge/Protocol-x402-purple.svg)](https://x402.org)
[![Network](https://img.shields.io/badge/Network-Kite_Testnet_(2368)-green.svg)](https://rpc-testnet.gokite.ai)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Latency and Cost-Optimized Distributed GPU Compute Load Balancer & Fee Broker

---

## 🌟 Overview

**`kite-agent-compute-router`** is an open-source, production-grade protocol component designed for the **KiteAI** autonomous agent economy. Built directly on top of the **HTTP 402 (x402)** micro-settlement standard and Kite Chain (`eip155:2368`), this module provides seamless, cryptographic payment verification, state synchronization, and verifiable computation for decentralized AI agents.

### 🎯 Key Highlights
* **Native x402 Integration**: Out-of-the-box support for RFC-compliant HTTP 402 payment challenges and instantaneous signed receipt generation.
* **Autonomous Agent Readiness**: Designed for unattended AI worker swarms, orchestrators, and automated DeFi / DePIN pipelines.
* **Tamper-Resistant Verification**: Cryptographically anchored digests ensuring data integrity across high-concurrency RPC invocations.
* **Zero External Bloat**: Clean TypeScript architecture with minimal dependencies, optimized for edge nodes and serverless runtimes.

---

## 🏗️ Architecture

```
[ AI Agent Client / Consumer ]
            |
            | 1. HTTP Request (No Payment)
            v
[ AgentComputeRouter Gateway ]
            |
            | 2. HTTP 402 Payment Required (WWW-Authenticate: x402 ...)
            v
[ Client signs x402 Receipt (Kite Chain) ]
            |
            | 3. Retry with X-Payment-Receipt: <signature>
            v
[ AgentComputeRouter Verified Execution & State Anchor ]
```

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/remarkabletim/kite-agent-compute-router.git
cd kite-agent-compute-router

# Install dependencies
npm install
```

---

## 🚀 Quick Start

```typescript
import { AgentComputeRouter, X402PaymentHandler } from "@remarkabletim/kite-agent-compute-router";

// 1. Configure the Agent
const config = {
  agentId: "agent-alpha-01",
  accountAddress: "0xYourKiteAddress...",
  rpcEndpoint: "https://rpc-testnet.gokite.ai",
  settlementThreshold: 1000000n,
  timeoutMs: 5000,
};

// 2. Initialize the Engine
const engine = new AgentComputeRouter(config, process.env.AGENT_PRIVATE_KEY!);
engine.initialize();

// 3. Process an autonomous task
const result = engine.processOperation({
  action: "agent_inference",
  parameters: { model: "deepseek-r1", context_window: 8192 }
});

console.log("Execution Digest:", result.payloadDigest);
```

---

## 🛡️ Input Validation & Error Handling

The router validates all boundary inputs **before** any x402 handshake or RPC invocation, so malformed requests fail fast and never consume a payment challenge:

| Input | Boundary check | Behavior on violation |
| --- | --- | --- |
| `agentId` | Non-empty string | Throws `Error` during `initialize()` |
| `accountAddress` | `0x`-prefixed hex address | Throws `Error` during `initialize()` |
| `rpcEndpoint` | Parseable `http(s)` URL | Throws `Error` during `initialize()` |
| `settlementThreshold` | `> 0n` (bigint) | Throws `Error` during `initialize()` |
| `timeoutMs` | Finite, `> 0` | Throws `Error` during `initialize()` |
| `action` | Non-empty string | Throws `Error` before dispatch |
| `parameters` | Plain object (not `null`/array) | Throws `Error` before dispatch |

All validation failures are plain `Error` instances whose `message` names the offending field, so callers and tests can match on it directly (for example, `accountAddress` must be a `0x`-prefixed hex address).

Edge cases worth asserting in `test/engine.test.ts`:

* `agentId` containing only whitespace is rejected, not treated as a valid non-empty string.
* `parameters` passed as an array (`[]`) is rejected even though `typeof [] === "object"`.
* `timeoutMs` of `0`, `-1`, and `NaN` all fail the finite/`> 0` check.
* `settlementThreshold` of `0n` is rejected, while `1n` is accepted.

Additional defensive behavior:

* A missing or malformed `X-Payment-Receipt` header is rejected with HTTP `402` and a fresh challenge — no execution occurs and no `payloadDigest` is emitted.
* RPC calls that exceed `timeoutMs` are aborted and surfaced as a descriptive error rather than hanging the worker.
* Failed payment verification aborts the operation before state anchoring, keeping the settlement ledger consistent.

---

## 🧪 Testing

Run the included unit test suite:

```bash
npx ts-node test/engine.test.ts
```

All core state transitions and x402 payment handshakes are fully covered with deterministic assertions.

---

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](LICENSE) file for details. Built with ❤️ for the KiteAI Autonomous Economy.
