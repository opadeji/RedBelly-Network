export const NETWORKS = {
  mainnet: {
    rpcUrl: "https://governors.mainnet.redbelly.network",
    chainId: 151,
    explorerUrl: "https://explorer.redbelly.network",
    label: "Mainnet",
  },
  testnet: {
    rpcUrl: "https://rpc-testnet.redbelly.network",
    chainId: 153,
    explorerUrl: "https://explorer.testnet.redbelly.network",
    label: "Testnet",
  },
} as const;

export type NetworkName = keyof typeof NETWORKS;

// Dashboard targets mainnet by default — this is a *public* dashboard meant
// to prove real network activity, so mainnet data is what matters. Set
// REDBELLY_NETWORK=testnet (or override REDBELLY_RPC_URL/REDBELLY_CHAIN_ID
// directly) to point at testnet instead.
const NETWORK_NAME = (process.env.REDBELLY_NETWORK as NetworkName) ?? "mainnet";
const NETWORK = NETWORKS[NETWORK_NAME] ?? NETWORKS.mainnet;

export const RPC_URL = process.env.REDBELLY_RPC_URL ?? NETWORK.rpcUrl;
export const CHAIN_ID = Number(process.env.REDBELLY_CHAIN_ID ?? NETWORK.chainId);
export const EXPLORER_URL = process.env.REDBELLY_EXPLORER_URL ?? NETWORK.explorerUrl;
export const NETWORK_LABEL = NETWORK.label;

// How often the client polls /api/metrics, in milliseconds. Also the
// requirement floor — do not set below 60s.
export const REFRESH_INTERVAL_MS = Math.max(
  60_000,
  Number(process.env.REFRESH_INTERVAL_MS ?? 60_000),
);

// If a snapshot is older than this, the UI treats the data as stale.
export const STALE_THRESHOLD_MS = REFRESH_INTERVAL_MS * 3;

// Cheap network metrics (block height, gas, etc.) are cached server-side for
// this long so concurrent visitors share one upstream RPC round trip instead
// of each triggering their own.
export const NETWORK_CACHE_MS = Number(
  process.env.NETWORK_CACHE_MS ?? 10_000,
);

// Heavy business metrics (tx count / active addresses) require scanning many
// blocks. They're computed on a slower cadence in the background and served
// from cache, decoupled from the 60s network-metrics refresh so a slow scan
// never blocks page load.
export const BUSINESS_REFRESH_INTERVAL_MS = Number(
  process.env.BUSINESS_REFRESH_INTERVAL_MS ?? 5 * 60_000,
);

// Exact (non-extrapolated) scan window for tx/address metrics: the most
// recent N blocks are scanned in full and the metric caption reports the
// real elapsed time span they cover, so the number is always verifiable
// against the block explorer rather than a statistical extrapolation.
export const BUSINESS_SCAN_BLOCKS = Number(
  process.env.BUSINESS_SCAN_BLOCKS ?? 500,
);

// How many block-fetch RPC calls to run concurrently while scanning.
export const BUSINESS_SCAN_CONCURRENCY = Number(
  process.env.BUSINESS_SCAN_CONCURRENCY ?? 10,
);

// Per-call RPC timeout so one slow/hanging call can't stall a whole request.
export const RPC_TIMEOUT_MS = Number(process.env.RPC_TIMEOUT_MS ?? 8_000);

// Addresses (comma-separated) to include when computing TVL via
// `eth_getBalance`. Left empty until real treasury/protocol addresses are
// available — the UI shows "Not yet configured" rather than a misleading $0.
export const TVL_ADDRESSES = (process.env.REDBELLY_TVL_ADDRESSES ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// USD price of the native token for converting balances/volumes to USD.
export const NATIVE_USD_PRICE = Number(
  process.env.REDBELLY_NATIVE_USD_PRICE ?? 0,
);
