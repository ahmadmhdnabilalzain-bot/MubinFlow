import { NATIONAL_PENSION_NOT_COMPUTED } from "@payroll/engine";
import { registerContent } from "../content-registry";

/**
 * The broker's wording for the intelligence seeds (DB6). Each table is
 * an OVERLAY on a shipped table in intel-people-seed.ts,
 * intel-pay-travel.ts or intel-governance-law.ts: only the rows and
 * fields that read as a bank are listed, keyed by the shipped row id.
 * The accessors in those files apply the overlay with `content()`, so
 * the bank, insurer and construction seeds are not touched.
 *
 * Every name is fictional. No authority is named: a regulator is "the
 * regulator", and nothing here says what a rule requires.
 */

/** Decision log: wording only; ids, dates and results stay. */
registerContent("broker", "intel.decisionText", {
  "dc-001": { title: "Hire two motor producers for the Al Barsha office",
    expected: "Client wait at the office under 8 minutes at peak.",
    measure: "Median peak client wait, office report" },
  "dc-002": { title: "Backfill a senior medical account handler role" },
  "dc-003": { title: "Promote a claims officer to senior claims officer",
    expected: "Takes over two insurer accounts within 6 months.",
    measure: "Insurer accounts held, manager's note",
    learned: "Took over three insurer accounts by month 5." },
  "dc-004": { measure: "Policy issuing error rate, operations report" },
  "dc-005": { title: "Training budget raised for the online renewals " +
      "programme",
    expected: "Online renewals above 60 percent of motor policies by " +
      "year end.",
    measure: "Online renewal share, monthly" },
  "dc-006": { measure: "Overtime hours; policy issuing errors" },
  "dc-007": { title: "Open a risk and conduct analyst position",
    measure: "Open review count, risk and conduct report" },
});

/** Alumni: the last job as the broker names it (see the label table). */
registerContent("broker", "intel.alumniJob", {
  "al-001": "Medical account handler", "al-002": "Claims officer",
  "al-004": "Senior medical account handler", "al-005": "Motor producer",
});

/** Handover notes of earlier leavers. */
registerContent("broker", "intel.wikiText", {
  "wk-001": { title: "Month-end premium and commission checks",
    text: "Run the premium receipts report after 18:00 on the last " +
      "working day. Match the policy count against each insurer's " +
      "statement before posting. Two insurers always send their " +
      "statements late; ring them the next morning. Files are in the " +
      "shared drive under Operations, then Insurer statements." },
  "wk-002": { title: "Group medical renewals: annual cycle",
    role: "Former medical account handler",
    text: "Renewals start 90 days before the policy end. Ask the insurer " +
      "panel for renewal terms first, then book the client meeting. " +
      "Three clients need the renewal pack in Arabic. The renewal " +
      "checklist is in the document system under Medical accounts.",
    voiceNote: "handover-medical-renewals.webm (2.1 MB)" },
  "wk-003": { title: "Office renewal desk calendar",
    role: "Former office operations lead",
    text: "Motor renewal batches go to the insurers on Tuesday and " +
      "Thursday before noon. Eid weeks need an extra batch three days " +
      "earlier. A batch cannot be recalled after the insurer confirms " +
      "it." },
});

/** Systems IT closes when someone leaves. */
registerContent("broker", "intel.accessSystems", ["Broking system",
  "Email and calendar", "Remote access token", "Building access card",
  "Document system"]);

/** Survey and pulse group names that name a bank department. */
registerContent("broker", "intel.groupNames", {
  "Retail and branches": "Motor sales and offices",
  "Corporate and credit": "Medical accounts and claims",
});

/**
 * Who HR has flagged as regulated. None: the exit steps that use the
 * flag belong to a bank's rulebook and are off for a broker.
 */
registerContent("broker", "intel.regulated", {});

/** Business trips: the one purpose that names a credit committee. */
registerContent("broker", "intel.tripPurpose", {
  "tr-1": "Insurer meeting visit",
});

/**
 * Law watch: the sources a broker keeps an eye on. The first source is
 * the bank rulebook in the shipped list; the broker's own entry names
 * no authority and holds no address (a person enters it), so nothing
 * here claims which rules apply.
 */
registerContent("broker", "intel.lawSourceOverlay", {
  drop: ["src-cbuae"],
  add: [{ id: "src-regulator-broker", body: "The regulator",
    title: "Published rules for insurance brokers (enter the address)",
    url: "", partial: true, note: "To be entered by a person",
    readOn: "2026-11-29" }],
});

/**
 * The nationals' pension line. The shipped one names Abu Dhabi; the
 * broker's offices are in Dubai, so it uses the engine's sentence that
 * names no emirate. It still says the rate is confirmed with the fund
 * and is not in the figure.
 */
registerContent("broker", "pension.notComputed",
  NATIONAL_PENSION_NOT_COMPUTED);

/** The payroll bank-file table: the routing table's real bank names
 * become fictional "Demo" banks for the broker (keyed by the shipped
 * name; routing codes are unchanged). */
registerContent("broker", "intel.bankNames", {
  "Dubai Islamic Bank": "Palm Demo Islamic Bank",
  "Emirates Islamic": "Marina Demo Islamic Bank",
  "Emirates NBD": "Harbour Demo Bank",
  "Mashreq": "Dune Demo Bank",
  "Abu Dhabi Commercial Bank": "Oasis Demo Commercial Bank",
  "RAK Bank": "Ridge Demo Bank",
});
