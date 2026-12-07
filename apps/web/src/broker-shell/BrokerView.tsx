import type { ComponentType } from "react";
import { Outside } from "../pay/parts";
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

/** `#/broker/<page>/...`: the page named by the first path part. The
 * pages are collected when the view renders, not at load: a page's own
 * imports may lead back here before its default export is ready. */
export function BrokerView(p: ViewProps) {
  const [part, ...rest] = p.rest;
  const View = part === undefined ? undefined : collectPages(FILES)[part];
  if (View === undefined) return <Outside />;
  return <View rest={rest} />;
}
