import { useEffect } from "react";
import { navigate, type Route } from "../demo/route";
import { useSignOut } from "../demo/actions";
import { useSwitchView } from "../start/switchView";
import { useDemo } from "../demo/state";
import { mayOpen } from "../nav/registry";
import { seatOf } from "../nav/seats";
import b from "../ui/button.module.css";
import {
  CLIENT_BUTTONS, CLIENT_OFF_NAV, CLIENT_SECTION, COMPANY_BUTTONS,
  type ClientButtonId, type ClientPageId, type CompanyButtonId,
} from "./access";
import { ClientPage } from "./ClientPages";
import { useSay, type WordKey } from "./words";
import s from "./client.module.css";

const LABEL: Record<ClientButtonId | CompanyButtonId, WordKey> = {
  home: "nav.home", cover: "nav.cover", claims: "nav.claims",
  payments: "nav.payments", documents: "nav.documents",
  messages: "nav.messages", profile: "nav.profile",
  members: "nav.members", fleet: "nav.fleet", property: "nav.property",
};

/** A company contact reads the same buttons under company names. */
const COMPANY_LABEL: Partial<Record<CompanyButtonId, WordKey>> = {
  home: "nav.overview", payments: "nav.invoices" };

/** The page a client path names (Home for the bare route). */
const pageOf = (route: Route): ClientPageId => {
  const first = route.rest[0];
  return [...CLIENT_BUTTONS, ...CLIENT_OFF_NAV]
    .find((x) => x.rest[0] === first)?.id ?? "home";
};

/**
 * The client app: the only screen a client seat ever gets (App.tsx).
 * Seven client buttons and nothing else: no staff bar, no search, no
 * palette, no tabs. The same route guard that refuses staff their
 * pages (nav/registry.ts `mayOpen`) judges each path; a refused one
 * shows the refusal below, never a staff page.
 */
export function ClientShell(p: { route: Route }) {
  const say = useSay();
  const { data, state, dispatch } = useDemo();
  const signOut = useSignOut();
  const switchView = useSwitchView();
  const { route } = p;
  const allowed = route.unknown !== true && mayOpen(seatOf(state), route);
  const bare = route.section === "home" && route.unknown !== true &&
    route.rest.length === 0;
  useEffect(() => {
    if (bare) navigate(CLIENT_SECTION);
  }, [bare]);
  const clientId = state.clientId;
  useEffect(() => {
    // The invite's last step: the client reached the app (no-op when
    // there is no invite or it already went that far).
    if (clientId !== null) {
      dispatch({ type: "broker-invite-signed-in", clientId });
    }
  }, [clientId, dispatch]);
  const here = allowed ? pageOf(route) : null;
  const company = state.contactId !== null;
  const buttons: readonly { id: ClientButtonId | CompanyButtonId;
    rest: readonly string[] }[] = company ? COMPANY_BUTTONS
    : CLIENT_BUTTONS;
  return (
    <div className={s["shell"]}>
      <header className={s["bar"]}>
        <span className={s["brand"]}>{data.companyName.en}</span>
        <div className={s["tools"]}>
          <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
            aria-pressed={state.hideAmounts}
            onClick={() => dispatch({ type: "toggle-amounts" })}>
            {say("nav.hide")}</button>
          <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
            onClick={switchView}>{say("switch.view")}</button>
          <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
            onClick={signOut}>{say("nav.signOut")}</button>
        </div>
      </header>
      <nav aria-label={say("nav.label")}>
        <ul className={s["nav"]}>
          {buttons.map((x) => (
            <li key={x.id}>
              <a className={s["link"]}
                href={`#/${[CLIENT_SECTION, ...x.rest].join("/")}`}
                aria-current={here === x.id ? "page" : undefined}>
                {say(company ? COMPANY_LABEL[x.id as CompanyButtonId] ??
                  LABEL[x.id] : LABEL[x.id])}</a>
            </li>))}
        </ul>
      </nav>
      <main className={s["main"]} tabIndex={-1}>
        {allowed ? <ClientPage id={pageOf(route)} /> : (<>
          <h1 className={s["title"]}>{say("refused.title")}</h1>
          <p className={s["lede"]}>{say("refused.text")}</p>
          <a className={`${b["btn"]} ${b["primary"]}`}
            href={`#/${CLIENT_SECTION}`}>{say("refused.home")}</a>
        </>)}
      </main>
    </div>
  );
}
