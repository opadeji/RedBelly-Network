# Architecture & maintenance

## Data flow

```
Browser (useMetrics hook)
   │  polls every REFRESH_INTERVAL_MS (≥ 60s)
   ▼
GET /api/metrics  (src/app/api/metrics/route.ts)
   │
   ├── getNetworkSnapshot()   ──▶ Redbelly JSON-RPC   (src/lib/rpc.ts)
   │      block height / time, gas price, sync status, pending tx
   │      cached NETWORK_CACHE_MS (default 10s)
   │
   ├── getBusinessSnapshot()  ──▶ Redbelly JSON-RPC   (src/lib/rpc.ts)
   │      exact scan of the last BUSINESS_SCAN_BLOCKS blocks
   │      cached BUSINESS_REFRESH_INTERVAL_MS (default 5 min)
   │
   └── getPartnerships() / getVerifiedEntities()  ──▶ data/*.json (static)
   │
   ▼
deriveMetrics() (src/lib/metrics.ts) shapes raw data into display Metric[]
   ▼
JSON response ──▶ client renders MetricsGrid, stale-data banner, etc.
```

`src/lib/rpc.ts` is the only file that knows `REDBELLY_RPC_URL` exists —
the browser never talks to the RPC directly, only to `/api/metrics`.

## Why two refresh cadences

Network metrics (block height, gas price, ...) are single RPC calls and
cheap to refresh every request. Business metrics (transaction count, active
addresses) require scanning hundreds of blocks, which is too slow to do on
every page load. So:

- Network metrics: fetched fresh (or from a ≤10s cache) on every request.
- Business metrics: computed in the background on a 5-minute cadence,
  served from cache. A request never waits on a live scan — see
  `getBusinessSnapshot()` in `src/lib/rpc.ts`:
  - If a cached value exists (fresh or stale), it's returned immediately
    and a refresh is kicked off in the background if stale.
  - If there is no cache at all (first request after a cold start), the
    scan is raced against a 1.2s timeout; if it doesn't finish in time the
    business metrics are simply omitted for that one request and populate
    on the next poll (≤60s later).

This means page load time is never coupled to RPC scan latency, satisfying
the sub-3-second load requirement even under a cold start.

## Caching implementation notes

`src/lib/cache.ts` is a simple in-memory `Map` plus a single-flight guard
(concurrent callers share one in-flight computation instead of each
triggering their own RPC round trips).

- **Self-hosted (Docker / `npm start`)**: the Node process is long-lived, so
  the cache persists for as long as the process runs. This is the primary
  target for the caching strategy.
- **Vercel serverless**: the cache persists only for the lifetime of a warm
  function instance. Low/medium traffic usually keeps one instance warm
  between requests, but a cold start (or a burst that spins up a new
  instance) starts with an empty cache — handled gracefully by the
  timeout-race behavior described above, not treated as an error case.

## Handling RPC downtime

`getNetworkSnapshot()` only overwrites the cache on a **successful** RPC
call. If the RPC is unreachable, the function falls back to the last
known-good cached value instead of throwing. The API route only returns a
502 if there has never been a successful snapshot at all (e.g. RPC
misconfigured at first deploy). Otherwise the client keeps rendering real
numbers with a stale-data banner (`isStale: true` once the snapshot is
older than 3× `REFRESH_INTERVAL_MS`).

## Tuning parameters (all in `.env` / `src/lib/constants.ts`)

| Variable | Default | Effect |
|---|---|---|
| `REDBELLY_NETWORK` | `mainnet` | Selects RPC URL / chain ID / explorer URL |
| `REFRESH_INTERVAL_MS` | `60000` | Client poll interval (floor: 60000) |
| `NETWORK_CACHE_MS` | `10000` | Server-side cache for cheap network metrics |
| `BUSINESS_REFRESH_INTERVAL_MS` | `300000` | Background refresh cadence for tx/address scan |
| `BUSINESS_SCAN_BLOCKS` | `500` | How many recent blocks to scan exactly |
| `BUSINESS_SCAN_CONCURRENCY` | `10` | Parallel `eth_getBlockByNumber` calls while scanning |
| `RPC_TIMEOUT_MS` | `8000` | Per-RPC-call timeout |
| `REDBELLY_TVL_ADDRESSES` | (empty) | Comma-separated addresses summed for TVL |
| `REDBELLY_NATIVE_USD_PRICE` | `0` | Native token USD price for TVL/volume conversion |

Raising `BUSINESS_SCAN_BLOCKS` gives a longer, more representative window
but takes proportionally longer to scan (bounded by
`BUSINESS_SCAN_CONCURRENCY`) — it only affects the background job, not
request latency.

## Maintenance

- **Partnerships / verified entities**: edit `data/partnerships.json` /
  `data/verified-entities.json` directly (see README for schema) and
  redeploy. No code changes needed.
- **TVL**: set `REDBELLY_TVL_ADDRESSES` to a comma-separated list of
  treasury/protocol contract addresses once real ones are identified.
- **Native token price**: set `REDBELLY_NATIVE_USD_PRICE`. Consider wiring
  this to a price oracle later — it's a plain env var for now to avoid
  adding a third-party price API as a dependency.
- **RPC method availability**: this project only calls RPC methods verified
  against the live mainnet endpoint (`eth_blockNumber`,
  `eth_getBlockByNumber`, `eth_gasPrice`, `eth_syncing`, `eth_chainId`,
  `eth_getBalance`, `txpool_status`). Notably `net_peerCount` and
  `net_version` are **not** implemented by the Redbelly RPC node and will
  error — don't reintroduce calls to them.
