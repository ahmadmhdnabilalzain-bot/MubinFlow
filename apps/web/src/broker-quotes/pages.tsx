import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { QuotesView } from "./QuotesView";

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  quotes: QuotesView,
};
export default pages;
