import {
  EMIRATES, placesFor, SETTLEMENT_WORD, SPECIALTY_LIST,
} from "../broker-portal/network";
import type { NetworkPlace } from "../broker-portal/network";
import { SPECIALTY_LABEL } from "./parse";
import type { BrokerBook, Emirate, NetworkTier, Specialty } from "./source";
import { say, type Button, type Line, type Pending, type Place,
  type Reply } from "./types";
import { N, W } from "./words";

/**
 * The network answer, one function for a customer and a company
 * contact: the same places the My network / Group medical page lists
 * (`placesFor`), by emirate, specialty and kind of place, in the page's
 * own care words. Chips offer only care that exists in the chosen
 * emirate; "Try another emirate" is always offered; the places listed
 * are remembered (pending) so "which of those do maternity?" narrows
 * the same list.
 */
export interface NetworkAsk { emirate?: Emirate | undefined;
  specialty?: Specialty | undefined; place?: Place | undefined;
  /** Show the list now (a company, or a follow-up answered "any"). */
  any?: boolean }

export interface Ground {
  tier: NetworkTier;
  /** The emirate used when the question names none. */
  emirate: Emirate;
  /** What the answer was built from, one plain sentence. */
  used: string;
  /** Ask which care first (a customer) or list at once (a company). */
  askCare: boolean;
  /** The page that lists the same places, and its filter hand-off. */
  href: string;
}

const cap = (t: string): string => `${t[0]!.toUpperCase()}${t.slice(1)}`;
const netName = (t: NetworkTier): string => `${cap(t)} network`;

const noun = (p: Place | undefined, n: number): string => {
  const one = p === undefined ? "place" : p;
  if (n === 1) return one;
  return p === "pharmacy" ? "pharmacies" : `${one}s`;
};

const isPlace = (x: NetworkPlace, p: Place | undefined): boolean =>
  p === undefined || x.kind === p;

/** Care that exists in an emirate, in the page filter's order. */
function careIn(b: BrokerBook, g: Ground, e: Emirate, p: Place | undefined)
  : Specialty[] {
  const here = placesFor(b, g.tier, { emirate: e })
    .filter((x) => isPlace(x, p));
  return SPECIALTY_LIST.filter((s) => here.some((x) =>
    x.specialties.includes(s)));
}

const askOf = (what: string, p: Place | undefined, e: Emirate): string =>
  `${what} ${noun(p, 2)} in ${e}`;

function carePart(s: Specialty | undefined): string {
  return s === undefined ? "" : ` for ${SPECIALTY_LABEL[s].toLowerCase()}`;
}

const emirateButton: Button = { label: W.anotherEmirate,
  ask: W.anotherEmirate };

export function emirateChoice(g: Ground, p: Pending | undefined): Reply {
  const keep: Pending = { intent: "network", emirate: p?.emirate,
    specialty: p?.specialty, place: p?.place };
  return { intent: "network.ask-emirate", lines: [say(W.emirateAsk)],
    used: g.used, pending: keep,
    buttons: EMIRATES.filter((e) => e !== p?.emirate).map((e): Button => ({
      label: e, ask: `${p?.specialty === undefined ? "" : SPECIALTY_LABEL[
        p.specialty] + " "}${noun(p?.place, 2)} in ${e}` })) };
}

export function networkAnswer(b: BrokerBook, g: Ground, a: NetworkAsk)
  : Reply {
  const emirate = a.emirate ?? g.emirate;
  const tier = netName(g.tier);
  if (g.askCare && a.specialty === undefined && a.place !== "pharmacy" &&
    a.any !== true) {
    const pending: Pending = { intent: "network", emirate,
      place: a.place };
    const chips = careIn(b, g, emirate, a.place).map((s): Button => ({
      label: SPECIALTY_LABEL[s],
      ask: askOf(SPECIALTY_LABEL[s], a.place, emirate) }));
    return { intent: "network.ask-care", lines: [say(W.careKind)],
      used: g.used, pending, buttons: [...chips,
        { label: W.anyCare, ask: `Show all ${noun(a.place, 2)} in ${
          emirate}` }, emirateButton] };
  }
  const found = placesFor(b, g.tier, { emirate, specialty: a.specialty })
    .filter((x) => isPlace(x, a.place));
  const head = found.length === 0 ? N.none(noun(a.place, 2), emirate,
    carePart(a.specialty), tier) : N.found(found.length, noun(a.place,
    found.length), emirate, carePart(a.specialty), tier);
  const rows: Line[] = found.slice(0, 6).map((x) => say(`${x.name}, ${
    x.emirate}. ${cap(x.kind)}${x.specialties.length > 0 ? ", " +
    x.specialties.map((s) => SPECIALTY_LABEL[s]).join(", ") : ""}. ${
    SETTLEMENT_WORD[x.settlement]}.`));
  const more = found.length > 6 ? [say(N.more(found.length - 6))] : [];
  // A kind of place named ("hospitals"): the rest of the emirate's
  // network follows in one line, so nothing the page lists is missing.
  const rest = a.place === undefined || a.specialty !== undefined ? []
    : placesFor(b, g.tier, { emirate }).filter((x) => x.kind !== a.place);
  const also = rest.length === 0 ? [] : [say(N.also(emirate, rest.map(
    (x) => `${x.name} (${x.kind})`).join(", ")))];
  const narrow = a.specialty !== undefined ? [] : careIn(b, g, emirate,
    a.place).map((s): Button => ({ label: SPECIALTY_LABEL[s],
    ask: askOf(SPECIALTY_LABEL[s], a.place, emirate) }));
  const pending: Pending = { intent: "network", emirate,
    specialty: a.specialty, place: a.place };
  return { intent: "network", used: g.used, pending,
    lines: [say(head), ...rows, ...more, ...also, say(W.terms)],
    buttons: [{ label: W.showAll, href: g.href,
      fill: { kind: "network", emirate, specialty: a.specialty } },
    ...narrow, emirateButton] };
}
