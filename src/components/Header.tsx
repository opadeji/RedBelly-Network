import { RpcStatus } from "@/types";
import { useRpcStatus } from "@/hooks/useRpcStatus";
import { formatRelativeTime } from "@/lib/formatters";
import { NETWORK_LABEL } from "@/lib/constants";

interface HeaderProps {
  status?: RpcStatus;
  lastUpdated?: number;
}

export function Header({ status, lastUpdated }: HeaderProps) {
  const meta = useRpcStatus(status);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
      <div className="flex items-center gap-3">
        <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="shrink-0">
          <circle cx="15" cy="15" r="14" stroke="#E0432B" strokeWidth="1.5" />
          <circle cx="15" cy="15" r="5" fill="#E0432B" />
        </svg>
        <div>
          <h1 className="font-display text-xl text-bone">Redbelly Network</h1>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
            Public dashboard · {NETWORK_LABEL}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
        <span className={meta.textClass}>{meta.label}</span>
        {lastUpdated && (
          <span className="text-dim">· updated {formatRelativeTime(lastUpdated)}</span>
        )}
      </div>
    </header>
  );
}
