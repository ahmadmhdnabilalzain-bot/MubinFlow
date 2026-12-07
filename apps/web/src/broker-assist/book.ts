import { brokerBook } from "../broker-client/viewer";
import type { BrokerBook } from "./source";

/** The broker book, built once per page load (pure and fixed). */
export const brokerBookOnce = (): BrokerBook => brokerBook();
