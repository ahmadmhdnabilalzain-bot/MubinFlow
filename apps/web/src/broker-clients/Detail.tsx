import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { claimsWithSteps } from "../broker-medical-claims/state";
import { StatusChip } from "../ui/kit";
import { ActionLink } from "../broker-links/RecordLink";
import { Related } from "../broker-links/Related";
import { FULL_CLAIM, START_RENEWAL, pick } from "../broker-links/words";
import { usePremiumStates } from "../broker-premiums/hooks";
import { CancelPanel } from "../broker-premiums/CancelPanel";
import { useLocale } from "../i18n/LocaleProvider";
import {
  claimRef, relatedOfClaim, relatedOfDocument, relatedOfPolicy,
  relatedOfQuote, relatedOfVehicle, type Group,
} from "../broker-links/model";
import { DownloadPdf, PrintPdf } from "../pdf";
import { detailOf, type DetailKind } from "./detail";
import { clientDocFile } from "./docFile";
import { Missing, Refused } from "./Missing";
import { useClientRefusal, useClientsBook } from "./live";
import type { BrokerBook } from "./source";
import { useWords } from "./words";
import { RecordNotes } from "../broker-docread/RecordNotes";
import s from "./clients.module.css";
import { Page, Panel, Facts } from "./parts";

const RELATED: Record<DetailKind, (b: BrokerBook, id: string,
  live?: ReadonlyMap<string, string>) => Group[]> = {
  policy: relatedOfPolicy, claim: relatedOfClaim,
  vehicle: relatedOfVehicle, quote: relatedOfQuote,
  document: relatedOfDocument,
};

/**
 * `#/broker/clients/<id>/<policy|claim|vehicle|quote|document>/<record>`:
 * one record of the client as plain facts (read only), then the records
 * it is tied to, each a link to its own page where this seat may open
 * it. A record outside the client's own scope is not shown.
 */
export function Detail(p: { clientId: string; kind: DetailKind;
  id: string }) {
  const say = useWords();
  const live = usePremiumStates();
  const { lang } = useLocale();
  const { state } = useDemo();
  const raw = useClientsBook();
  const refused = useClientRefusal(p.clientId);
  const book = useMemo(() => ({ ...raw, claims: claimsWithSteps(
    raw.claims, { brokerMedical: state.brokerMedical }) }),
  [raw, state.brokerMedical]);
  const full = p.kind === "claim"
    ? book.claims.find((x) => x.id === p.id) : undefined;
  const policy = p.kind === "policy"
    ? book.policies.find((x) => x.id === p.id) : undefined;
  const renewable = policy !== undefined &&
    (policy.status === "live" || policy.status === "renewal-due");
  const client = book.clients.find((c) => c.id === p.clientId);
  if (refused !== null) return <Refused text={refused} />;
  if (client === undefined) return <Missing />;
  const d = detailOf(book, p.clientId, p.kind, p.id, say);
  const back = `#/broker/clients/${p.clientId}`;
  const file = p.kind === "document"
    ? book.documents.find((x) => x.id === p.id) : undefined;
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
      actions={<>
        <a className={s.link} href={back}>
          {say("detail.back", { name: client.name })}</a>
        {full === undefined ? null : <ActionLink to={claimRef(full)}
          label={pick(FULL_CLAIM, lang)} />}
        {!renewable ? null : <ActionLink
          to={{ kind: "quotation", id: "new" }}
          query={`?renew=${policy.id}`} button="primary"
          label={pick(START_RENEWAL, lang)} />}</>}>
      <p className={s.muted}><StatusChip tone="neutral">{d.sub}
      </StatusChip></p>
      {file === undefined ? null : (
        <p className={s.linkRow}>
          <PrintPdf doc={() => clientDocFile(file)} label={say("doc.open")}
            filename={file.fileName} />
          <DownloadPdf doc={() => clientDocFile(file)} menu={false}
            label={say("doc.download")} filename={file.fileName} />
        </p>)}
      <Panel title={d.title} informational>
        <Facts rows={d.facts.map((f) => [f.label, f.value])} />
      </Panel>
      {policy === undefined ? null : <CancelPanel policy={policy} />}
      <RecordNotes clientId={p.clientId} />
      <Related groups={RELATED[p.kind](book, p.id, live)} />
    </Page>
  );
}
