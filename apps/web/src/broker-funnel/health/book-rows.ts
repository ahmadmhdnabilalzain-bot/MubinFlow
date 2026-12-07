import type { BrokerBook } from "./source";

/** The rows an online sale adds to the book (the book's own types). */
export type BrokerClientRow = BrokerBook["clients"][number];
export type HouseholdRow = BrokerBook["households"][number];
export type PolicyRow = BrokerBook["policies"][number];
