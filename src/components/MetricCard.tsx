import { Metric } from "@/types";

interface MetricCardProps {
  metric: Metric;
  index: number;
}

export function MetricCard({ metric, index }: MetricCardProps) {
  const Wrapper = metric.href ? "a" : "div";
  const wrapperProps = metric.href
    ? { href: metric.href, target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <Wrapper
      {...wrapperProps}
      className="group relative block border border-line bg-panel p-5 transition-colors hover:border-ember/60"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
          {metric.label}
        </span>
        {metric.trend && (
          <span
            className={`shrink-0 font-mono text-[11px] ${
              metric.trend === "up" ? "text-ember" : "text-mint"
            }`}
          >
            {metric.trend === "up" ? "▲" : "▼"} {metric.trendValue}
          </span>
        )}
      </div>

      <div className="mt-3 flex items-end gap-1.5">
        <span
          className={`font-display text-4xl tabular-nums ${metric.muted ? "text-dim" : "text-bone"}`}
        >
          {metric.value}
        </span>
        {metric.unit && (
          <span className="pb-1 font-mono text-sm text-dim">{metric.unit}</span>
        )}
      </div>

      <p className="mt-3 text-[13px] leading-snug text-dim">{metric.caption}</p>

      <div className="absolute inset-x-0 bottom-0 h-px scale-x-0 bg-ember transition-transform duration-300 group-hover:scale-x-100" />
    </Wrapper>
  );
}
