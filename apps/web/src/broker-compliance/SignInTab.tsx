import { FilterList, StatusPill } from "../ui/templates";
import type { Role } from "../demo/state";
import { secondStepOn } from "./model";
import { ROLE_WORD, useWords } from "./words";

const SEATS: readonly Role[] = ["gm", "manager", "employee", "hr", "it"];

/** The second step at sign-in, as the broker's rule shows it per seat.
 * This page shows the rule; the sign-in screen itself is not changed
 * here (see SIGNIN_LINE). */
export function SignInTab() {
  const say = useWords();
  return (
    <FilterList<Role> title={say("signin.title")}
      lede={say("signin.lede")} meta={<span>{say("signin.rule")}</span>}
      rows={[...SEATS]} rowKey={(r) => r}
      searchText={(r) => ROLE_WORD[r] ?? r}
      columns={[
        { key: "seat", label: say("signin.seat"),
          render: (r) => ROLE_WORD[r] ?? r },
        { key: "step", label: say("signin.step"), render: (r) => {
          const on = secondStepOn("broker", r);
          return <StatusPill tone={on ? "ok" : "neutral"}>
            {say(on ? "signin.on" : "signin.off")}</StatusPill>;
        } },
      ]}
      empty={say("signin.empty")}
    />
  );
}
