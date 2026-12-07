import type { ComponentType } from "react";
import type { ViewProps } from "../kernel/ui";
import { Unfinished } from "./Unfinished";

/** What this module adds under `#/broker/`: its first path part. */
const pages: Record<string, ComponentType<ViewProps>> = {
  "online-quotes": Unfinished,
};
export default pages;
