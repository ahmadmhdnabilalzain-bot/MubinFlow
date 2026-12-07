import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { StatusTone } from "../ui/templates";
import { msToInstant } from "./clock";
import type { Health } from "./stage";
import type { WordKey } from "./words";

/** "27 Oct 2026, 09:41" from "YYYY-MM-DDTHH:MM". */
export const when = (at: string, lang: Lang): string =>
  `${formatDate(at.slice(0, 10), lang)}, ${at.slice(11, 16)}`;

export const whenMs = (ms: number, lang: Lang): string =>
  when(msToInstant(ms), lang);

export const HEALTH_TONE: Record<Health, StatusTone> = {
  none: "neutral", ok: "ok", red: "stop", called: "warn" };

export const HEALTH_WORD: Record<Health, WordKey> = {
  none: "health.none", ok: "health.ok", red: "health.red",
  called: "health.called" };

/** The page of one claim, and of a tab of it. */
export const claimHref = (id: string, tab?: string): string =>
  `#/broker-claimdesk/claim/${encodeURIComponent(id)}${
    tab === undefined ? "" : `/${tab}`}`;
export const DESK_HOME = "#/broker-claimdesk/board";
export const INBOX_HREF = "#/broker-claimdesk/inbox";
