import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { Builder } from "./Builder";
import { Detail } from "./Detail";
import { List } from "./List";
import { useBook } from "../broker-book/hook";
import { BookRefusal } from "../broker-book/Refusal";
import { allQuotes, quoteInBook, quoteOf } from "./model";
import { useBq } from "./useBq";
import { W } from "./words";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";

/**
 * `#/broker/quotes`: the list. `#/broker/quotes/new` (with `?client=<id>`
 * or `?renew=<policy>`): the builder. `#/broker/quotes/<id>`: one
 * quotation (a draft opens in the builder). The principal broker, the
 * sales team manager and the employee seat only; every other seat gets
 * the shared "not for your seat" page.
 */
export function QuotesView(p: ViewProps) {
  const { allowed, bq } = useBq();
  const { book, staffing } = useBook();
  if (!allowed) return <Outside />;
  const [first = "", query = ""] = (p.rest[0] ?? "").split("?");
  if (first === "") return <List />;
  const params = new URLSearchParams(query);
  if (first === "new") {
    return <Builder id={null} client={params.get("client")}
      renew={params.get("renew")} opp={params.get("opp")}
      line={params.get("line")}
      key={`new-${query}`} />;
  }
  const q = quoteOf(bq, first);
  const row = allQuotes(bq).find((r) => r.q.id === first);
  if (q !== null && row !== undefined &&
    !quoteInBook(book, staffing, row)) {
    const ref = row.q.clientRef;
    return (
      <div className={tp.page}>
        <BookRefusal thing="quotation"
          clientId={ref.startsWith("prospect:") ? null : ref}
          back={{ label: W.quotations, href: "#/broker/quotes" }} />
      </div>);
  }
  if (q === null) {
    return (
      <div className={tp.page}>
        <PageHead title={W.notFound}
          lede="There is no quotation with that number."
          back={{ label: W.quotations, href: "#/broker/quotes" }} />
      </div>);
  }
  return q.status === "draft" ? <Builder id={q.id} client={null}
    renew={null} opp={null} line={null} key={q.id} /> : <Detail id={q.id} />;
}
