# Project Structure

Here’s the structure we’ll use:

```
escrow-smc/
├─ contracts/
│  ├─ Escrow.sol              # Our main smart contract (MVP)
│  └─ interfaces/             # (Optional later) interfaces for upgrades/integration
├─ scripts/
│  ├─ deploy.ts               # Deploy contract to local/testnet
│  └─ interact.ts             # (Later) demo: create deal, deposit, claim, etc.
├─ test/
│  └─ Escrow.test.ts          # Unit tests (critical for safety)
├─ hardhat.config.ts          # Compiler + networks + plugins
├─ .env                       # Private keys / RPC URL (never commit)
├─ package.json
└─ README.md                  # Product docs (we’ll write short docs)
```

## Why this structure works

*   `contracts/`: Your “backend core” (but immutable once deployed).
*   `scripts/`: Your “ops tooling” (deploy / interact / migrations).
*   `test/`: Non-negotiable (smart contracts need stronger testing than typical backend).
*   `.env`: Protects secrets.