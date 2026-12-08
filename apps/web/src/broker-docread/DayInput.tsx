import { useEffect, useState } from "react";
import { toIso } from "./dates";

/** ISO "2026-10-27" to the way it is typed here: "27/10/2026". */
export const dayText = (iso: string): string => {
  const [y = "", m = "", d = ""] = iso.split("-");
  return iso === "" || m === "" ? "" : `${d}/${m}/${y}`;
};

/** The words under a date that could not be read as a real day. */
export const DAY_HELP = "Write the date as day/month/year, for example " +
  "27/10/2026.";

/**
 * A date typed day first, the way people write it here (27/10/2026; a
 * written 2026-10-27 is understood too). It holds an ISO day, or "" while
 * the text is not yet a real date (30/02/2026 is not one). The browser's
 * own date box follows the visitor's language, which can put the month
 * first, so it is not used.
 */
export function DayInput(p: { id?: string; name?: string; value: string;
  onChange(iso: string): void; invalid?: boolean;
  describedBy?: string | undefined; hintClass?: string | undefined }) {
  const [text, setText] = useState(dayText(p.value));
  // A value set from outside (a paper was read) shows in day-first form.
  useEffect(() => {
    if ((toIso(text) ?? "") !== p.value) setText(dayText(p.value));
  }, [p.value]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = text.trim() !== "" && toIso(text) === null;
  return (
    <>
      <input id={p.id} name={p.name} type="text" value={text}
        placeholder="DD/MM/YYYY" autoComplete="off"
        aria-invalid={p.invalid === true || bad}
        aria-describedby={p.describedBy}
        onChange={(e) => {
          setText(e.target.value);
          p.onChange(toIso(e.target.value) ?? "");
        }} />
      {bad && <span className={p.hintClass} role="status">{DAY_HELP}</span>}
    </>);
}
