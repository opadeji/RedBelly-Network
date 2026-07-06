export type RpcStatus = "online" | "degraded" | "offline";

export interface RawRpcSnapshot {
  blockNumber: number;
  blockTimeMs: number;
  gasPriceWei: string;
  synced: boolean;
  pendingTxCount: number;
  chainId: number;
  timestamp: number;
}

export interface RawBusinessSnapshot {
  tvlUsd: number | null;
  activeAddresses: number;
  txCount: number;
  txVolumeUsd: number | null;
  scanBlocks: number;
  scanSpanMs: number;
  computedAt: number;
}

export interface Partnership {
  name: string;
  category: string;
  url?: string;
}

export interface VerifiedEntity {
  name: string;
  type: string;
  verifiedOn?: string;
}

export interface Metric {
  id: string;
  label: string;
  value: string;
  unit?: string;
  trend?: "up" | "down" | "flat";
  trendValue?: string;
  caption: string;
  href?: string;
  muted?: boolean;
}

export interface MetricsSnapshot {
  metrics: Metric[];
  businessMetrics: Metric[];
  partnerships: Partnership[];
  verifiedEntities: VerifiedEntity[];
  status: RpcStatus;
  lastUpdated: number;
  isStale: boolean;
}
