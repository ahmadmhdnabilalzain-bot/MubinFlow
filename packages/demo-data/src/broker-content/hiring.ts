import { registerContent } from "../content-registry";

// Literal keys: this file must not import hiring-words (a cycle through
// workforce.ts). hiring-words.ts exports the same names.

/**
 * Broker hiring wording (DB3): requisitions, interviews, offers, job
 * duties, must-haves, nice-to-haves, CV samples and the development
 * plan seed. The bank's text stays where it is; these tables are read
 * through hiringWord() and hiringTable() only while the broker is the
 * active workforce.
 *
 * Every table is complete for its key: content() returns the whole
 * broker table, so a missing family or CV would show no text at all.
 * No Arabic script; English only. Names and records are fictional.
 */

/** Requisition, seat, interview and app-side words, by id. */
const WORDS: Readonly<Record<string, string>> = {
  "seat.req-002": "Replaces the senior medical account handler who " +
    "left; budgeted four steps above the foot of the band for an " +
    "experienced hire.",
  "seat.pos-new-1": "First of two new seats for the 2027 growth plan.",
  "seat.pos-new-2": "Second of two new seats for the 2027 growth plan.",
  "seat.pos-new-3": "Waiting for the principal broker to confirm the " +
    "2027 budget.",
  "title.gm": "Principal broker",
  "access.why.gm": "Principal broker",
  "request.hreq-002.e2": "The medical accounts need cover from " +
    "December. Can we use the agency we used last year?",
  "request.hreq-005.e2": "Year-end volumes are up and the team covers " +
    "two offices. One more person from January would stop the overtime.",
  "req.002.note": "Replaces the resigning medical account handler; the " +
    "client portfolio was handed over before the last day.",
  "req.003.note": "Two new seats for the 2027 growth plan.",
  "cand.cand-001.i2": "Quoted a motor policy without errors",
  "cand.cand-004.i1": "Strong medical account book",
  "cand.cand-004.i2": "Panel agreed with the principal broker",
  "cand.cand-008.i1": "Knows the claims forms",
  "cand.cand-009.i1": "Strong on premium figures",
  "cand.cand-011.i1": "Not enough claims experience",
  "joiner.induction": "Office induction with the sales team manager",
  "sample.sample-rm": "medical account handler",
  "sample.sample-arabic": "motor producer",
  "save.office": "Only HR and the principal broker save a candidate.",
  "w.read": "Only HR and the principal broker change the weights.",
  "slot.office": "Only HR and the principal broker book interviews here.",
};

/** Duties on a job description, by family (the bank's families). */
const DUTIES: Readonly<Record<string, readonly string[]>> = {
  branch: ["Quote and place motor and medical cover with the insurers " +
    "on the panel.",
  "Keep each client file, renewal date and document up to date.",
  "Explain cover, excess and limits in plain words."],
  corporate: ["Look after a book of company clients with group medical " +
    "cover.",
  "Prepare renewal and quotation requests with the insurer panel.",
  "Meet client HR teams and keep the census up to date."],
  credit: ["Check each claim against the policy wording and the limits.",
    "Write the claim assessment with a clear recommendation.",
    "Follow up insurers, hospitals and garages on open claims."],
  it: ["Run and patch the broking system and the servers.",
    "Look after user access and backups.",
    "Fix incidents and write down what was done."],
  operations: ["Process premium payments and policy changes on time.",
    "Check every change against the signed client instruction.",
    "Keep policy records and the daily reconciliations in order."],
  compliance: ["Check client and company documents before cover starts.",
    "Write clear case notes and escalate where needed.",
    "Keep checklists and the consent record current."],
  finance: ["Post entries and close the month on time.",
    "Reconcile insurer statements and explain differences.",
    "Prepare reports for the finance manager."],
  office: ["Run the principal broker's diary and meetings.",
    "Prepare papers and minutes for management meetings.",
    "Be the first point of contact for visitors and calls."],
  hr: ["Keep employee records and documents current.",
    "Support hiring, joining and leaving.",
    "Answer staff questions in plain words."],
};

/** Must-haves, by family. */
const MUST: Readonly<Record<string, readonly string[]>> = {
  branch: ["Two years in motor or medical sales", "English and Arabic"],
  corporate: ["Five years in medical insurance or health accounts",
    "A book of clients"],
  credit: ["Three years of claims handling",
    "Strong with spreadsheets"],
  it: ["Three years running Linux and Windows servers",
    "Network basics"],
  operations: ["Two years in insurance or broking operations",
    "Accurate with detail"],
  compliance: ["Three years in client checks or AML",
    "Clear writing in English"],
  finance: ["A degree in accounting", "Two years closing the month"],
  hr: ["Two years in HR", "Knows UAE mainland employment practice"],
  office: ["Three years supporting a senior manager",
    "English and Arabic"],
};

/** Nice-to-haves, by family. */
const NICE: Readonly<Record<string, readonly string[]>> = {
  branch: ["Has sold motor or medical cover"],
  corporate: ["Knows group medical plan design"],
  credit: ["Has worked with motor or medical claims"],
  it: ["Has run a broking system"],
  operations: ["Knows the payroll file process"],
  compliance: ["Has a recognised AML qualification"],
  finance: ["Has worked with payroll journals"],
  hr: ["Has run a payroll"],
  office: ["Has worked at an insurer or a broker"],
};

/** Skills each role is read against (the CV ranking screen). */
const SKILLS = {
  byJob: {
    "relationship-manager": ["medical cover", "group medical",
      "client book", "renewals", "negotiation", "insurer panel",
      "English", "CRM"],
    "credit-analyst": ["claims handling", "policy wordings",
      "medical claims", "Excel", "risk", "reserves", "English"],
    "systems-engineer": ["Linux", "networking", "Windows Server",
      "scripting", "backup", "security", "cloud", "ITIL"],
    teller: ["motor cover", "quoting", "customer service",
      "vehicle documents", "CRM", "teamwork"],
  } as Readonly<Record<string, readonly string[]>>,
  fallback: ["Excel", "English", "customer service", "reporting",
    "teamwork"] as readonly string[],
};

/** The CV text of each seeded candidate (no CV for cand-011, 014, 015). */
const CVS: Readonly<Record<string, string>> = {
  "cand-004": [
    "Daniel Okafor",
    "daniel.okafor@mail.example | +971 50 555 1424",
    "Medical account handler with 9 years in group medical accounts.",
    "Built a book of 40 company clients; renewals, census management",
    "and plan design for mid-size employers. Strong negotiation with",
    "insurers.",
    "Education: MBA, Lagos Business School (fictional record).",
  ].join("\n"),
  "cand-005": [
    "Layla Barakat",
    "layla.barakat@mail.example | +971 50 555 1525",
    "7 years in medical accounts, 3 yrs as team lead.",
    "Quotations, renewals, client book growth, CRM reporting. Arabic",
    "and English. Bachelor of Commerce.",
  ].join("\n"),
  "cand-006": [
    "Peter Lindqvist",
    "peter.lindqvist@mail.example",
    "Account handler, 6 years. Group medical renewals and insurer",
    "panel quotations. Master of Finance.",
  ].join("\n"),
  "cand-007": [
    "Reem Al Blooshi",
    "reem.alblooshi@mail.example | +971 50 555 1727",
    "Medical accounts officer, 5 years. Quotations, client book, CRM,",
    "negotiation. Arabic and English. BSc Accounting.",
  ].join("\n"),
  "cand-008": [
    "Faisal Chaudhry",
    "faisal.chaudhry@mail.example",
    "Claims officer, 8 years. Claim assessment, policy wordings,",
    "medical claims, reserve setting, Excel. Bachelor of Business",
    "Administration.",
  ].join("\n"),
  "cand-010": [
    "Anika Rao",
    "anika.rao@mail.example | +971 50 555 2030",
    "4 years in claims and policy servicing. Policy wordings, Excel,",
    "claim figures. Master of Science in Finance.",
  ].join("\n"),
  "cand-012": [
    "Ibrahim Yusuf",
    "ibrahim.yusuf@mail.example",
    "Systems engineer, 6 years. Linux, Windows Server, networking,",
    "backup and scripting. ITIL Foundation. Diploma in IT.",
  ].join("\n"),
  "cand-013": [
    "Tess Alvarez",
    "tess.alvarez@mail.example",
    "IT support and systems, 3 yrs. Windows Server, backup, security.",
    "Bachelor of Science in Computer Science.",
  ].join("\n"),
  "cand-016": [
    "Omar Haddad",
    "omar.haddad@mail.example | +971 50 555 5676",
    "Medical accounts, 9 years. Client book, group renewals, claims",
    "liaison, English and Arabic. Bachelor of Economics.",
  ].join("\n"),
  "cand-017": [
    "Priya Nair",
    "priya.nair@mail.example",
    "Claims officer, 5 years. Claim assessment, Excel, policy wordings.",
    "MBA in Finance.",
  ].join("\n"),
};

/** The sample CVs on the CV reader. Ids are internal; labels are words. */
const SAMPLES = [
  { id: "sample-rm", label: "Sample: medical account handler", text: [
    "Name: Karim Nassar",
    "Email: karim.nassar@mail.example",
    "Phone: +971 50 555 0101",
    "Medical account handler, 11 years in group medical cover.",
    "Earlier: 2 years in motor sales. Renewals, quotations, insurer",
    "negotiation, CRM. Master of Business Administration.",
  ].join("\n") },
  { id: "sample-arabic", label: "Sample: motor producer", text: [
    "Name: Khalid Al Mansouri",
    "Email: khaled.almansouri@mail.example",
    "Phone: +971 55 555 0202",
    "Motor producer, 6 years in motor sales.",
    "Quoting, vehicle documents, customer service, CRM.",
    "English and Arabic. Diploma in Business Studies.",
  ].join("\n") },
  { id: "sample-it", label: "Sample: systems engineer", text: [
    "Grace Mbeki",
    "grace.mbeki@mail.example, 050-555-0303",
    "Systems engineer (4 yrs): Linux, networking, cloud, security.",
    "Diploma in Network Engineering.",
  ].join("\n") },
];

/** The development plan seed texts: "<event id>.<field>". */
const DEVPLAN: Readonly<Record<string, string>> = {
  "dseed-3.title": "Take on the claims review",
  "dseed-3.measure": "Reviewed with no open errors for six weeks running",
  "dseed-9.note": "Claims review paused while the new office system is " +
    "installed. Restart in November.",
  "dseed-19.title": "Grow the small business medical book",
  "dseed-19.measure": "Named accounts with a signed renewal review",
  "dseed-21.title": "Claims assessment for account handlers",
};

registerContent("broker", "hiring.words", WORDS);
registerContent("broker", "hiring.duties", DUTIES);
registerContent("broker", "hiring.must", MUST);
registerContent("broker", "hiring.nice", NICE);
registerContent("broker", "hiring.skills", SKILLS);
registerContent("broker", "hiring.cvs", CVS);
registerContent("broker", "hiring.samples", SAMPLES);
registerContent("broker", "hiring.devplan", DEVPLAN);
