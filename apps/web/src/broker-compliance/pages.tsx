import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { ComplianceView } from "./ComplianceView";

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  compliance: ComplianceView,
};
export default pages;
