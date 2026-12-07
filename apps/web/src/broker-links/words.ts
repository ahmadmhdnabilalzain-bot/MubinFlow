import type { Lang } from "../i18n/types";
import type { GroupId } from "./model";

/** English and Arabic side by side (same meaning, no placeholders). */
export interface Pair { en: string; ar: string }
export const pick = (p: Pair, lang: Lang): string => p[lang];

export const GROUP_TITLE: Record<GroupId, Pair> = {
  client: { en: "Client", ar: "العميل" },
  policy: { en: "Policy", ar: "الوثيقة" },
  policies: { en: "Policies", ar: "الوثائق" },
  vehicle: { en: "Vehicle", ar: "المركبة" },
  vehicles: { en: "Vehicles", ar: "المركبات" },
  claims: { en: "Claims", ar: "المطالبات" },
  invoices: { en: "Premium invoices", ar: "فواتير الأقساط التأمينية" },
  quotations: { en: "Quotations", ar: "عروض الأسعار" },
  opportunity: { en: "Opportunity", ar: "الفرصة" },
  endorsements: { en: "Endorsements", ar: "الملاحق" },
};

export const RELATED: Pair = { en: "Related records",
  ar: "السجلات المرتبطة" };
export const OPEN_CLIENT: Pair = { en: "Open the client",
  ar: "فتح العميل" };
export const OPEN_CONVERSATION: Pair = { en: "Open the conversation",
  ar: "فتح المحادثة" };
export const START_RENEWAL: Pair = { en: "Start a renewal quotation",
  ar: "بدء عرض سعر للتجديد" };
export const NEW_FOR_CLIENT: Pair = { en: "Start a quotation",
  ar: "بدء عرض سعر" };
export const OPEN_LIST: Pair = { en: "Open the list",
  ar: "فتح القائمة" };
export const FULL_CLAIM: Pair = { en: "Open the full claim page",
  ar: "فتح صفحة المطالبة كاملة" };

export const START_QUOTATION: Pair = { en: "Start quotation",
  ar: "بدء عرض سعر" };
export const ADD_FOLLOW_UP: Pair = { en: "Add a follow-up",
  ar: "إضافة متابعة" };
export const FOLLOW_UP_ADDED: Pair = { en: "Follow-up added for the handler",
  ar: "أُضيفت المتابعة لمسؤول الحساب" };
export const followUpSubject = (name: string, line: "motor" | "medical",
  lang: Lang): string => lang === "ar"
  ? `عرض تأمين ${line === "motor" ? "المركبات" : "طبي"} على ${name}`
  : `Offer ${line} cover to ${name}`;
