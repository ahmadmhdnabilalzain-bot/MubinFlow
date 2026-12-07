import { useEffect, type ComponentType } from "react";
import { Outside } from "../pay/parts";
import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";

/**
 * Every `broker-<name>/pages.tsx` default-exports the pages it adds:
 * its first path part after `#/broker/` and the view for it. They are
 * found by one glob, so a module that goes with its folder takes its
 * pages with it. Two modules claiming one first part is a load error
 * that names both folders.
 */
type Pages = Record<string, ComponentType<ViewProps>>;
const FILES = import.meta.glob<{ default: Pages }>(
  "../broker-*/pages.tsx", { eager: true });

export function collectPages(files: Record<string, { default: Pages }>)
  : Pages {
  const out: Pages = {};
  const from = new Map<string, string>();
  for (const [file, m] of Object.entries(files)) {
    for (const [part, view] of Object.entries(m.default)) {
      const other = from.get(part);
      if (other !== undefined) {
        throw new Error(`broker page "${part}" is added by both ${other} ` +
          `and ${file}`);
      }
      from.set(part, file);
      out[part] = view;
    }
  }
  return out;
}

/** Collected on first use, not at load: a page's own imports may lead
 * back here, and its default export is not ready until it has loaded. */
let pages: Pages | undefined;
const pagesNow = (): Pages => (pages ??= collectPages(FILES));

/** `#/broker` alone names no page: it lands on the clients list. */
function ToClients() {
  useEffect(() => { location.replace(hrefOf("broker", "clients")); }, []);
  return null;
}

/** `#/broker/<page>/...`: the page named by the first path part. */
export function BrokerView(p: ViewProps) {
  const [part, ...rest] = p.rest;
  if (part === undefined) return <ToClients />;
  const View = pagesNow()[part];
  if (View === undefined) return <Outside />;
  return <View rest={rest} />;
}
