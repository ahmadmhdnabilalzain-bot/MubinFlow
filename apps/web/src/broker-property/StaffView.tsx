import { Outside } from "../pay/parts";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../views";
import { PROPERTY_ROLES } from "./areas";
import { Overview } from "./Overview";
import { PolicyPage } from "./PolicyPage";
import { QuotePage } from "./QuotePage";

/**
 * `#/broker-property` and its pages: `q/<quotation id>` and
 * `p/<policy id>`. Staff only (the principal broker, the sales team
 * manager and the producers); a salesperson sees their own book.
 */
export function StaffView(p: ViewProps) {
  const { state } = useDemo();
  if (!PROPERTY_ROLES.includes(state.role)) return <Outside />;
  const [kind, id] = p.rest;
  if (kind === "q" && id !== undefined) return <QuotePage id={id} />;
  if (kind === "p" && id !== undefined) return <PolicyPage id={id} />;
  return <Overview />;
}
