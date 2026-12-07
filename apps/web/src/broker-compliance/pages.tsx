import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { ComplianceView } from "./ComplianceView";

/**
 * `#/broker/compliance/<tab>`. The broker shell (src/broker-shell) owns
 * the `broker` route section and hands this view the path after
 * "broker/compliance"; the view reads the whole path, so the first part
 * is put back.
 */
function CompliancePage(p: ViewProps) {
  return <ComplianceView rest={["compliance", ...p.rest]} />;
}

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  compliance: CompliancePage,
};
export default pages;
