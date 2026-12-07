import { audit, defineModule, slice } from "../kernel/define";
import { reduceBook } from "./assign";
import { bookAudit } from "./audit";
import { BOOK_INITIAL, type BookAction, type BookSlice } from "./state";

declare module "../demo/state" {
  interface DemoState extends BookSlice {}
  interface ActionMap { brokerBook: BookAction }
}

const TYPES = { "book-assign": true, "book-share-out": true } as const;

/**
 * Whose book is it (broker edition, OB1). Owns the assignments: which
 * producer and account handler have each client, who owns each sales
 * opportunity, and the log of every change. The rule itself (rule.ts)
 * is pure and imported by every page that lists or counts for a
 * salesperson. On for the broker sector only; it adds no page of its
 * own: the assign buttons sit on the pages that show the records.
 */
export default defineModule({
  id: "broker-book",
  title: "Accounts and books",
  sectors: ["broker"],
  slices: () => [
    slice<BookAction>({ id: "broker-book", initial: BOOK_INITIAL,
      types: TYPES, reduce: reduceBook }),
  ],
  audit: () => [audit<BookAction>(TYPES, (a, c) => bookAudit(a, c))],
});
