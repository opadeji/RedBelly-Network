"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MetricsSnapshot } from "@/types";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";

interface UseMetricsResult {
  snapshot: MetricsSnapshot | null;
  isLoading: boolean;
  secondsUntilRefresh: number;
}

export function useMetrics(): UseMetricsResult {
  const [snapshot, setSnapshot] = useState<MetricsSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(
    REFRESH_INTERVAL_MS / 1000,
  );
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/metrics", { cache: "no-store" });
      if (!res.ok) throw new Error("metrics fetch failed");
      const data: MetricsSnapshot = await res.json();
      setSnapshot(data);
    } catch {
      setSnapshot((prev) => (prev ? { ...prev, isStale: true } : prev));
    } finally {
      setIsLoading(false);
      setSecondsUntilRefresh(REFRESH_INTERVAL_MS / 1000);
    }
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(load, REFRESH_INTERVAL_MS);

    countdownRef.current = setInterval(() => {
      setSecondsUntilRefresh((s) => (s > 0 ? s - 1 : 0));
    }, 1000);

    return () => {
      clearInterval(poll);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [load]);

  return { snapshot, isLoading, secondsUntilRefresh };
}
