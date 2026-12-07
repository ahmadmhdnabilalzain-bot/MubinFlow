import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { ComplianceView } from "./ComplianceView";

/**
 * `#/broker/compliance/<tab>`. The broker shell (src/broker-shell) owns
 * the one `broker` route section and hands this view the path after
 * "broker/compliance"; the page itself still reads its path as
 * `["compliance", tab]`, so it is rebuilt here.
 */
function Compliance(p: ViewProps) {
  return <ComplianceView rest={["compliance", ...p.rest]} />;
}

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  compliance: Compliance,
};
export default pages;
