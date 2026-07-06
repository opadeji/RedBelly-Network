"use client";

import { RpcStatus } from "@/types";

interface StatusMeta {
  label: string;
  dotClass: string;
  textClass: string;
}

const STATUS_META: Record<RpcStatus, StatusMeta> = {
  online: { label: "Online", dotClass: "bg-mint", textClass: "text-mint" },
  degraded: {
    label: "Degraded",
    dotClass: "bg-yellow-400",
    textClass: "text-yellow-400",
  },
  offline: { label: "Offline", dotClass: "bg-ember", textClass: "text-ember" },
};

export function useRpcStatus(status: RpcStatus | undefined): StatusMeta {
  return STATUS_META[status ?? "offline"];
}
