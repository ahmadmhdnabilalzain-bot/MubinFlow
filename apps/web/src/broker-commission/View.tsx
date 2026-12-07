import { useEffect } from "react";
import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import { withTap44 } from "../ui/Tap44";
import type { ViewProps } from "../views";
import { mayUse } from "./access";
import { Expected, ExpectedPage } from "./Expected";
import { Overview } from "./Overview";
import { Splits, PayeePage } from "./Splits";
import { Statements } from "./Statements";
import { StatementPage } from "./StatementPage";
import { Vat } from "./Vat";

/**
 * `#/broker-commissions/...`: overview, statements (and one statement),
 * expected commission (and one line), producer commission (and one
 * payee), brokerage income and VAT. The principal broker and the back
 * office only; every other seat is refused.
 */
function BrokerCommissionViewPage(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  const allowed = mayUse(state);
  useEffect(() => {
    if (page === undefined && allowed) {
      navigate("broker-commissions", "overview");
    }
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "overview": return <Overview />;
    case "statements": return id === undefined ? <Statements />
      : <StatementPage id={id} />;
    case "expected": return id === undefined ? <Expected />
      : <ExpectedPage id={id} />;
    case "splits": return id === undefined ? <Splits />
      : <PayeePage payee={id} />;
    case "vat": return <Vat />;
    default: return <Outside />;
  }
}

/** The view, with 44 px targets on a phone (broker only). */
export const BrokerCommissionView = withTap44(BrokerCommissionViewPage);
