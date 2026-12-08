import { useState } from "react";
import { brokerBook } from "../../broker-client/viewer";
import { useDemo } from "../../demo/state";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Chip, Day } from "../../broker-portal/parts";
import { CLAIM_STATUS } from "../../broker-portal/words";
import { isLive, type ClientScope } from "../../broker-portal/scope";
import s from "../../broker-portal/portal.module.css";
import { HOME_CLAIM_KINDS, type HomeClaimKind } from "./model";
import { say } from "./words";

/** A home policy this client holds that is in force. */
export const homePolicies = (sc: ClientScope) =>
  sc.policies.filter((p) => p.line === "home" && isLive(p));

const SAMPLE_PHOTOS = ["sample-photo-damage-1.jpg",
  "sample-photo-damage-2.jpg"];

/**
 * "Start a home claim": water damage, theft, fire or accidental damage,
 * with what happened and photos. The claim is kept in the story and the
 * handler gets a task; nothing goes to an insurer (Demo).
 */
export function HomeClaimStart(p: { scope: ClientScope }) {
  const { state, dispatch } = useDemo();
  const sc = p.scope;
  const pols = homePolicies(sc);
  const [polId, setPolId] = useState(pols[0]?.id ?? "");
  const [kind, setKind] = useState<HomeClaimKind>("water");
  const [on, setOn] = useState(sc.today);
  const [what, setWhat] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const mine = state.bfHome.claims.filter((c) =>
    c.clientId === sc.headId);
  const pol = pols.find((x) => x.id === polId);
  const submit = (): void => {
    if (pol === undefined) return;
    if (what.trim() === "") return setErr(say("claim.errWhat"));
    if (on > sc.today) return setErr(say("claim.errFuture"));
    if (photos.length === 0) return setErr(say("claim.errPhotos"));
    setErr("");
    const handler = brokerBook().policies.find((x) => x.id === pol.id)
      ?.handler ?? "AH-01";
    const label = say(`claim.kind.${kind}`);
    dispatch({ type: "broker-desk-follow-up", clientId: sc.headId,
      clientName: sc.headName, email: "", phone: "", handler,
      subject: `Home claim (${label.toLowerCase()}): ${sc.headName}, ` +
        `policy ${pol.policyNo}`, due: sc.today, by: "emp-017",
      on: sc.today });
    dispatch({ type: "bfm-claim", claim: { policyId: pol.id,
      policyNo: pol.policyNo, clientId: sc.headId, kind, incidentOn: on,
      description: what.trim(), photos, filedOn: sc.today,
      status: "submitted" } });
    setDone(`HCL-${sc.today.slice(0, 4)}-${String(
      state.bfHome.claims.length + 1).padStart(4, "0")}`);
    setWhat("");
    setPhotos([]);
  };
  return (
    <>
      {pol === undefined ? null : done !== null ? (
        <Card container pad="md">
          <div className={s.stack}>
            <p role="status" className={s.title} data-home-claim-sent>
              {say("claim.sent", { no: done })}</p>
            <p className={s.note}>{say("claim.sentText")}</p>
            <Button variant="secondary" onClick={() => setDone(null)}>
              {say("claim.another")}</Button>
          </div>
        </Card>) : (
        <Card container pad="md">
          <div className={s.stack} data-home-claim-form>
            <p className={s.note}>{say("claim.lede")}</p>
            <label className={s.field}>{say("claim.policy")}
              <select value={polId}
                onChange={(e) => setPolId(e.target.value)}>
                {pols.map((x) => <option key={x.id} value={x.id}>
                  {x.home?.address ?? x.planName}, {x.policyNo}</option>)}
              </select></label>
            <label className={s.field}>{say("claim.kind")}
              <select value={kind} onChange={(e) =>
                setKind(e.target.value as HomeClaimKind)}>
                {HOME_CLAIM_KINDS.map((k) => (
                  <option key={k} value={k}>{say(`claim.kind.${k}`)}
                  </option>))}
              </select></label>
            <label className={s.field}>{say("claim.when")}
              <input type="date" value={on} max={sc.today}
                onChange={(e) => setOn(e.target.value)} /></label>
            <label className={s.field}>{say("claim.what")}
              <textarea rows={3} value={what}
                onChange={(e) => setWhat(e.target.value)} /></label>
            <label className={s.field}>{say("claim.photos")}
              <input type="file" accept="image/*" multiple
                onChange={(e) => setPhotos([...photos, ...Array.from(
                  e.target.files ?? []).map((f) => f.name)])} />
            </label>
            <p className={s.note}>{say("claim.photosHelp")}</p>
            {photos.length > 0 && <p className={s.sub}>{say(
              "claim.photoCount", { n: photos.length })}: {photos.join(", ")}
            </p>}
            <Button variant="secondary"
              onClick={() => setPhotos(SAMPLE_PHOTOS)}>
              {say("claim.sample")}</Button>
            {err !== "" && <p className={s.note} role="alert">{err}</p>}
            <Button variant="primary" onClick={submit}>
              {say("claim.send")}</Button>
          </div>
        </Card>)}
      <section aria-labelledby="pt-home-my" className={s.stack}>
        <SectionHeader id="pt-home-my" title={say("claim.mine")}
          count={mine.length} />
        <ul className={s.list}>
          {mine.map((c) => (
            <li key={c.id} data-home-claim={c.claimNo}>
              <Card container pad="md">
                <div className={s.item}>
                  <div className={s.itemHead}>
                    <span className={s.title}>
                      {say(`claim.kind.${c.kind}`)}</span>
                    <Chip tone={CLAIM_STATUS.submitted.tone}>
                      {CLAIM_STATUS.submitted.word}</Chip>
                  </div>
                  <span>{c.claimNo}, {c.policyNo}</span>
                  <span className={s.sub}>{say("claim.status")}{" "}
                    <Day iso={c.filedOn} />. {say("claim.photoCount",
                      { n: c.photos.length })}</span>
                </div>
              </Card>
            </li>))}
        </ul>
      </section>
    </>);
}
