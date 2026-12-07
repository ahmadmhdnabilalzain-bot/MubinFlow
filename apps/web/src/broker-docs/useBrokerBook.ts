import { useMemo } from "react";
import { buildBrokerBook } from "./source";

/**
 * The broker data set for a screen (pure and deterministic; the book
 * is built once per mount, never from a clock).
 */
export const useBrokerBook = () => useMemo(() => buildBrokerBook(), []);
