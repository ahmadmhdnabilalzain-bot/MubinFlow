import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { useSay } from "./words";
import s from "./client.module.css";

/**
 * The view of the `client` section for the shared shell. A client never
 * reaches it (App.tsx gives a client seat its own shell); a staff seat
 * that types `#/client` lands here and is told the page is for clients.
 */
export function ClientRoute(_p: ViewProps) {
  const say = useSay();
  const { state } = useDemo();
  void state;
  return (
    <main className={s["main"]}>
      <h1 className={s["title"]}>{say("refused.title")}</h1>
      <p className={s["lede"]}>{say("refused.text")}</p>
    </main>);
}
