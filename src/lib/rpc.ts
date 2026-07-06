import { RawRpcSnapshot, RawBusinessSnapshot } from "@/types";
import {
  RPC_URL,
  CHAIN_ID,
  TVL_ADDRESSES,
  NATIVE_USD_PRICE,
  BUSINESS_SCAN_BLOCKS,
  BUSINESS_SCAN_CONCURRENCY,
  RPC_TIMEOUT_MS,
  NETWORK_CACHE_MS,
  BUSINESS_REFRESH_INTERVAL_MS,
} from "./constants";
import { getCached, setCached, withSingleFlight } from "./cache";

async function rpc(method: string, params: any[] = []): Promise<any> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);
  try {
    const res = await fetch(RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`rpc_http_${res.status}`);
    const json = await res.json();
    if (json.error) throw new Error(`rpc_error_${json.error.code ?? ""}`);
    return json.result;
  } finally {
    clearTimeout(timeout);
  }
}

function toBlockHex(n: number): string {
  return `0x${n.toString(16)}`;
}

/** Runs `items` through `fn` with at most `concurrency` in flight at once. */
async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );
  return results;
}

/**
 * Fetches the cheap, fast-changing network metrics (block height, block
 * time, gas price, sync status, pending tx count) directly from the
 * Redbelly JSON-RPC endpoint. This is the ONLY file that knows the RPC URL.
 * Cached briefly server-side so concurrent visitors share one round trip.
 */
export async function getNetworkSnapshot(): Promise<RawRpcSnapshot> {
  const cached = getCached<RawRpcSnapshot>("network");
  if (cached && Date.now() - cached.updatedAt < NETWORK_CACHE_MS) {
    return cached.data;
  }

  try {
    return await withSingleFlight("network", () => fetchNetworkSnapshot());
  } catch (err) {
    // RPC is down. Fall back to the last known-good snapshot (however
    // stale) so the UI can keep showing real numbers behind a stale banner
    // instead of going blank.
    if (cached) return cached.data;
    throw err;
  }
}

async function fetchNetworkSnapshot(): Promise<RawRpcSnapshot> {
  const cachedAgain = getCached<RawRpcSnapshot>("network");
  if (cachedAgain && Date.now() - cachedAgain.updatedAt < NETWORK_CACHE_MS) {
    return cachedAgain.data;
  }

  // Single round trip: fetch the latest block by tag (no separate
  // eth_blockNumber call needed) alongside everything else, all in
  // parallel. "Block time" is derived from the local clock vs. the latest
  // block's own timestamp — how long ago it landed — rather than fetching
  // a second historical block just to diff two timestamps.
  const [latest, gasPrice, syncing, chainIdHex, txpool] = await Promise.all([
    rpc("eth_getBlockByNumber", ["latest", false]),
    rpc("eth_gasPrice"),
    rpc("eth_syncing").catch(() => false),
    rpc("eth_chainId").catch(() => CHAIN_ID),
    rpc("txpool_status").catch(() => null),
  ]);

  const blockNumber = Number(latest.number);
  const latestTs = Number(latest.timestamp) * 1000;
  const blockTimeMs = Math.max(0, Date.now() - latestTs);

  let pendingTxCount = 0;
  if (txpool && txpool.pending !== undefined) {
    pendingTxCount = Number(txpool.pending);
  }

  const snapshot: RawRpcSnapshot = {
    blockNumber,
    blockTimeMs,
    gasPriceWei: typeof gasPrice === "string" ? gasPrice : String(gasPrice),
    synced: syncing === false,
    pendingTxCount,
    chainId: Number(chainIdHex ?? CHAIN_ID),
    timestamp: Date.now(),
  };

  setCached("network", snapshot);
  return snapshot;
}

async function computeBusinessSnapshot(): Promise<RawBusinessSnapshot> {
  const latestBlockHex = await rpc("eth_blockNumber");
  const latestBlock = Number(latestBlockHex);
  const startBlock = Math.max(0, latestBlock - BUSINESS_SCAN_BLOCKS + 1);
  const blockNumbers = Array.from(
    { length: latestBlock - startBlock + 1 },
    (_, i) => startBlock + i,
  );

  const blocks = await mapWithConcurrency(
    blockNumbers,
    BUSINESS_SCAN_CONCURRENCY,
    (n) => rpc("eth_getBlockByNumber", [toBlockHex(n), true]).catch(() => null),
  );

  let txCount = 0;
  let valueWei = 0n;
  const uniqueAddresses = new Set<string>();
  let firstTs: number | null = null;
  let lastTs: number | null = null;

  for (const block of blocks) {
    if (!block) continue;
    const ts = Number(block.timestamp);
    if (firstTs === null || ts < firstTs) firstTs = ts;
    if (lastTs === null || ts > lastTs) lastTs = ts;

    const txs = block.transactions ?? [];
    txCount += txs.length;
    for (const tx of txs) {
      if (tx.from) uniqueAddresses.add(tx.from.toLowerCase());
      if (tx.to) uniqueAddresses.add(tx.to.toLowerCase());
      try {
        valueWei += BigInt(tx.value ?? "0x0");
      } catch {
        // ignore malformed value
      }
    }
  }

  const scanSpanMs = firstTs !== null && lastTs !== null ? (lastTs - firstTs) * 1000 : 0;
  const txVolumeUsd = NATIVE_USD_PRICE
    ? (Number(valueWei) / 1e18) * NATIVE_USD_PRICE
    : null;

  let tvlUsd: number | null = null;
  if (TVL_ADDRESSES.length > 0) {
    const balances = await Promise.all(
      TVL_ADDRESSES.map((addr) =>
        rpc("eth_getBalance", [addr, "latest"]).catch(() => "0x0"),
      ),
    );
    const totalWei = balances.reduce((sum, b) => sum + BigInt(b), 0n);
    tvlUsd = (Number(totalWei) / 1e18) * (NATIVE_USD_PRICE || 0);
  }

  return {
    tvlUsd,
    activeAddresses: uniqueAddresses.size,
    txCount,
    txVolumeUsd,
    scanBlocks: blocks.filter(Boolean).length,
    scanSpanMs,
    computedAt: Date.now(),
  };
}

/**
 * Business/research metrics (tx count, active addresses, TVL) require
 * scanning many blocks, which is too slow to do on every request. This
 * scans a fixed, exact window of the most recent blocks (no sampling or
 * extrapolation, so the numbers always match what the block explorer shows
 * for the same range) and caches the result, refreshed in the background on
 * BUSINESS_REFRESH_INTERVAL_MS. Callers always get an instant response from
 * cache except for the very first request after a cold start.
 */
export async function getBusinessSnapshot(): Promise<RawBusinessSnapshot | null> {
  const cached = getCached<RawBusinessSnapshot>("business");
  const isFresh = cached && Date.now() - cached.updatedAt < BUSINESS_REFRESH_INTERVAL_MS;

  // Kick off (or join) the background scan whenever the cache is missing or
  // stale. Deliberately not awaited by the caller below — a slow scan must
  // never hold up the HTTP response.
  const refreshPromise = isFresh
    ? null
    : withSingleFlight("business", async () => {
        const snapshot = await computeBusinessSnapshot();
        setCached("business", snapshot);
        return snapshot;
      }).catch(() => null);

  if (cached) {
    // Serve cached data immediately (fresh or stale-but-present); the
    // refresh above continues in the background for next time.
    return cached.data;
  }

  if (!refreshPromise) return null;

  // Cold start with nothing cached yet: give the first visitor a short
  // window to get real numbers, but never block past the page-load budget.
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1_200));
  return Promise.race([refreshPromise, timeout]);
}
