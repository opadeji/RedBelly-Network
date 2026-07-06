import { Metric } from "@/types";
import { MetricCard } from "./MetricCard";

interface MetricsGridProps {
  metrics: Metric[];
}

export function MetricsGrid({ metrics }: MetricsGridProps) {
  if (metrics.length === 0) {
    return (
      <div className="border border-dashed border-line p-12 text-center">
        <p className="font-mono text-sm text-dim">
          No data yet. The RPC proxy hasn&apos;t responded.
        </p>
      </div>
    );
  }

  return (
    <div
      className="grid gap-px"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))" }}
    >
      {metrics.map((metric, index) => (
        <MetricCard key={metric.id} metric={metric} index={index} />
      ))}
    </div>
  );
}
