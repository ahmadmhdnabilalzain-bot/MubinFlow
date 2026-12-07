import { ReimburseClaim } from "./ReimburseClaim";
import type { LoadedIn } from "./case";

/**
 * The cash reimbursement scenario of the broker motor claim page (found
 * by glob in ../Scenario.tsx, which passes the claim it loaded).
 */
export default function Reimburse(p: { loaded: LoadedIn }) {
  return <ReimburseClaim loaded={p.loaded} />;
}

export { ReimburseClaim } from "./ReimburseClaim";
