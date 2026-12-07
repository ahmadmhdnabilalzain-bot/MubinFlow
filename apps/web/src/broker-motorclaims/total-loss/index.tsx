import type { LoadedIn } from "../reimburse/case";
import { TotalLossClaim } from "./TotalLossClaim";

/**
 * The total loss scenario of the broker motor claim page (found by glob
 * in ../Scenario.tsx, which passes the claim it loaded).
 */
export default function TotalLoss(p: { loaded: LoadedIn }) {
  return <TotalLossClaim loaded={p.loaded} />;
}

export { TotalLossClaim } from "./TotalLossClaim";
