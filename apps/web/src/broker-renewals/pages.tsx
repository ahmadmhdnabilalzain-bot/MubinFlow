import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { RenewalsView } from "./RenewalsView";

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  renewals: RenewalsView,
};
export default pages;
