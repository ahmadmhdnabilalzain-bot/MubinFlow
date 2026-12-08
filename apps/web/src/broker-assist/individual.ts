import { addOnsOf } from "../broker-portal/cover";
import { garagesFor, tierOf } from "../broker-portal/network";
import { openClaims, isLive } from "../broker-portal/scope";
import type { PortalPolicy } from "../broker-portal/scope";
import { NETWORK_HREF } from "../broker-portal/pages/quickWords";
import { portalHref } from "../broker-portal/routes";
import { day } from "./dates";
import { none } from "./me-cover";
import { emirateChoice, networkAnswer, type Ground, type NetworkAsk }
  from "./network";
import type { Emirate } from "./source";
import { say, type Ctx, type Line, type Pending, type Reply }
  from "./types";
import { W } from "./words";

/**
 * A customer's other answers (cover, excess, members, renewal and what
 * is owing are in me-cover.ts), built from their own household's
 * records (S1's client projection: no commission, no other client).
 * Each answer says what it used and offers next steps; cover wording is
 * the data's, "subject to the policy terms and the insurer".
 */
const TIER = (t: string): string => `${t[0]!.toUpperCase()}${t.slice(1)}`;

const medicalOf = (c: Ctx): PortalPolicy | undefined =>
  c.scope?.policies.find((p) => p.line === "medical" && isLive(p));
const motorOf = (c: Ctx): PortalPolicy | undefined =>
  c.scope?.policies.find((p) => p.line === "motor" && isLive(p));

/** The customer's network ground: their tier, their emirate. */
function ground(c: Ctx): Ground | undefined {
  const pol = medicalOf(c);
  const tier = pol === undefined ? undefined : tierOf(c.book, pol);
  if (c.scope === null || pol === undefined || tier === undefined) {
    return undefined;
  }
  return { tier, emirate: c.scope.emirate, askCare: true,
    used: `From your policy ${pol.policyNo}, ${TIER(tier)} network`,
    href: portalHref("cover", pol.id) };
}

/** The customer's network: asks which care first (the owner's flow). */
export function network(c: Ctx, a: NetworkAsk): Reply {
  const g = ground(c);
  return g === undefined ? none("network", "medical")
    : networkAnswer(c.book, g, a);
}

/** "Try another emirate": which one? (the list so far is kept). */
export function emirates(c: Ctx, p: Pending | undefined): Reply {
  const g = ground(c);
  return g === undefined ? none("network", "medical")
    : emirateChoice(g, p);
}

export function addons(c: Ctx, q: string): Reply {
  const pol = motorOf(c);
  if (pol === undefined) return none("addons", "motor");
  const t = c.book.motorTerms.find((x) => x.policyId === pol.id);
  const ons = addOnsOf(c.book, pol);
  const lines: Line[] = [];
  const w = q.toLowerCase();
  if (w.includes("windscreen") || w.includes("glass")) {
    lines.push(say("Windscreen glass is not listed as a separate item " +
      "in this demo's data. Your handler can check your schedule."));
  }
  if (t !== undefined) {
    lines.push(say(`Repair type: ${t.repairType === "agency"
      ? "agency repair" : "the insurer's network garages"}.`));
    lines.push(say(`Replacement car: ${t.replacementCar ? "included"
      : "not included"}. Roadside help: ${t.roadsideHelp ? "included"
      : "not included"}.`));
  }
  for (const o of ons) lines.push(say(`${o.label}: ${
    o.state === "included" ? "included" : o.state === "optional"
      ? "optional" : "not offered"}.`));
  lines.push(say(W.terms));
  return { intent: "addons", lines, used: `From your policy ${
    pol.policyNo}`, buttons: [{ label: "Open my cover",
    href: portalHref("cover", pol.id) }] };
}

export function garages(c: Ctx, emirate: Emirate | undefined): Reply {
  const pol = motorOf(c);
  if (c.scope === null || pol === undefined) return none("garages", "motor");
  const t = c.book.motorTerms.find((x) => x.policyId === pol.id);
  const em = emirate ?? c.scope.emirate;
  const list = garagesFor(t?.repairType === "agency", em);
  const lines: Line[] = [say(list.length === 0
    ? `No garages are listed in ${em}.`
    : `${list.length} ${list.length === 1 ? "garage" : "garages"} in ${
      em}, nearest first:`),
  ...list.map((g) => say(`${g.name}, ${g.km} km. ${g.hours}.`)),
  say(W.terms)];
  return { intent: "garages", lines, used: `From your policy ${
    pol.policyNo}`, buttons: [{ label: "Show all on the cover page",
    href: portalHref("cover", pol.id) }] };
}

export const claimStart = (c: Ctx): Reply => ({ intent: "claim-start",
  lines: [say("You can start a claim in the app. Have the date and a " +
    "few photos ready; your handler follows it with the insurer."),
  say(W.terms)],
  used: motorOf(c) === undefined ? "Your policies"
    : `From your policy ${motorOf(c)!.policyNo}`,
  buttons: [{ label: "Start a claim", href: portalHref("claims") }] });

export function claimStatus(c: Ctx): Reply {
  const open = c.scope === null ? [] : openClaims(c.scope);
  const all = c.scope?.claims ?? [];
  if (all.length === 0) {
    return { intent: "claim-status", used: "Your claims",
      lines: [say("You have no claims on your account.")],
      buttons: [{ label: "Start a claim", href: portalHref("claims") }] };
  }
  const list = open.length > 0 ? open : all.slice(0, 1);
  return { intent: "claim-status", used: "Your claims",
    lines: list.map((k) => say(`${k.claimNo}: ${k.status.replace(/-/g,
      " ")}. ${k.summary}.`)),
    buttons: [{ label: "Open my claims", href: portalHref("claims") }] };
}

export const newborn = (): Reply => ({ intent: "newborn", used:
  "Your family medical policy", lines: [say("To add your newborn, send a " +
    "request to your handler with the birth details. Adding a member " +
    "can change your premium; your handler confirms with the insurer."),
  say(W.terms)], buttons: [{ label: "Message my handler",
  href: portalHref("messages") }, { label: "Open my cover",
  href: portalHref("cover") }] });

export function documents(c: Ctx): Reply {
  const docs = c.scope?.documents ?? [];
  const today = c.today;
  const lines: Line[] = [];
  const soon = docs.filter((d) => d.expiresOn !== undefined &&
    d.expiresOn <= addMonths(today, 3));
  for (const d of soon) lines.push(say(`${d.title}: ${
    d.expiresOn! < today ? "expired on" : "expires on"} ${day(
    d.expiresOn!)}.`));
  for (const p of c.scope?.policies.filter(isLive) ?? []) {
    for (const v of p.vehicles) {
      if (v.registrationExpiry <= addMonths(today, 3)) {
        lines.push(say(`Registration of ${v.plate} ${
          v.registrationExpiry < today ? "expired on" : "expires on"} ${
          day(v.registrationExpiry)}.`));
      }
    }
  }
  if (lines.length === 0) lines.push(say("Nothing is missing or " +
    "expiring in the next three months."));
  return { intent: "documents", lines, used: "Your documents",
    buttons: [{ label: "Open documents",
      href: portalHref("documents") }] };
}

const addMonths = (iso: string, n: number): string => {
  const y = Number(iso.slice(0, 4)) + Math.floor((Number(iso.slice(5, 7))
    - 1 + n) / 12);
  const m = ((Number(iso.slice(5, 7)) - 1 + n) % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}-${iso.slice(8, 10)}`;
};
