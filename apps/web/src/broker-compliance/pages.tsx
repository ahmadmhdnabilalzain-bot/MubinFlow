import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { ComplianceView } from "./ComplianceView";

const PAGES: Record<string, ComponentType<ViewProps>> = {
  compliance: ComplianceView,
};

/** `#/broker/compliance/<tab>`: found by broker-shell's glob. */
export default PAGES;
