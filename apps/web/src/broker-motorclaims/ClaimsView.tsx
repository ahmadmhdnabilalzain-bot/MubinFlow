import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { ClaimList } from "./ClaimList";
import { ClaimPage } from "./ClaimPage";
import { IntakePage } from "./intake/ClaimIntake";

/**
 * `#/broker-motorclaims/claims`, `.../claims/<id>` and
 * `.../intake[/<policy id>]`. The principal broker, the sales team
 * manager and the producer only; every other seat sees the shared
 * "not for your seat" page.
 */
export function ClaimsView(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  const allowed = ["gm", "manager", "employee"].includes(state.role);
  useEffect(() => {
    if (page === undefined && allowed) navigate("broker-motorclaims",
      "claims");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "claims": return id === undefined ? <ClaimList />
      : <ClaimPage id={id} />;
    case "intake": return <IntakePage policyId={id} />;
    default: return <Outside />;
  }
}
