import { NextResponse } from "next/server";
import { getNetworkSnapshot, getBusinessSnapshot } from "@/lib/rpc";
import { deriveMetrics } from "@/lib/metrics";
import { getPartnerships, getVerifiedEntities } from "@/lib/entities";

export const dynamic = "force-dynamic";

// Server-side proxy. The browser only ever talks to /api/metrics — it never
// sees REDBELLY_RPC_URL directly. Network and business metrics are fetched
// independently so a slow/failed business scan never blocks the fast
// network metrics (and vice versa).
export async function GET() {
  const [networkResult, businessResult] = await Promise.allSettled([
    getNetworkSnapshot(),
    getBusinessSnapshot(),
  ]);

  const raw = networkResult.status === "fulfilled" ? networkResult.value : null;
  const biz = businessResult.status === "fulfilled" ? businessResult.value : null;

  if (!raw) {
    // No cached snapshot exists anywhere and the RPC call failed — this is
    // the only case where we truly have nothing to show.
    return NextResponse.json({ error: "upstream_rpc_error" }, { status: 502 });
  }

  const snapshot = deriveMetrics(raw, biz, getPartnerships(), getVerifiedEntities());
  return NextResponse.json(snapshot, { status: 200 });
}
