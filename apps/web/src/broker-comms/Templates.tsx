import { PageHead } from "../ui/templates";
import { CHANNEL_WORD } from "./timeline";
import s from "./comms.module.css";
import { TEMPLATES } from "./templates";
import { EN } from "./words";

/** The standard messages, with their placeholders as written. */
export function Templates() {
  return (
    <div className={s.stack}>
      <PageHead title={EN.templatesTitle} lede={EN.templatesLede}
        back={{ label: EN.backInbox, href: "#/broker-comms/client" }} />
      <p className={s.demo}>{EN.demo}</p>
      <ul className={s.list}>
        {TEMPLATES.map((t) => (
          <li key={t.id} className={s.tpl}>
            <h2>{t.name}</h2>
            <p className={s.note}>{EN.templateUse}: {t.use}</p>
            <p className={s.note}>{EN.templateText}: {t.text}</p>
            <p className={s.note}>
              {EN.channelLabel}: {t.channels.map((c) => CHANNEL_WORD[c])
                .join(", ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
