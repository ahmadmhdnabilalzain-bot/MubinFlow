import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import { withTap44 } from "../ui/Tap44";
import type { ViewProps } from "../views";
import { mayUse } from "./access";
import { InsurerPage } from "./InsurerPage";
import { Overview } from "./Overview";
import { Prepare } from "./Prepare";
import { RemittancePage } from "./RemittancePage";
import { StatementOfAccount } from "./StatementOfAccount";

/**
 * `#/broker-insurers/...`: overview, one insurer, prepare a remittance,
 * one remittance, and the statement of account. The principal broker
 * and the back office only; every other seat is refused.
 */
function BrokerInsurersViewPage(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  const allowed = mayUse(state);
  useEffect(() => {
    if (page === undefined && allowed) {
      navigate("broker-insurers", "overview");
    }
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "overview": return <Overview />;
    case "insurer": return id === undefined ? <Outside />
      : <InsurerPage id={id} />;
    case "prepare": return <Prepare insurerId={id} />;
    case "remittance": return id === undefined ? <Outside />
      : <RemittancePage id={id} />;
    case "statement": return id === undefined ? <Outside />
      : <StatementOfAccount id={id} />;
    default: return <Outside />;
  }
}

/** The view, with 44 px targets on a phone (broker only). */
export const BrokerInsurersView = withTap44(BrokerInsurersViewPage);
