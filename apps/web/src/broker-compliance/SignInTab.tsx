import { FilterList, StatusPill } from "../ui/templates";
import type { Role } from "../demo/state";
import { secondStepOn } from "./model";
import { ROLE_WORD, SIGNIN_LINE } from "./words";

const SEATS: readonly Role[] = ["gm", "manager", "employee", "hr", "it"];

/** The second step at sign-in, as the broker's rule shows it per seat.
 * This page shows the rule; the sign-in screen itself is not changed
 * here (see SIGNIN_LINE). */
export function SignInTab() {
  return (
    <FilterList<Role> title="Sign-in"
      lede="The second step at sign-in for each seat of the broker."
      meta={<span>{SIGNIN_LINE}</span>}
      rows={[...SEATS]} rowKey={(r) => r}
      searchText={(r) => ROLE_WORD[r] ?? r}
      columns={[
        { key: "seat", label: "Seat", render: (r) => ROLE_WORD[r] ?? r },
        { key: "step", label: "Second step", render: (r) => {
          const on = secondStepOn("broker", r);
          return <StatusPill tone={on ? "ok" : "neutral"}>
            {on ? "On" : "Off"}</StatusPill>;
        } },
      ]}
      empty="No seats."
    />
  );
}
