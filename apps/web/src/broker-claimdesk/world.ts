import type { DemoState } from "../demo/state";
import type { MedSlice } from "../broker-medical-claims/state";
import { rowsOf, type DeskRow } from "./rows";
import { deskBook } from "./source";
import type { DeskSlice } from "./state";
import { storyClaims, storyMedicalClaims } from "./story";

/** The slices of the demo state the desk's rows are worked out from. */
export type DeskWorld = DeskSlice & MedSlice
  & Pick<DemoState, "brokerMc" | "brokerPortalClaims">;

/**
 * The desk's rows for a state of the demo: the data set's claims plus
 * the claims made in the story (a motor claim started in the app or on
 * the intake, a medical claim a client sent), each read through its own
 * store. The ONE function behind the board, the claim page and the Home
 * tile, so "past target" is one figure everywhere (`now` is the only
 * thing a caller picks).
 */
export function deskRowsOf(state: DeskWorld, now: number): DeskRow[] {
  const book = deskBook();
  return rowsOf(book, state, now, [
    ...storyClaims(book, state.brokerMc.cases),
    ...storyMedicalClaims(book, state.brokerPortalClaims)]);
}
