import {
  Metric,
  MetricsSnapshot,
  RawRpcSnapshot,
  RawBusinessSnapshot,
  RpcStatus,
  Partnership,
  VerifiedEntity,
} from "@/types";
import {
  formatGwei,
  formatNumber,
  formatUsd,
  formatCompactNumber,
  formatDuration,
} from "./formatters";
import { STALE_THRESHOLD_MS, EXPLORER_URL } from "./constants";

function deriveStatus(raw: RawRpcSnapshot | null): RpcStatus {
  if (!raw) return "offline";
  if (!raw.synced || raw.blockTimeMs > 5000) return "degraded";
  return "online";
}

function deriveNetworkMetrics(raw: RawRpcSnapshot): Metric[] {
  return [
    {
      id: "block-number",
      label: "Block height",
      value: formatNumber(raw.blockNumber),
      caption: "Latest block confirmed by the network",
      href: `${EXPLORER_URL}/block/${raw.blockNumber}`,
    },
    {
      id: "block-time",
      label: "Time since last block",
      value: `${raw.blockTimeMs}`,
      unit: "ms",
      caption: "How long ago the latest block landed",
    },
    {
      id: "gas-price",
      label: "Gas price",
      value: formatGwei(raw.gasPriceWei),
      unit: "gwei",
      caption: "Current base fee per transaction",
    },
    {
      id: "sync-status",
      label: "Node status",
      value: raw.synced ? "Synced" : "Syncing",
      caption: "RPC node sync state (eth_syncing)",
    },
    {
      id: "pending-tx",
      label: "Pending transactions",
      value: formatNumber(raw.pendingTxCount),
      caption: "Transactions waiting in the mempool",
    },
  ];
}

function deriveBusinessMetrics(biz: RawBusinessSnapshot): Metric[] {
  const window = biz.scanSpanMs > 0 ? `last ${formatDuration(biz.scanSpanMs)}` : `last ${biz.scanBlocks} blocks`;

  return [
    {
      id: "tvl",
      label: "Total value locked",
      value: biz.tvlUsd === null ? "—" : formatUsd(biz.tvlUsd),
      caption:
        biz.tvlUsd === null
          ? "Not yet configured — set REDBELLY_TVL_ADDRESSES"
          : "Balance of configured treasury/protocol addresses",
      muted: biz.tvlUsd === null,
    },
    {
      id: "active-addresses",
      label: "Active addresses",
      value: formatCompactNumber(biz.activeAddresses),
      caption: `Unique addresses seen in the ${window} (exact, ${biz.scanBlocks} blocks scanned)`,
    },
    {
      id: "tx-count",
      label: "Transactions",
      value: formatCompactNumber(biz.txCount),
      caption: `Total transactions in the ${window} (exact, ${biz.scanBlocks} blocks scanned)`,
    },
    {
      id: "tx-volume",
      label: "Transaction volume",
      value: biz.txVolumeUsd === null ? "—" : formatUsd(biz.txVolumeUsd),
      caption:
        biz.txVolumeUsd === null
          ? "Not yet configured — set REDBELLY_NATIVE_USD_PRICE"
          : `Value transferred in the ${window}`,
      muted: biz.txVolumeUsd === null,
    },
  ];
}

export function deriveMetrics(
  raw: RawRpcSnapshot | null,
  biz: RawBusinessSnapshot | null,
  partnerships: Partnership[],
  verifiedEntities: VerifiedEntity[],
): MetricsSnapshot {
  const status = deriveStatus(raw);
  const isStale = raw ? Date.now() - raw.timestamp > STALE_THRESHOLD_MS : true;

  return {
    metrics: raw ? deriveNetworkMetrics(raw) : [],
    businessMetrics: biz ? deriveBusinessMetrics(biz) : [],
    partnerships,
    verifiedEntities,
    status,
    lastUpdated: raw?.timestamp ?? Date.now(),
    isStale,
  };
}
