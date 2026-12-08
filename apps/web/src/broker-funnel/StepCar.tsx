import { useEffect, useState, type FormEvent } from "react";
import { DocumentUpload } from "../broker-docread/DocumentUpload";
import { toIso } from "../broker-docread/dates";
import type { BrokerReading } from "../broker-docread/types";
import b from "../ui/button.module.css";
import { Field, Pick, Tick } from "./Fields";
import { READER, type PaperKind } from "./reader";
import { Upload } from "./Upload";
import { BODY_TYPES, type AboutForm, type BodyType, type CarForm,
  type DocKey, type FunnelEmirate, FUNNEL_EMIRATES } from "./types";
import { valueRange } from "./value";
import { carProblems } from "./validate";
import { useSay } from "./words";
import s from "./funnel.module.css";

/**
 * Step two: the car's papers fill the car, then the driver and how the
 * car is used. Every upload is a SAMPLE file (Demo). What the papers
 * filled can be changed; the checks are in validate.ts and run when
 * the visitor goes on.
 */
export function StepCar(p: { car: CarForm; about: AboutForm; turn: number;
  today: string; onSave(c: CarForm): void; onNext(c: CarForm): void;
  onBack(): void }) {
  const say = useSay();
  const [c, setC] = useState<CarForm>(p.car);
  const [tried, setTried] = useState(false);
  const year = Number(c.year);
  const range = valueRange(c.body, Number.isInteger(year) && year > 0
    ? year : Number(p.today.slice(0, 4)), p.today);
  const bad = carProblems(c, { today: p.today, range });
  const err = (k: string): string | undefined => tried ? bad[k] : undefined;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (c !== p.car) p.onSave(c); }, [c]);
  const set = (patch: Partial<CarForm>): void => setC({ ...c, ...patch });
  const addFile = (keys: DocKey[], kind: PaperKind | null): void => {
    const fill = kind === null ? {} : READER.read(kind, p.turn,
      Number(p.today.slice(0, 4))).fields;
    const files = { ...c.files };
    for (const k of keys) files[k] = true;
    const next = { ...c, ...fill, files };
    const y = Number(next.year);
    if (fill.make !== undefined && next.value === "" && y > 0) {
      next.value = String(valueRange(next.body, y, p.today).suggested);
    }
    setC(next);
  };
  /** Your own file, read by the demo reader: it fills what it read and
   * never stops the visitor (the notes sit beside the reading). */
  const fromFile = (r: BrokerReading): void => {
    const f = r.fields;
    const emirate = FUNNEL_EMIRATES.find((e) => e.replace("_", " ") ===
      (f["emirate"] ?? "").trim().toLowerCase());
    const year = Number(f["year"]);
    const test = toIso(f["testDate"] ?? "");
    setC((was) => {
      const next: CarForm = { ...was,
        files: { ...was.files, ...(r.kind === "test_certificate"
          ? { test: true } : { cardFront: true, cardBack: true }) },
        ...(r.kind === "registration_card" ? {
          ...(f["make"] ? { make: f["make"] } : {}),
          ...(f["model"] ? { model: f["model"] } : {}),
          ...(Number.isInteger(year) && year > 1900
            ? { year: String(year) } : {}),
          ...(f["plate"] ? { plate: f["plate"] } : {}),
          ...(emirate === undefined ? {} : { plateEmirate: emirate }) }
          : {}),
        ...(r.kind === "test_certificate" && test !== null
          ? { testDate: test } : {}),
        ...(f["chassis"] ? { chassis: f["chassis"].toUpperCase() } : {}) };
      // A new car on the card changes what it is worth: a value that no
      // longer fits is replaced by the suggested one, still editable.
      const y = Number(next.year);
      if (r.kind === "registration_card" && y > 0) {
        const range = valueRange(next.body, y, p.today);
        const v = Number(next.value);
        if (next.value === "" || v < range.min || v > range.max) {
          next.value = String(range.suggested);
        }
      }
      return next;
    });
  };
  /** The Emirates ID gives the driver's date of birth when the box is
   * empty. Its notes (an ID that has ended) sit beside it and never
   * stop the visitor. */
  const fromId = (r: BrokerReading): void => {
    const born = toIso(r.fields["dob"] ?? "");
    setC((was) => was.dob === "" && born !== null ? { ...was, dob: born }
      : was);
  };
  const files = c.files;
  const go = (e: FormEvent): void => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(bad).length === 0) p.onNext(c);
  };
  const fresh = c.mode === "new";
  return (
    <form className={s["form"]} onSubmit={go} noValidate>
      <h1 className={s["title"]}>{say("car.title")}</h1>
      <p className={s["lede"]}>{say("car.lede")}</p>
      <div className={s["tabs"]} role="group" aria-label={say("car.title")}>
        {(["registered", "new"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={c.mode === m}
            className={`${b["btn"]} ${c.mode === m ? b["primary"]
              : b["secondary"]}`}
            onClick={() => set({ mode: m })}>{say(`car.mode.${m}`)}
          </button>))}
      </div>
      <section className={s["panel"]}>
        <h2>{say("car.title")}</h2>
        {!fresh && (<>
          <Upload label={say("up.card")} done={files.cardFront === true &&
            files.cardBack === true}
          file="registration-card-front.pdf, registration-card-back.pdf"
          onAdd={() => addFile(["cardFront", "cardBack"], "card")} />
          <Upload label={say("up.test")} done={files.test === true}
            file="test-certificate.pdf" help={say("up.testHelp")}
            onAdd={() => addFile(["test"], "test")} />
          <DocumentUpload kind="registration_card" onRead={fromFile}
            label={say("up.own")} context={{ formName: p.about.name,
              formChassis: c.chassis }} />
          <DocumentUpload kind="test_certificate" onRead={fromFile}
            label={say("up.ownTest")}
            context={{ formName: p.about.name, formChassis: c.chassis }} />
        </>)}
        {fresh && (
          <Upload label={say("up.dealer")} done={files.dealer === true}
            file="dealer-quotation.pdf"
            onAdd={() => addFile(["dealer"], "dealer")} />)}
        <p className={s["demo"]}>{say("demo.docs")}</p>
        <div className={s["row2"]}>
          <Field label={say("f.make")} name="make" value={c.make}
            error={err("make")} onChange={(v) => set({ make: v })} />
          <Field label={say("f.model")} name="model" value={c.model}
            error={err("model")} onChange={(v) => set({ model: v })} />
          <Field label={say("f.trim")} name="trim" value={c.trim}
            onChange={(v) => set({ trim: v })} />
          <Field label={say("f.year")} name="year" value={c.year}
            inputMode="numeric" error={err("year")}
            onChange={(v) => set({ year: v })} />
          <Pick label={say("f.body")} name="body" value={c.body}
            options={BODY_TYPES.map((x) => ({ value: x,
              label: say(`body.${x}`) }))}
            onChange={(v) => set({ body: v as BodyType })} />
          <Field label={say("f.cylinders")} name="cylinders"
            value={c.cylinders} inputMode="numeric"
            error={err("cylinders")}
            onChange={(v) => set({ cylinders: v })} />
          {!fresh && (<>
            <Field label={say("f.plate")} name="plate" value={c.plate}
              error={err("plate")} onChange={(v) => set({ plate: v })} />
            <Pick label={say("f.plateEmirate")} name="plateEmirate"
              value={c.plateEmirate}
              options={FUNNEL_EMIRATES.map((x) => ({ value: x,
                label: say(`emirate.${x}`) }))}
              onChange={(v) => set({ plateEmirate: v as FunnelEmirate })} />
          </>)}
        </div>
        <Field label={say("f.chassis")} name="chassis" value={c.chassis}
          help={say("f.chassisHelp")} error={err("chassis")}
          onChange={(v) => set({ chassis: v.toUpperCase() })} />
        {!fresh && (
          <div className={s["row2"]}>
            <Field label={say("f.firstReg")} name="firstReg" type="date"
              value={c.firstReg} error={err("firstReg")}
              onChange={(v) => set({ firstReg: v })} />
            <Field label={say("f.testDate")} name="testDate" type="date"
              value={c.testDate} error={err("testDate")}
              onChange={(v) => set({ testDate: v })} />
          </div>)}
      </section>
      <section className={s["panel"]}>
        <h2>{say("driver.title")}</h2>
        <div className={s["row2"]}>
          <Field label={say("f.dob")} name="dob" type="date" value={c.dob}
            error={err("dob")} onChange={(v) => set({ dob: v })} />
          <Field label={say("f.licenceCountry")} name="licenceCountry"
            value={c.licenceCountry} error={err("licenceCountry")}
            onChange={(v) => set({ licenceCountry: v })} />
          <Field label={say("f.licenceIssue")} name="licenceIssue"
            type="date" value={c.licenceIssue} error={err("licenceIssue")}
            onChange={(v) => set({ licenceIssue: v })} />
          <Field label={say("f.noClaim")} name="yearsNoClaim"
            value={c.yearsNoClaim} inputMode="numeric"
            error={err("yearsNoClaim")}
            onChange={(v) => set({ yearsNoClaim: v })} />
        </div>
        <DocumentUpload kind="emirates_id" onRead={fromId}
          label={say("up.ownId")} context={{ formName: p.about.name,
            purpose: "motor", formDob: c.dob }} />
        <Upload label={say("up.noClaims")} done={files.noClaims === true}
          file="no-claims-letter.pdf"
          onAdd={() => addFile(["noClaims"], null)} />
      </section>
      <section className={s["panel"]}>
        <h2>{say("use.title")}</h2>
        <Field label={say("f.value")} name="value" value={c.value}
          inputMode="numeric" error={err("value")}
          help={say("f.valueHelp", { suggested: range.suggested
            .toLocaleString("en-GB"), min: range.min.toLocaleString(
            "en-GB"), max: range.max.toLocaleString("en-GB") })}
          onChange={(v) => set({ value: v.replace(/[^0-9]/g, "") })} />
        <Tick name="private" label={say("f.private")} checked={c.privateUse}
          onChange={(v) => set({ privateUse: v })} />
        <Tick name="agency" label={say("f.agency")} checked={c.agency}
          onChange={(v) => set({ agency: v })} />
        <Field label={say("f.insEnd")} name="insuranceEnd" type="date"
          value={c.insuranceEnd} error={err("insuranceEnd")}
          onChange={(v) => set({ insuranceEnd: v })} />
      </section>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        <button type="submit" className={`${b["btn"]} ${b["primary"]}`}>
          {say("next")}</button>
      </div>
    </form>);
}
