import { useMemo } from "react";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { useDemo } from "../demo/state";
import { booksOf, type Books } from "./world";

/** The premium books for the story as it stands now. */
export function useBooks(): Books {
  const { state } = useDemo();
  const base = useMemo(() => buildBrokerBook(), []);
  return useMemo(() => booksOf(base, state.bkPrem), [base, state.bkPrem]);
}
