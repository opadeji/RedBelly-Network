# Redbelly Network — Public Dashboard

A live public dashboard for Redbelly Network on-chain activity: block
height, block time, gas price, node sync status, pending transactions,
transaction volume, active addresses, TVL, verified entities, and
partnerships. All on-chain figures are fetched directly from the Redbelly
JSON-RPC endpoint — no third-party data aggregator is used as a source.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

By default the dashboard targets **mainnet** (`REDBELLY_NETWORK=mainnet`,
chain ID 151). Set `REDBELLY_NETWORK=testnet` in `.env.local` to point at
testnet (chain ID 153) instead, or override `REDBELLY_RPC_URL` /
`REDBELLY_CHAIN_ID` / `REDBELLY_EXPLORER_URL` directly.

## What's real vs. what needs input

| Metric | Source | Status |
|---|---|---|
| Block height, block time, gas price, node sync status, pending tx | `eth_blockNumber`, `eth_getBlockByNumber`, `eth_gasPrice`, `eth_syncing`, `txpool_status` | Live, no configuration needed |
| Transactions / active addresses | Exact scan of the most recent `BUSINESS_SCAN_BLOCKS` blocks (default 500) via `eth_getBlockByNumber(..., true)` | Live, no configuration needed |
| TVL | Sum of `eth_getBalance` over `REDBELLY_TVL_ADDRESSES` | Shows **"Not yet configured"** until you set real treasury/protocol addresses in the env |
| Transaction volume (USD) | Native-token volume × `REDBELLY_NATIVE_USD_PRICE` | Shows **"Not yet configured"** until you set a price |
| Partnerships | `data/partnerships.json` | Empty by default — edit the file |
| Verified entities | `data/verified-entities.json` | Empty by default — edit the file |

TVL, tx volume, partnerships, and verified entities are deliberately **not**
faked with placeholder numbers — an empty/unconfigured state is shown
instead, so nothing on the dashboard is ever inaccurate.

### Why "transactions" isn't labeled "24h"

Redbelly's block production interval is not constant (observed anywhere
from ~1s to ~40s+ between blocks on mainnet), so "blocks in the last 24h" is
a moving target. Rather than sampling a sparse set of blocks across a fixed
24h window and extrapolating (which can drift from the real number), the
dashboard scans a fixed, exact window of the most recent N blocks — no
sampling, no extrapolation — and reports the real elapsed time that window
covers (e.g. "last 500 blocks, ~38m"). Every number shown can be checked
against the block explorer for the same block range and will match exactly.

### Editing partnerships / verified entities

Both files are plain JSON arrays, loaded at request time:

```json
// data/partnerships.json
[{ "name": "Example Protocol", "category": "DeFi", "url": "https://example.com" }]

// data/verified-entities.json
[{ "name": "Example Institution", "type": "Custodian", "verifiedOn": "2026-01-15" }]
```

No code changes or redeploy-time build steps are needed beyond a normal
deploy — commit the JSON changes and redeploy.

## Handling RPC downtime

- The client polls `/api/metrics` every `REFRESH_INTERVAL_MS` (≥ 60s).
- The server caches the last known-good snapshot in memory. If the upstream
  RPC call fails, the API keeps serving that last-good snapshot instead of
  an error, and the response's `isStale` flag flips to `true` once the data
  is older than 3× the refresh interval.
- The client renders a visible stale-data banner whenever `isStale` is true,
  while continuing to display the last known values.
- Only if the RPC has never once succeeded (e.g. first deploy with a
  misconfigured RPC URL) does the API return a 502 and the UI show an empty
  state.

## Deployment

One-command deploy, either target:

```bash
npm run deploy:vercel   # ./scripts/deploy.sh vercel
npm run deploy:docker   # ./scripts/deploy.sh docker
```

- **Vercel**: runs `npx vercel --prod`. First run will prompt you to log in
  and link the project. Set the environment variables from `.env.example`
  in the Vercel project settings (Production + Preview).
- **Self-hosted (Docker)**: runs `docker compose up -d --build`, which
  builds the multi-stage `Dockerfile` and starts the container on port
  3000. Copies `.env.example` to `.env` on first run if you haven't created
  one — edit it first if you want non-default settings.

Both paths use the same `Dockerfile`/Next.js build, so behavior is
identical between the two environments.

## Architecture & maintenance

See [ARCHITECTURE.md](./ARCHITECTURE.md) for data flow, caching strategy,
and where to change tuning parameters (scan window size, refresh cadence,
timeouts).

## Folder map

```
data/         → maintained JSON (partnerships, verified entities)
src/lib/      → RPC client (rpc.ts), caching (cache.ts), data loading
                (entities.ts), metric shaping (metrics.ts), config
                (constants.ts)
src/hooks/    → client polling (useMetrics) + status labels (useRpcStatus)
src/components/ → pure display, no fetching logic
src/app/      → page assembly + the /api/metrics server proxy
scripts/      → deploy.sh (Vercel / Docker)
```
