import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { lazyArray } from "../kernel/lazy";
import { registry } from "../kernel/registry";
import { changeRoute } from "../ui/templates/listMotion";
import type { Section } from "./state";

/**
 * Hash routing: `#/section/rest/of/path`. A static host serves
 * index.html for every visit and the offline file works on file://,
 * so no rewrite rule is needed. An empty hash shows Home; an unknown
 * section shows a small "This page does not exist" page.
 */
export const SECTIONS: readonly Section[] = lazyArray(() =>
  registry().sections() as Section[]);

/**
 * Broker modules each own one section named `broker-<name>` and are
 * reached at `#/broker/<name>/...` (broker edition). The two functions
 * below are the only places that know the alias.
 */
export interface Route {
  section: Section;
  /** Path parts after the section, e.g. `["emp-001"]`. */
  rest: string[];
  /** True when the hash names no section at all (shows "not found"). */
  unknown?: boolean;
}

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean)
    .map(decodeURIComponent);
  // `#/broker/<name>/...` names the section `broker-<name>` when a
  // module owns one; otherwise it is the broker shell's own page
  // (`#/broker/clients`, see broker-shell/BrokerView.tsx).
  const sub = parts[0] === "broker" && parts[1] !== undefined
    ? SECTIONS.find((x) => x === "broker-" + parts[1]) : undefined;
  if (sub !== undefined) return { section: sub, rest: parts.slice(2) };
  const hit = SECTIONS.find((x) => x === parts[0]);
  if (hit !== undefined) return { section: hit, rest: parts.slice(1) };
  return parts.length === 0 ? { section: "home", rest: [] }
    : { section: "home", rest: [], unknown: true };
}

/** Every mounted useRoute, fed by one hashchange listener. */
const subs = new Set<(r: Route) => void>();

/**
 * One listener for the whole app, so one hash change is one route
 * change: each useRoute re-renders inside the same transition. (One
 * listener per hook started a transition per hook; the second skipped
 * the first after it had already unnamed the list's shared parts.)
 */
function onHash(e: HashChangeEvent): void {
  // Between a list and its record, and between sections, the change is
  // animated (ui/templates/listMotion.ts, ui/routeMotion.ts).
  changeRoute(e.oldURL, () => flushSync(() => {
    const r = parseHash(location.hash);
    subs.forEach((set) => set(r));
  }), e.isTrusted);
}

/**
 * Reads the address again for every mounted useRoute. For when the
 * address was replaced without a hash change (the start screen's
 * "Switch view"), so a page of the last seat is not kept for the next.
 */
export function syncRoute(): void {
  const r = parseHash(location.hash);
  subs.forEach((set) => set(r));
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(location.hash));
  useEffect(() => {
    if (subs.size === 0) addEventListener("hashchange", onHash);
    subs.add(setRoute);
    return () => {
      subs.delete(setRoute);
      if (subs.size === 0) removeEventListener("hashchange", onHash);
    };
  }, []);
  return route;
}

export function hrefOf(s: Section, ...rest: string[]): string {
  const path = s.startsWith("broker-") ? ["broker", s.slice(7)] : [s];
  return `#/${[...path, ...rest].map(encodeURIComponent).join("/")}`;
}

export function navigate(s: Section, ...rest: string[]): void {
  location.hash = hrefOf(s, ...rest);
}
