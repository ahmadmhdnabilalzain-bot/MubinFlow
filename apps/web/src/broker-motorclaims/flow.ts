import {
  allowedMoves, clientMessage, missingPhotos, moveTo, MILESTONE_LABELS,
  routeClaim, type AccidentFacts, type ClaimRequest, type Milestone,
  type MotorPolicyTerms, type PhotoAngle,
} from "../motorclaims";
import type { Garage } from "./source";
import { dayWords } from "../broker-links/text";
import type {
  Account, Channel, McCase, McStep, ReportField, ReportRead,
} from "./state";

/**
 * The pure steps on a claim's working record. Each takes the record and
 * returns the next record with the step's name and one plain audit
 * line. A step that cannot be taken throws: the screens only offer what
 * is allowed, and a test proves the rest is refused.
 */
export interface Stepped {
  step: McStep;
  next: McCase;
  what: string;
}

export const FIELD_WORD: Record<ReportField, string> = {
  date: "accident date", reportNumber: "report number",
  plate: "plate", fault: "fault slip colour",
};

const pad = (n: number): string => String(n).padStart(2, "0");

/** Time of day for a step number: nine o'clock plus seven minutes a step. */
export function timeAt(tick: number): string {
  const m = 9 * 60 + tick * 7;
  return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
}

/** The stamp of the claim's next step: the step scale above, never
 * past the demo clock the record was made on. Later steps keep the
 * clock's minute; `tick` keeps their order. */
export function stampOf(c: McCase): string {
  const t = timeAt(c.tick);
  return t < c.clock ? t : c.clock;
}

const tick = (c: McCase): McCase => ({ ...c, tick: c.tick + 1 });

function say(c: McCase, channel: Channel, to: string, text: string)
  : McCase {
  const n = c.outbox.length + 1;
  return { ...c, outbox: [...c.outbox, { id: `${c.id}-m${n}`, channel,
    to, text, at: stampOf(c) }] };
}

/** `clock` is the demo clock as "HH:MM" (source.ts reads it from the
 * data set); the default is the broker demo's 10:00 for the tests. */
export function newCase(id: string, claimNo: string, policyId: string,
  clock = "10:00"): McCase {
  return { id, claimNo, policyId, request: "unknown", report: null,
    confirmed: {}, photos: {}, route: null, routeReason: "",
    handlerNotes: [], submittedOn: null, garageId: null, truckAt: null,
    slot: null, milestone: null, outbox: [], closed: null, tick: 0,
    clock };
}

export const started = (c: McCase): Stepped => ({ step: "started",
  next: c, what: `started motor claim ${c.claimNo}` });

export function setRequest(c: McCase, r: ClaimRequest): Stepped {
  return { step: "request", next: tick({ ...c, request: r }),
    what: `recorded what the client asks for on claim ${c.claimNo}` };
}

/** The simulated reader finds the four facts on the sample report. */
export function readReport(c: McCase, found: ReportRead): Stepped {
  return { step: "report-read", next: tick({ ...c, report: found,
    confirmed: {} }), what: `read the sample police report on claim ${
    c.claimNo}` };
}

export function confirmField(c: McCase, f: ReportField): Stepped {
  if (c.report === null) throw new Error("No report has been read yet");
  return { step: "field-confirmed", next: tick({ ...c,
    confirmed: { ...c.confirmed, [f]: true } }),
  what: `confirmed the ${FIELD_WORD[f]} on claim ${c.claimNo}` };
}

export function allConfirmed(c: McCase): boolean {
  const fields: readonly ReportField[] = ["date", "reportNumber", "plate",
    "fault"];
  return c.report !== null && fields.every((f) => c.confirmed[f] === true);
}

export function addPhoto(c: McCase, a: PhotoAngle): Stepped {
  return { step: "photo-added", next: tick({ ...c,
    photos: { ...c.photos, [a]: stampOf(c) } }),
  what: `added the ${a} photo to claim ${c.claimNo}` };
}

export function removePhoto(c: McCase, a: PhotoAngle): Stepped {
  const photos = { ...c.photos };
  delete photos[a];
  return { step: "photo-removed", next: tick({ ...c, photos }),
    what: `removed the ${a} photo from claim ${c.claimNo}` };
}

/** What the routing rules read: confirmed values only. */
export function factsOf(c: McCase, financed = false): AccidentFacts {
  const ok = (f: ReportField): boolean => c.confirmed[f] === true;
  const r = c.report;
  return { date: r !== null && ok("date") ? r.date : null,
    reportNumber: r !== null && ok("reportNumber") ? r.reportNumber : null,
    plate: r !== null && ok("plate") ? r.plate : null,
    fault: r !== null && ok("fault") ? r.fault : null,
    photos: Object.fromEntries(Object.keys(c.photos).map((k) =>
      [k, true])), financed };
}

/** What stops the claim being submitted, in plain words. */
export function submitBlockers(c: McCase): string[] {
  const out: string[] = [];
  if (c.report === null) out.push("Read the police report");
  else if (!allConfirmed(c)) out.push("Confirm every field of the report");
  const gone = missingPhotos(factsOf(c));
  if (gone.length > 0) out.push(`${gone.length} photo${gone.length === 1
    ? "" : "s"} still missing`);
  if (c.request === "unknown") out.push("Say what the client asks for");
  return out;
}

export function submit(c: McCase, terms: MotorPolicyTerms, on: string,
  client: string): Stepped {
  const b = submitBlockers(c);
  if (b.length > 0) throw new Error(`Cannot submit: ${b.join("; ")}`);
  const r = routeClaim(terms, factsOf(c), c.request);
  let next: McCase = tick({ ...c, route: r.route, routeReason: r.reason,
    handlerNotes: r.handlerNotes, submittedOn: on });
  next = say(next, "whatsapp", client, `We have your claim ${c.claimNo}. ${
    r.route === "garage" ? "Next we find a garage for your car."
      : "Your handler will contact you about the next step."}`);
  return { step: "submitted", next, what: `submitted claim ${c.claimNo}` };
}

export function chooseGarage(c: McCase, g: Garage, insurer: string,
  client: string): Stepped {
  let next: McCase = tick({ ...c, garageId: g.id });
  next = say(next, "garage", g.name, `Demo: a repair is coming for claim ${
    c.claimNo}.`);
  next = say(next, "insurer", insurer, `Demo: claim ${c.claimNo} goes to ${
    g.name}.`);
  next = say(next, "whatsapp", client, `Your garage is ${g.name}.`);
  return { step: "garage-chosen", next,
    what: `chose a garage for claim ${c.claimNo}` };
}

export function requestTruck(c: McCase, g: Garage, insurer: string)
  : Stepped {
  let next: McCase = tick({ ...c, truckAt: stampOf(c) });
  next = say(next, "garage", g.name, `Demo: please send a recovery truck, ${
    c.claimNo}.`);
  next = say(next, "insurer", insurer, `Demo: a recovery truck was asked `
    + `for on claim ${c.claimNo}.`);
  return { step: "truck-requested", next,
    what: `asked for a recovery truck on claim ${c.claimNo}` };
}

export function chooseSlot(c: McCase, g: Garage, on: string,
  time: string, insurer: string): Stepped {
  let next: McCase = tick({ ...c, slot: { on, time } });
  const when = `${dayWords(on)} ${time}`;
  next = say(next, "garage", g.name,
    `Demo: slot ${when} for ${c.claimNo}.`);
  next = say(next, "insurer", insurer,
    `Demo: garage slot ${when} for ${c.claimNo}.`);
  return { step: "slot-chosen", next,
    what: `picked a garage slot on claim ${c.claimNo}` };
}

export function nextMilestone(c: McCase): Milestone | null {
  return allowedMoves(c.milestone)[0] ?? null;
}

/** Move the tracker one step; the client gets the step's message. */
export function advance(c: McCase, to: Milestone, client: string)
  : Stepped {
  if (c.route !== "garage" || c.garageId === null) {
    throw new Error("Choose a garage before the repair starts");
  }
  const mv = moveTo(c.milestone, to);
  const next = say(tick({ ...c, milestone: mv.state }), "whatsapp",
    client, clientMessage(to));
  return { step: "milestone", next, what: `moved claim ${c.claimNo} to "${
    MILESTONE_LABELS[to]}"` };
}

/** The garage claim has reached its last repair step. */
export const repairFinished = (c: McCase): boolean =>
  c.milestone === "ready-for-collection";

/** The last step of the garage route: ready for collection to closed.
 * `on` is the demo's date; the stamp keeps the clock's time. */
export function closeClaim(c: McCase, on: string, client: string)
  : Stepped {
  if (c.route !== "garage" || !repairFinished(c)) {
    throw new Error("Only a finished garage repair can be closed");
  }
  if (c.closed !== null) throw new Error("The claim is already closed");
  const at = stampOf(c);
  const next = say(tick({ ...c, closed: { on, at } }), "whatsapp", client,
    `Your claim ${c.claimNo} is closed.`);
  return { step: "closed", next, what: `closed claim ${c.claimNo}` };
}

/** What is wrong with the client's account of the accident. */
export function accountErrors(a: Account, today: string): string[] {
  const out: string[] = [];
  if (a.what.trim().length < 10) out.push("Say what happened");
  if (a.on === "") out.push("Give the date");
  else if (a.on > today) out.push("The date cannot be in the future");
  if (a.place.trim() === "") out.push("Say where it happened");
  return out;
}

/** The client saves what happened, with the date and place. */
export function setAccount(c: McCase, a: Account, today: string)
  : Stepped {
  const bad = accountErrors(a, today);
  if (bad.length > 0) throw new Error(`Cannot save: ${bad.join("; ")}`);
  return { step: "account-saved", next: tick({ ...c, account: {
    what: a.what.trim(), on: a.on, place: a.place.trim() } }),
  what: `saved what happened on claim ${c.claimNo}` };
}

/** What stops the client submitting: the handler confirms the report
 * fields afterwards, so only what the client does is asked here. */
export function clientBlockers(c: McCase): string[] {
  const out: string[] = [];
  if (c.account === undefined) out.push("Say what happened");
  if (c.report === null) out.push("Read the sample police report");
  const gone = missingPhotos(factsOf(c));
  if (gone.length > 0) out.push(`${gone.length} photo${gone.length === 1
    ? "" : "s"} still missing`);
  if (c.request === "unknown") out.push("Say what you need");
  return out;
}

/**
 * The client submits the claim from the app. It is a motor claim in
 * state `submitted` (BROKER-STATES.md): it waits for the handler, who
 * confirms the report and routes it. Nothing is routed here and the
 * client is told only that the handler checks it today.
 */
export function clientSubmit(c: McCase, on: string, client: string)
  : Stepped {
  const b = clientBlockers(c);
  if (b.length > 0) throw new Error(`Cannot submit: ${b.join("; ")}`);
  const next = say(tick({ ...c, submittedOn: on, fromClient: true }),
    "whatsapp", client, `We have your claim ${c.claimNo}. Your handler `
    + "checks it today.");
  return { step: "submitted", next,
    what: `submitted claim ${c.claimNo} from the client app` };
}
