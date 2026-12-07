import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { NotOn } from "../tenant/NotOn";
import { enabled, moduleTitle } from "../tenant/modules";
import { ActivityTab } from "./ActivityTab";
import { ConsentTab } from "./ConsentTab";
import { DocumentsTab } from "./DocumentsTab";
import { MODULE_ID, PAGE_ROLES } from "./model";
import { SignInTab } from "./SignInTab";
import s from "./compliance.module.css";
import { TABS } from "./words";

/**
 * The page a deep link shows when the route guard refuses the seat (or
 * the module is off): the module's own "not on" page for a company that
 * has not switched it on, so a bank seat never sees a broker refusal.
 */
export function ComplianceRefused() {
  if (!enabled(MODULE_ID)) {
    return <NotOn title={moduleTitle(MODULE_ID)} />;
  }
  return <Outside />;
}

/**
 * `#/broker/compliance/<tab>`: the broker's audit and consent page.
 * The module must be on for the company (a bank seat gets "not on for
 * your company"); the page shows to the principal broker and the sales
 * team manager only, and any other seat gets the standard refusal.
 */
export function ComplianceView(p: ViewProps) {
  const { state } = useDemo();
  const [page, tab = "activity"] = p.rest;
  if (!enabled(MODULE_ID)) {
    return <NotOn title={moduleTitle(MODULE_ID)} />;
  }
  if (page !== "compliance" || !PAGE_ROLES.includes(state.role)) {
    return <Outside />;
  }
  return (
    <div className={s.page}>
      <nav className={s.tabs} aria-label="Audit and consent">
        {TABS.map((x) => (
          <a key={x.id} href={hrefOf("broker", "compliance", x.id)}
            className={s.tab}
            aria-current={x.id === tab ? "page" : undefined}>{x.label}</a>
        ))}
      </nav>
      {tab === "activity" && <ActivityTab />}
      {tab === "consent" && <ConsentTab />}
      {tab === "documents" && <DocumentsTab />}
      {tab === "signin" && <SignInTab />}
    </div>
  );
}
