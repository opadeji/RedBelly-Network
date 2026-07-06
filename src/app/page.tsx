"use client";

import { useMetrics } from "@/hooks/useMetrics";
import { Header } from "@/components/Header";
import { MetricsGrid } from "@/components/MetricsGrid";
import { StaleDataBanner } from "@/components/StaleDataBanner";
import { RefreshCountdown } from "@/components/RefreshCountdown";
import { CHAIN_ID } from "@/lib/constants";

export default function DashboardPage() {
  const { snapshot, isLoading, secondsUntilRefresh } = useMetrics();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-10">
      <Header status={snapshot?.status} lastUpdated={snapshot?.lastUpdated} />

      <section className="mt-8">
        <StaleDataBanner visible={Boolean(snapshot?.isStale)} />

        {isLoading && !snapshot ? (
          <div
            className="grid gap-px"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))" }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse border border-line bg-panel"
              />
            ))}
          </div>
        ) : !snapshot ? (
          <div className="border border-dashed border-line p-12 text-center">
            <p className="font-mono text-sm text-dim">
              Unable to reach the Redbelly RPC and no cached data is available yet.
              Retrying automatically every {secondsUntilRefresh}s.
            </p>
          </div>
        ) : (
          <>
            <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
              Network
            </h3>
            <MetricsGrid metrics={snapshot.metrics} />

            <div className="mt-8">
              <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                Activity
              </h3>
              <MetricsGrid metrics={snapshot.businessMetrics} />
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="border border-line bg-panel p-4">
                <h4 className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  Partnerships
                </h4>
                {snapshot.partnerships.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {snapshot.partnerships.map((p, i) => (
                      <li key={i} className="truncate text-bone">
                        {p.name}{" "}
                        <span className="text-dim">— {p.category}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[13px] text-dim">
                    No partnerships listed yet. Edit data/partnerships.json to add some.
                  </p>
                )}
              </div>

              <div className="border border-line bg-panel p-4">
                <h4 className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  Verified entities
                </h4>
                {snapshot.verifiedEntities.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {snapshot.verifiedEntities.map((e, i) => (
                      <li key={i} className="truncate text-bone">
                        {e.name} <span className="text-dim">— {e.type}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-[13px] text-dim">
                    No verified entities listed yet. Edit data/verified-entities.json to add some.
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        <div className="mt-4 flex justify-end">
          <RefreshCountdown seconds={secondsUntilRefresh} />
        </div>
      </section>

      <footer className="mt-16 border-t border-line pt-6">
        <p className="font-mono text-[11px] text-dim">{`Chain ID ${CHAIN_ID} · Data served via /api/metrics`}</p>
      </footer>
    </main>
  );
}
