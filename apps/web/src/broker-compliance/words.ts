import { useLocale } from "../i18n/LocaleProvider";
import { AR } from "./words-ar";
import type {
  Channel, ConsentStatus, DocFlag, StoredPurpose,
} from "./model";

/**
 * Every word this page shows. The English constants and `EN` are here;
 * the Arabic for `EN` is in `words-ar.ts` and reaches the page only
 * through `useWords` (a missing Arabic entry shows the English).
 * No compliance claims, no authority names, no "approved".
 */
export const PAGE_TITLE = "Audit and consent";
export const PAGE_LEDE = "What happened to broker records, each client's " +
  "consent answers, and the documents on file.";
export const DEMO_LINE = "Demo: consent answers, documents and sign-in " +
  "steps are simulated with fictional data. Nothing is sent to anyone.";
export const NOT_ON = "Audit and consent is not on for your company";
export const SIGNIN_LINE = "Demo: the rule is shown here. The sign-in " +
  "screen itself does not change on this page.";
export const ACTIVITY_LEDE = "The newest lines about broker records.";
export const CONSENT_LEDE = "Each client's latest answer for marketing, " +
  "call recording and data sharing. A change of mind is a new line; " +
  "the old one stays.";
export const DOCUMENTS_LEDE = "Copies on file for each client. Every file " +
  "is a sample.";
export const RECORD_BUTTON = "Record answer";

export const TABS = [
  { id: "activity", label: "Activity", title: "activity.title" },
  { id: "consent", label: "Consent", title: "consent.title" },
  { id: "documents", label: "Documents", title: "docs.title" },
  { id: "signin", label: "Sign-in", title: "signin.title" },
] as const satisfies readonly { id: string; label: string;
  title: WordKey }[];

export const PURPOSE_WORD: Record<StoredPurpose, string> = {
  marketing: "marketing",
  call_recording: "call recording",
  data_sharing: "data sharing",
  channel_whatsapp: "WhatsApp messages",
  channel_sms: "SMS messages",
  channel_email: "email messages",
};

export const CHANNEL_WORD: Record<Channel | "in_person" | "web_form",
  string> = {
  call: "phone call", sms: "SMS", email: "email", whatsapp: "WhatsApp",
  in_person: "a visit to the office", web_form: "the web form",
};

export const STATUS_WORD: Record<ConsentStatus, string> = {
  given: "Given", withdrawn: "Withdrawn", none: "No answer on file",
};

export const DOC_WORD: Record<DocFlag, string> = {
  expired: "Expired", expiring: "Expires soon", ok: "Valid", none: "No date",
};

export const KIND_WORD: Record<string, string> = {
  registration_card: "Vehicle registration card",
  emirates_id: "Emirates ID",
  licence: "Driving licence",
  policy_schedule: "Policy schedule",
  certificate: "Certificate",
};

export const ROLE_WORD: Record<string, string> = {
  gm: "Principal broker", manager: "Sales team manager",
  employee: "Producer or account handler", hr: "HR", it: "IT",
};

/** The page's labels, headings and notes, one key each. */
export const EN = {
  "nav": PAGE_TITLE,
  "demo": DEMO_LINE,
  "activity.title": "Activity",
  "activity.lede": ACTIVITY_LEDE,
  "activity.search": "Search the activity",
  "activity.empty": "Nothing has been recorded for broker records yet.",
  "col.when": "When",
  "col.what": "What",
  "col.client": "Client",
  "col.by": "By",
  "kind.consent": "Consent",
  "kind.document": "Document",
  "kind.audit": "Audit",
  "consent.title": "Consent",
  "consent.lede": CONSENT_LEDE,
  "consent.search": "Search clients",
  "consent.empty": "No clients on file.",
  "form.label": "Record a consent answer",
  "form.client": "Client",
  "form.purpose": "Purpose",
  "form.answer": "Answer",
  "form.given": "Given",
  "form.withdrawn": "Withdrawn",
  "form.takenBy": "Taken by",
  "form.button": RECORD_BUTTON,
  "form.done.given": "Recorded: {purpose} given for {client}.",
  "form.done.withdrawn": "Recorded: {purpose} withdrawn for {client}.",
  "docs.title": "Documents",
  "docs.lede": DOCUMENTS_LEDE,
  "docs.counted": "Counted against {today}. A document " +
    "\"expires soon\" when it ends within {days} days.",
  "docs.search": "Search documents",
  "docs.empty": "No documents on file.",
  "docs.onFile": "On file",
  "docs.expired": "Expired",
  "docs.soon": "Expires soon",
  "docs.all": "All",
  "docs.document": "Document",
  "docs.expires": "Expires",
  "docs.status": "Status",
  "docs.left.one": "{date} (1 day)",
  "docs.left": "{date} ({n} days)",
  "signin.title": "Sign-in",
  "signin.lede": "The second step at sign-in for each seat of the broker.",
  "signin.rule": SIGNIN_LINE,
  "signin.seat": "Seat",
  "signin.step": "Second step",
  "signin.on": "On",
  "signin.off": "Off",
  "signin.empty": "No seats.",
} as const;

export type WordKey = keyof typeof EN;
type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR[k] : undefined) ?? EN[k], v);

/** The page's words in the page's language. */
export const useWords = (): Say => sayIn(useLocale().lang);
