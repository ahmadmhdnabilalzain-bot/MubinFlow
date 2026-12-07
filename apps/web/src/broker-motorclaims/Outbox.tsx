import { Card } from "../ui/kit";
import type { McCase } from "./state";
import s from "./broker-motorclaims.module.css";

const WHO = { whatsapp: "WhatsApp to the client", garage: "To the garage",
  insurer: "To the insurer" } as const;

/** Every message the demo "sent" for this claim, newest last. */
export function Outbox(p: { c: McCase }) {
  return (
    <Card as="section" labelledBy="mc-out" container>
      <h2 id="mc-out" className={s.h}>Messages sent</h2>
      <p className={s.demo}>Demo: nothing is sent to a real person.</p>
      {p.c.outbox.length === 0 ? <p>No messages yet.</p> : (
        <ul className={s.stack}>
          {p.c.outbox.map((m) => (
            <li key={m.id} className={s.msg}>
              <strong>{WHO[m.channel]}, {m.at}</strong>
              <span>{m.text}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
