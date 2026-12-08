import { useState } from "react";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import type { OnPortalAction } from "../actions";
import { Day, Empty, PortalPage } from "../parts";
import type { ClientScope, PortalMessage } from "../scope";
import { CHANNEL_WORD, SIMULATED_NOTE, useWords } from "../words";
import s from "../portal.module.css";
import { plainText } from "../../broker-links/text";

/** Messages: my conversation with my account handler. The handler is
 * named by role only; staff names and numbers stay out of the client's
 * app. Calls are shown as a line, never a recording. */
export function PortalMessages(p: { scope: ClientScope;
  onAction?: OnPortalAction }) {
  const sc = p.scope;
  const say = useWords();
  const [mine, setMine] = useState<PortalMessage[]>([]);
  const [draft, setDraft] = useState("");
  const all = [...sc.messages, ...mine];
  const send = (): void => {
    const body = draft.trim();
    if (body === "") return;
    p.onAction?.({ type: "portal-message-send", body });
    setMine((x) => [...x, { id: `mine-${x.length}`, channel: "whatsapp",
      app: true, direction: "in", at: `${sc.today}T12:00`, body }]);
    setDraft("");
  };
  return (
    <PortalPage title={say("msg.title")}
      lede={say("msg.lede")}>
      <p className={s.note}>{SIMULATED_NOTE}</p>
      <section aria-labelledby="pt-chat" className={s.stack}>
        <SectionHeader id="pt-chat" title={say("msg.chat")}
          count={all.length} />
        {all.length === 0 && <Empty>{say("msg.none")}</Empty>}
        <div className={s.chat}>
          {all.map((m) => (
            <div key={m.id}
              className={`${s.bubble} ${m.direction === "in"
                ? s.bubbleOut : ""}`}>
              {m.subject && <strong>{plainText(m.subject)}<br /></strong>}
              {m.channel === "call" ? `${say("msg.call")}. ${plainText(m.body)}`
                : plainText(m.body)}
              <small>{m.direction === "in" ? say("msg.you")
                : say("msg.handler")},{" "}
                {m.app === true ? say("msg.app")
                  : CHANNEL_WORD[m.channel]},{" "}
                <Day iso={m.at.slice(0, 10)} />
              </small>
              {m.app === true && <small>{say("msg.appNote")}</small>}
            </div>
          ))}
        </div>
      </section>
      <Card container pad="md">
        <div className={s.stack}>
          <label className={s.field}>{say("msg.write")}
            <textarea value={draft}
              onChange={(e) => setDraft(e.target.value)} /></label>
          <Button variant="primary" onClick={send}>{say("msg.send")}</Button>
        </div>
      </Card>
    </PortalPage>
  );
}
