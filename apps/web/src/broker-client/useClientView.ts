import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { clientView, type ClientView } from "./scope";
import { brokerBook } from "./viewer";

/** The signed-in client's own records, or null for anyone else. The
 * only way a client page reads the broker's book (scope.ts). */
export function useClientView(): ClientView | null {
  const { state } = useDemo();
  const id = state.clientId;
  return useMemo(() => id === null ? null : clientView(brokerBook(), id),
    [id]);
}
