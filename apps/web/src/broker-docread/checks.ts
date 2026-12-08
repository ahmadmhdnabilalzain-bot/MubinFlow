import { ageOn, daysBetween, plusDays, toIso, words } from "./dates";
import { KIND_TITLE, type DocKind } from "./kinds";
import type { CheckCtx, Fields, Note } from "./types";

/**
 * The checks. Each one is a pure rule over what was read, and each
 * answers in a plain sentence. NONE of them blocks anything: a note
 * sits beside the reading and on the record, and the person goes on.
 * "check" reads "Worth checking" and raises a task for the handler.
 */
const SOON_DAYS = 30;
const NEW_LICENCE_DAYS = 365;
const YOUNG_DRIVER = 25;

const note = (rule: Note["rule"], severity: Note["severity"],
  who: Note["who"], text: string): Note => ({ rule, severity, who, text });

/** "Driving licence" to "driving licence"; "Emirates ID" stays. */
const lower = (k: DocKind): string => {
  const s = KIND_TITLE[k];
  return s.startsWith("Emirates") ? s : s[0]!.toLowerCase() + s.slice(1);
};

/** Which date fields of a paper end it, with the sentence's subject. */
const ENDS: Partial<Record<DocKind, ReadonlyArray<readonly [string,
  string]>>> = {
  emirates_id: [["expires", ""]],
  licence: [["expires", ""]],
  registration_card: [["expires", "registration"]],
  trade_licence: [["expires", ""]],
  civil_defence: [["expires", ""]],
  passport_visa: [["expires", "passport"], ["visaExpires", "visa"]],
  tenancy_contract: [["expires", ""]],
};

function expiry(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  const out: Note[] = [];
  for (const [key, part] of ENDS[kind] ?? []) {
    const iso = toIso(f[key] ?? "");
    if (iso === null) continue;
    const days = daysBetween(ctx.today, iso);
    const what = part === "" ? `This ${lower(kind)}`
      : part === "registration" ? "This registration card"
        : `The ${part} on this ${lower(kind)}`;
    if (days < 0) {
      out.push(note("expired", "check", "client",
        `${what} expired on ${words(iso)}. Ask for a current one.`));
    } else if (days <= SOON_DAYS) {
      out.push(note("expiring", "note", "client", days === 0
        ? `${what} expires today.`
        : `${what} expires in ${days} ${days === 1 ? "day" : "days"}.`));
    }
  }
  return out;
}

const tokens = (s: string): string[] => s.toLowerCase()
  .replace(/[^a-z؀-ۿ\s]/g, " ").split(/\s+/).filter(Boolean);

/** Same person: equal words in any order, or one name inside the other
 * with at least two words shared ("Layla Rahman" in "Layla Demo Rahman"). */
export function sameName(a: string, b: string): boolean {
  const x = tokens(a), y = tokens(b);
  if (x.length === 0 || y.length === 0) return true;
  const inY = x.filter((t) => y.includes(t)).length;
  const inX = y.filter((t) => x.includes(t)).length;
  if (inY === x.length && inX === y.length) return true;
  const shared = Math.min(inY, inX);
  return shared >= 2 && (inY === x.length || inX === y.length);
}

const NAME_KEY: Partial<Record<DocKind, string>> = {
  emirates_id: "holder", licence: "holder", passport_visa: "holder",
  salary_certificate: "holder", registration_card: "owner",
  title_deed: "owner", tenancy_contract: "tenant",
};

function names(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  const mine = f[NAME_KEY[kind] ?? ""] ?? "";
  if (mine === "") return [];
  const out: Note[] = [];
  if (ctx.formName !== undefined && ctx.formName.trim() !== "" &&
    !sameName(mine, ctx.formName)) {
    out.push(note("name", "check", "handler", `The name on this ` +
      `${lower(kind)} (${mine}) differs from the name on the form ` +
      `(${ctx.formName}).`));
  }
  for (const [k, theirs] of Object.entries(ctx.others ?? {}) as
    [DocKind, Fields][]) {
    const key = NAME_KEY[k];
    const other = key === undefined ? "" : theirs[key] ?? "";
    if (k === kind || other === "") continue;
    if (!sameName(mine, other)) {
      out.push(note("name", "check", "handler", `The name on this ` +
        `${lower(kind)} (${mine}) differs from the name on the ` +
        `${lower(k)} (${other}).`));
    }
  }
  return out;
}

const norm = (s: string): string => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

function chassis(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  if (kind !== "registration_card" && kind !== "test_certificate") return [];
  const mine = f["chassis"] ?? "";
  if (mine === "") return [];
  const out: Note[] = [];
  const compare = (label: string, theirs: string | undefined): void => {
    if (theirs === undefined || theirs.trim() === "") return;
    if (norm(theirs) !== norm(mine)) out.push(note("chassis", "check",
      "handler", `The chassis number on this ${lower(kind)} (${mine}) ` +
      `differs from the ${label} (${theirs}).`));
  };
  compare("form", ctx.formChassis);
  const other: DocKind = kind === "registration_card"
    ? "test_certificate" : "registration_card";
  compare(lower(other), ctx.others?.[other]?.["chassis"]);
  return out;
}

function registration(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  if (kind !== "registration_card" || ctx.policyStart === undefined) {
    return [];
  }
  const iso = toIso(f["expires"] ?? "");
  if (iso === null || iso >= ctx.policyStart) return [];
  return [note("reg-before-start", "check", "client", `The registration ` +
    `expires on ${words(iso)}, before the policy would start on ` +
    `${words(ctx.policyStart)}. It needs renewing first.`)];
}

function driver(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  const out: Note[] = [];
  if (kind === "licence") {
    const issued = toIso(f["issued"] ?? "");
    if (issued !== null && issued <= ctx.today) {
      const days = daysBetween(issued, ctx.today);
      if (days < NEW_LICENCE_DAYS) {
        const months = Math.floor(days / 30.4);
        out.push(note("new-driver", "note", "handler", months < 1
          ? "This licence was issued less than a month ago (new driver): " +
            "insurers may add a loading."
          : `This licence was issued ${months} ` +
            `${months === 1 ? "month" : "months"} ago (new driver): ` +
            "insurers may add a loading."));
      }
    }
  }
  const dob = toIso(f["dob"] ?? ctx.formDob ?? "");
  const drives = kind === "licence" ||
    (kind === "emirates_id" && ctx.purpose === "motor");
  if (drives && dob !== null) {
    const age = ageOn(dob, ctx.today);
    if (age >= 0 && age < YOUNG_DRIVER) out.push(note("under-25", "note",
      "handler", `The driver is ${age}: insurers may add a loading for ` +
      "drivers under 25."));
  }
  return out;
}

function tradeYear(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  if (kind !== "trade_licence") return [];
  const iso = toIso(f["expires"] ?? "");
  if (iso === null) return [];
  const days = daysBetween(ctx.today, iso);
  const end = ctx.policyEnd ?? plusDays(ctx.today, 365);
  // Expired, or ending within a month, is said by the expiry rule.
  if (days <= SOON_DAYS || iso > end) return [];
  return [note("trade-in-year", "note", "client", `The trade licence ` +
    `expires on ${words(iso)}, within the policy year. A renewed copy ` +
    "will be needed then.")];
}

const sqm = (s: string): number | null => {
  const m = /(\d[\d,]*(?:\.\d+)?)/.exec(s);
  return m === null ? null : Number((m[1] ?? "").replace(/,/g, ""));
};

/** A home paper against what the buyer typed: the emirate and the
 * size of the home. Notes only; the buyer goes on. */
function home(kind: DocKind, f: Fields, ctx: CheckCtx): Note[] {
  if (kind !== "title_deed" && kind !== "tenancy_contract") return [];
  const out: Note[] = [];
  const e = (f["emirate"] ?? "").trim();
  const mine = (ctx.formEmirate ?? "").trim();
  if (e !== "" && mine !== "" && norm(e) !== norm(mine)) {
    out.push(note("home-emirate", "check", "handler", `This ` +
      `${lower(kind)} is for a property in ${e}, but the home on the ` +
      `form is in ${mine}.`));
  }
  const area = sqm(f["area"] ?? "");
  if (area !== null && ctx.formArea !== undefined && ctx.formArea > 0 &&
    Math.abs(area - ctx.formArea) * 10 > ctx.formArea) {
    out.push(note("home-size", "note", "client", `This ${lower(kind)} ` +
      `gives ${area} square metres. The form says ${ctx.formArea}. ` +
      "Please check the size."));
  }
  return out;
}

/** Every check for one reading of one paper. Pure. */
export function checkFields(kind: DocKind, f: Fields,
  ctx: CheckCtx): Note[] {
  return [...expiry(kind, f, ctx), ...names(kind, f, ctx),
    ...chassis(kind, f, ctx), ...registration(kind, f, ctx),
    ...driver(kind, f, ctx), ...tradeYear(kind, f, ctx),
    ...home(kind, f, ctx)];
}

export interface CensusRow { name: string; dob: string }
export interface ScheduleRow { location: string; sums: readonly string[] }
export interface ListRow { plate: string; chassis: string }

const key = (r: CensusRow): string =>
  `${tokens(r.name).sort().join(" ")}|${r.dob.trim()}`;

/** Census checks, each problem named: a member with no date of birth,
 * a date that is not on the calendar (30 February), a member twice. */
export function checkCensus(rows: readonly CensusRow[]): Note[] {
  const out: Note[] = [];
  const who = (r: CensusRow, at: number): string => r.name.trim() === ""
    ? `Row ${at + 2}` : r.name.trim();
  rows.forEach((r, i) => {
    const raw = r.dob.trim();
    if (raw === "") {
      out.push(note("census-dob", "check", "client",
        `${who(r, i)} has no date of birth. The insurer needs one for ` +
        "every member."));
    } else if (toIso(raw) === null) {
      out.push(note("census-dob", "check", "client",
        `${who(r, i)} has a date of birth that is not a real date ` +
        `(${raw}). Please correct it.`));
    }
  });
  const seen = new Map<string, number>();
  for (const r of rows) {
    if (tokens(r.name).length > 0) seen.set(key(r), (seen.get(key(r)) ?? 0)
      + 1);
  }
  const said = new Set<string>();
  for (const r of rows) {
    if ((seen.get(key(r)) ?? 0) > 1 && !said.has(key(r))) {
      said.add(key(r));
      out.push(note("census-duplicate", "check", "client",
        `${r.name} appears more than once on the sheet.`));
    }
  }
  return out;
}

/** Vehicle list checks: a plate twice, a car with no chassis number. */
export function checkVehicleList(rows: readonly ListRow[],
  hasChassisColumn = true): Note[] {
  const out: Note[] = [];
  const count = new Map<string, number>();
  for (const r of rows) count.set(norm(r.plate),
    (count.get(norm(r.plate)) ?? 0) + 1);
  for (const [p, n] of count) {
    if (p !== "" && n > 1) {
      out.push(note("list-duplicate", "check", "client",
        `Plate ${rows.find((r) => norm(r.plate) === p)!.plate} is listed ` +
        `${n} times.`));
    }
  }
  // A list with no chassis column at all asks for nothing it never had.
  const none = hasChassisColumn
    ? rows.filter((r) => r.chassis.trim() === "").length : 0;
  if (none > 0) out.push(note("list-chassis", "note", "client", none === 1
    ? "One vehicle has no chassis number. The insurer will ask for it."
    : `${none} vehicles have no chassis number. The insurer will ask ` +
      "for them."));
  return out;
}

const SUM_OK = /[1-9]/;

/** Location and asset schedule checks: a location with no sum insured
 * on any line, and a location listed twice. */
export function checkAssetSchedule(rows: readonly ScheduleRow[]): Note[] {
  const out: Note[] = [];
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const name = r.location.trim() === "" ? `Row ${i + 2}`
      : r.location.trim();
    if (!r.sums.some((x) => SUM_OK.test(x))) {
      out.push(note("schedule-sum", "check", "client",
        `${name} has no sum insured. The insurer needs one for every ` +
        "location."));
    }
    const k = tokens(r.location).join(" ");
    if (k !== "" && seen.has(k)) out.push(note("list-duplicate", "check",
      "client", `${name} appears more than once on the schedule.`));
    seen.add(k);
  });
  return out;
}
