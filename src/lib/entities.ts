import partnerships from "../../data/partnerships.json";
import verifiedEntities from "../../data/verified-entities.json";
import { Partnership, VerifiedEntity } from "@/types";

/**
 * Partnerships and verified entities aren't on-chain data — there is no RPC
 * call that returns "who has partnered with Redbelly." They're maintained by
 * hand in data/partnerships.json and data/verified-entities.json (see
 * README for the schema). Edit those files directly to update the
 * dashboard; no code changes needed.
 */
export function getPartnerships(): Partnership[] {
  return partnerships as Partnership[];
}

export function getVerifiedEntities(): VerifiedEntity[] {
  return verifiedEntities as VerifiedEntity[];
}
