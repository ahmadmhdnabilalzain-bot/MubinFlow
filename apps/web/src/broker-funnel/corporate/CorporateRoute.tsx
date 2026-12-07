import type { ViewProps } from "../../kernel/ui";
import { isBrokerCompany } from "../../broker-client/viewer";
import { FleetRequest } from "./FleetRequest";
import { GroupMedicalRequest } from "./GroupMedicalRequest";
import { say } from "./words";
import s from "./corporate.module.css";

/**
 * The corporate half of the public quote journey: `#/get-quote/fleet`
 * and `#/get-quote/group-medical`. Staff-free: no sign-in, no bar. The
 * shell and the personal-link route belong to the funnel's own module
 * (PF1); until it is merged this page stands in, and it hands the
 * `link` it was opened with to the two components (null for the open
 * link of a line).
 */
export function CorporateRoute(p: ViewProps) {
  const line = p.rest[0];
  if (!isBrokerCompany() || p.rest.length !== 1) return <NotFound />;
  if (line === "fleet") return <FleetRequest link={null} />;
  if (line === "group-medical") return <GroupMedicalRequest link={null} />;
  return <NotFound />;
}

function NotFound() {
  return (
    <main className={s["main"]}>
      <h1 className={s["title"]}>{say("notFound")}</h1>
    </main>);
}
