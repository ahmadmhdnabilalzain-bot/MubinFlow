import { addOnsOf, benefitRows } from "../broker-portal/cover";
import { EMIRATES, garagesFor, placesFor, SETTLEMENT_WORD, tierOf }
  from "../broker-portal/network";
import { openClaims, openInvoices, isLive, renewalsDue }
  from "../broker-portal/scope";
import type { PortalPolicy } from "../broker-portal/scope";
import { NETWORK_HREF } from "../broker-portal/pages/quickWords";
import { portalHref } from "../broker-portal/routes";
import { CARE_CHOICES, SPECIALTY_LABEL } from "./parse";
import type { Emirate, Specialty } from "./source";
import { say, money, type Button, type Ctx, type Line, type Pending,
  type Place, type Reply } from "./types";
import { W } from "./words";

/**
 * A customer's answers, built from their own household's records (S1's
 * client projection: no commission, no other client). Each answer says
 * what it used and offers next steps; cover wording is the data's, with
 * "subject to the policy terms and the insurer".
 */
const TIER = (t: string): string => `${t[0]!.toUpperCase()}${t.slice(1)}`;
const done = (r: Reply): Reply => r;

const medicalOf = (c: Ctx): PortalPolicy | undefined =>
  c.scope?.policies.find((p) => p.line === "medical" && isLive(p));
const motorOf = (c: Ctx): PortalPolicy | undefined =>
  c.scope?.policies.find((p) => p.line === "motor" && isLive(p));

const none = (intent: string, what: string): Reply => ({ intent,
  lines: [say(`I cannot see a current ${what} policy on your account.`)],
  used: "Your policies", buttons: [{ label: "Open my cover",
    href: portalHref("cover") }] });

export interface NetworkAsk { emirate?: Emirate | undefined;
  specialty?: Specialty | undefined; place?: Place | undefined;
  /** The follow-up was answered "any": do not ask again. */
  any?: boolean }

const noun = (p: Place | undefined, n: number): string => {
  const one = p === undefined ? "place" : p === "pharmacy" ? "pharmacy"
    : p;
  return n === 1 ? one : p === "pharmacy" ? "pharmacies" : `${one}s`;
};

const where = (e: Emirate, s: Specialty | undefined, p: Place | undefined,
  n = 2): string => `${s === undefined ? "" : SPECIALTY_LABEL[s]
  .toLowerCase()} ${noun(p, n)} in ${e}`.trim();

export function network(c: Ctx, a: NetworkAsk): Reply {
  const pol = medicalOf(c);
  if (c.scope === null || pol === undefined) {
    return none("network", "medical");
  }
  const tier = tierOf(c.book, pol);
  if (tier === undefined) return none("network", "medical");
  const emirate = a.emirate ?? c.scope.emirate;
  const used = `From your policy ${pol.policyNo}, ${TIER(tier)} network`;
  if (a.specialty === undefined && a.place !== "pharmacy" &&
    a.any !== true) {
    const pending: Pending = { intent: "network", emirate,
      place: a.place };
    return { intent: "network.ask-care",
      lines: [say(W.careKind)], used, pending,
      buttons: CARE_CHOICES.map(([sp, label]): Button => ({ label,
        ask: `${label} ${a.place === undefined ? "places"
          : a.place + "s"} in ${emirate}` })) };
  }
  const found = placesFor(c.book, tier, { emirate,
    specialty: a.specialty }).filter((x) =>
    a.place === undefined || x.kind === a.place);
  const head = found.length === 0
    ? `I found no ${where(emirate, a.specialty, a.place)} in your ` +
      `${TIER(tier)} network.`
    : `${found.length} ${where(emirate, a.specialty, a.place,
      found.length)} in your ` +
      `${TIER(tier)} network:`;
  const lines: Line[] = [say(head), ...found.slice(0, 6).map((x) =>
    say(`${x.name}, ${x.emirate}. ${x.kind[0]!.toUpperCase()}${
      x.kind.slice(1)}${x.specialties.length > 0 ? ", " + x.specialties
      .map((s) => SPECIALTY_LABEL[s]).join(", ") : ""}. ${
      SETTLEMENT_WORD[x.settlement]}.`)), say(W.terms)];
  const others = EMIRATES.filter((e) => e !== emirate && placesFor(c.book,
    tier, { emirate: e, specialty: a.specialty }).some((x) =>
    a.place === undefined || x.kind === a.place));
  return { intent: "network", lines, used, buttons: [
    { label: W.showAll, href: NETWORK_HREF,
      fill: { kind: "network", emirate, specialty: a.specialty } },
    ...others.map((e): Button => ({ label: `Try ${e}`,
      ask: where(e, a.specialty, a.place) }))] };
}

export function carePolicy(c: Ctx): Reply {
  const pol = motorOf(c);
  if (pol === undefined) return none("car-cover", "motor");
  const rows = benefitRows(c.book, pol);
  const lines: Line[] = [say(`${pol.planName}, ${pol.insurerName}.`)];
  for (const r of rows) {
    lines.push(r.money !== undefined ? money(r.label, r.money)
      : say(`${r.label}: ${r.text ?? ""}`));
  }
  lines.push(say(W.terms));
  return done({ intent: "car-cover", lines,
    used: `From your policy ${pol.policyNo}`, buttons: [
      { label: "Open my cover", href: portalHref("cover", pol.id) },
      { label: "Start a claim", href: portalHref("claims") }] });
}

export function excess(c: Ctx): Reply {
  const pol = motorOf(c);
  if (pol === undefined) return none("excess", "motor");
  const t = c.book.motorTerms.find((x) => x.policyId === pol.id);
  if (t === undefined) return carePolicy(c);
  return { intent: "excess", used: `From your policy ${pol.policyNo}`,
    lines: [money("Excess on a claim", t.excessFils),
      say(t.excessAppliesWhen === "always" ? "It applies on every claim."
        : "It applies when you are at fault."), say(W.terms)],
    buttons: [{ label: "Open my cover", href: portalHref("cover",
      pol.id) }] };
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
  if (c.scope === null || pol === undefined) return none("garages",
    "motor");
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
    href: portalHref("cover") }] };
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

export function renewal(c: Ctx): Reply {
  const live = c.scope?.policies.filter(isLive) ?? [];
  const soon = c.scope === null ? [] : renewalsDue(c.scope);
  if (live.length === 0) return none("renewal", "current");
  const lines = (soon.length > 0 ? soon : live).map((p) =>
    say(`${p.policyNo} (${p.planName}) ends on ${p.end}, in ${
      p.daysToEnd} days.`));
  return { intent: "renewal", lines, used: "Your policies",
    buttons: [{ label: "Open my cover", href: portalHref("cover") },
      { label: "Message my handler", href: portalHref("messages") }] };
}

export function owe(c: Ctx): Reply {
  const open = c.scope === null ? [] : openInvoices(c.scope);
  if (open.length === 0) {
    return { intent: "owe", used: "Your invoices",
      lines: [say("You have nothing to pay right now.")],
      buttons: [{ label: "Open payments", href: portalHref("payments") }] };
  }
  const lines: Line[] = open.flatMap((i): Line[] => [
    money(`${i.invoiceNo}, due ${i.dueOn}${i.pastDue ? " (late)" : ""}`,
      i.dueFils)]);
  return { intent: "owe", lines, used: "Your invoices",
    buttons: [{ label: "Pay now", href: portalHref("payments") }] };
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
    d.expiresOn! < today ? "expired on" : "expires on"} ${d.expiresOn}.`));
  for (const p of c.scope?.policies.filter(isLive) ?? []) {
    for (const v of p.vehicles) {
      if (v.registrationExpiry <= addMonths(today, 3)) {
        lines.push(say(`Registration of ${v.plate} ${
          v.registrationExpiry < today ? "expired on" : "expires on"} ${
          v.registrationExpiry}.`));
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
