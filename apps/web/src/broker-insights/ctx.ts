import { formatMonth } from "../i18n/format";
import type { Insights } from "./model";
import type { BrokerBook } from "./source";
import type { Say, WordKey } from "./words";

/** What every panel reads: the book, its figures and the page language. */
export interface Ctx {
  say: Say;
  book: BrokerBook;
  ins: Insights;
  lineName(id: string): string;
  insurerName(id: string): string;
  clientName(id: string): string;
  monthName(month: string): string;
  stageName(id: string): string;
  sourceName(id: string): string;
  budgetName(id: string): string;
}

const word = (say: Say, prefix: string) => (id: string): string =>
  say(`${prefix}.${id}` as WordKey);

export function makeCtx(say: Say, lang: "en" | "ar", book: BrokerBook,
  ins: Insights): Ctx {
  return { say, book, ins,
    lineName: word(say, "bi.line"),
    insurerName: (id) => book.insurers.find((i) => i.id === id)?.name ?? id,
    clientName: (id) => book.clients.find((c) => c.id === id)?.name ?? id,
    monthName: (m) => formatMonth(m, lang),
    stageName: word(say, "bi.stage"),
    sourceName: word(say, "bi.source"),
    budgetName: word(say, "bi.budget") };
}
