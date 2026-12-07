import { Page, Panel } from "../crm/bits";
import { StatusChip } from "../ui/kit";
import { detailOf, type DetailKind } from "./detail";
import { Facts } from "./parts";
import { Missing } from "./Missing";
import { brokerBook } from "./source";
import { useWords } from "./words";
import s from "./clients.module.css";

/**
 * `#/broker/clients/<id>/<policy|claim|vehicle|quote>/<record>`: one
 * record of the client as plain facts (read only). A record outside
 * the client's own scope is not shown.
 */
export function Detail(p: { clientId: string; kind: DetailKind;
  id: string }) {
  const say = useWords();
  const book = brokerBook();
  const client = book.clients.find((c) => c.id === p.clientId);
  if (client === undefined) return <Missing />;
  const d = detailOf(book, p.clientId, p.kind, p.id);
  const back = `#/broker/clients/${p.clientId}`;
  if (d === null) {
    return (
      <Page title={client.name}>
        <p className={s.muted}>{say("detail.missing")}</p>
        <a className={s.link} href={back}>
          {say("detail.back", { name: client.name })}</a>
      </Page>
    );
  }
  return (
    <Page title={d.title}
      actions={<a className={s.link} href={back}>
        {say("detail.back", { name: client.name })}</a>}>
      <p className={s.muted}><StatusChip tone="neutral">{d.sub}
      </StatusChip></p>
      <Panel title={d.title} informational>
        <Facts rows={d.facts.map((f) => [f.label, f.value])} />
      </Panel>
    </Page>
  );
}
