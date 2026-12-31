# Starknet Realm ownership indexer

The account portal reads Starknet Realm ownership from PostgreSQL. The
`strk-realms-ownership` Apibara indexer rebuilds that table from ERC-721
`Transfer` events, beginning immediately before mainnet block `664162`.
All Starknet indexers select the current DNA stream host through the shared
`packages/apibara/streams.ts` configuration.

Apibara's Drizzle storage plugin records and reverses database writes during a
Starknet reorganisation. Transfers update the current owner, and transfers to
the zero address remove burned tokens. The indexer also maintains a checkpoint
that lets the UI distinguish initial sync, healthy, and stale data.

## Configuration

The indexer requires these server-side environment variables:

- `DATABASE_URL`: the same PostgreSQL database used by the account portal.
- `DNA_TOKEN`: a token from the DAO-owned Apibara account. It is not a wallet
  key and must never be committed or exposed through a `VITE_` variable.
- `VITE_PUBLIC_CHAIN=mainnet` for production.

The portal reads uncached on-chain Realm metadata through Alchemy when
`VITE_ALCHEMY_API_KEY` is set, and through a public Starknet RPC when it is not.

## Deploy

1. Apply the schema with `pnpm db:push` against the target database.
2. Build the indexers with `pnpm apibara:build`.
3. Start the ownership indexer with
   `pnpm --filter @realms-world/apibara start --indexer strk-realms-ownership`.
4. Wait until the initial replay reaches the current Starknet block. Account
   screens intentionally show a syncing message until then.
5. Redeploy the account portal against the same `DATABASE_URL`.
6. Run `pnpm --filter @realms-world/apibara ownership:smoke`.

Before running the production smoke test, set
`REALM_OWNERSHIP_SMOKE_ADDRESS` and
`REALM_OWNERSHIP_SMOKE_EXPECTED_COUNT`. Both are required: the test rejects an
empty index and verifies the chosen wallet's exact count. The known incident
wallet can therefore be checked for exactly 17 records without hard-coding a
personal address in the repository.

The account portal polls ownership every 15 seconds while a connected-wallet
screen is visible. This keeps recent transfers available for bridge selection
while avoiding background-tab polling. A missing checkpoint is reported as an
unavailable indexer; an old checkpoint is reported as stale.

## Local verification

Use a local or development PostgreSQL database, apply `pnpm db:push`, then start
the indexer and portal in separate terminals. Once the indexer reports a current
block, open `/realms` or `/realms/bridge` and connect the Starknet wallet in the
browser. No wallet private key or wallet API key belongs in the environment.
