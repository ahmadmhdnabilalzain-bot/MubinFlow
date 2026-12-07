import type { StatusTone } from "../ui/templates";
import type { ConsentStatus, DocFlag } from "./model";

/** Status tones: a word always sits beside the dot (see StatusPill). */
export const CONSENT_TONE: Record<ConsentStatus, StatusTone> = {
  given: "ok", withdrawn: "warn", none: "neutral",
};

export const DOC_TONE: Record<DocFlag, StatusTone> = {
  expired: "stop", expiring: "warn", ok: "ok", none: "neutral",
};

export const ROW_TONE: Record<"consent" | "document" | "audit",
  StatusTone> = {
  consent: "ok", document: "neutral", audit: "neutral",
};
