import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { SettingsPage, type ChangeLogEntry, type SettingsGroup }
  from "../ui/templates";
import { useToast } from "../ui/Toast";
import { deskBook } from "./source";
import { msToInstant } from "./clock";
import { when } from "./format";
import { targetsFor, TARGET_KEYS, validHours, type TargetKey }
  from "./targets";
import { useDesk } from "./useDesk";
import { useSay } from "./words";

/**
 * `#/broker-claimdesk/settings`: the hours each insurer has for a step
 * before the desk follows up. The principal broker and sales managers
 * change them; each change is stored, listed, audited and can be undone.
 * They are the broker's own settings, not promises to anyone.
 */
export function Targets() {
  const { data } = useDemo();
  const d = useDesk();
  const { lang } = useLocale();
  const say = useSay();
  const toast = useToast();
  const book = deskBook();
  const groups: SettingsGroup[] = book.insurers.map((i) => {
    const t = targetsFor(i.id, d.story.bcdTargets,
      book.claimSettings);
    return { title: i.name, items: TARGET_KEYS.map((k) => ({
      key: `${i.id}|${k}`, label: say(`settings.${k}`),
      value: say("settings.value", { hours: t[k] }),
      editable: !d.readOnly, help: say("settings.help") })) };
  });
  const log: ChangeLogEntry[] = d.story.bcdTargetLog.map((e) => ({
    when: when(e.at, lang),
    who: `${data.employee(e.by).name.en}, ${e.role}`,
    what: e.undone ? say("settings.undone", { what: e.what }) : e.what }));
  const onSave = (key: string, text: string): string | null => {
    const [insurerId, k] = key.split("|") as [string, TargetKey];
    const hours = Number(text.trim().split(/\s+/)[0]);
    if (!validHours(hours)) return say("settings.bad");
    const now = targetsFor(insurerId, d.story.bcdTargets,
      book.claimSettings)[k];
    if (hours === now) return say("settings.same");
    const insurer = book.insurers.find((i) => i.id === insurerId);
    const what = say("settings.what", { insurer: insurer?.name ?? insurerId,
      label: say(`settings.${k}`), hours });
    const id = d.story.bcdNext;
    d.dispatch({ type: "broker-claimdesk-target", edit: {
      insurerId, key: k, value: hours, what, by: personFor(data,
        d.state.role), role: d.state.role, at: msToInstant(d.now) } });
    toast.show(say("toast.target", { what }), () => d.dispatch({
      type: "broker-claimdesk-target-undo", id }));
    return null;
  };
  return (
    <SettingsPage title={say("settings.title")}
      lede={`${say("settings.lede")} ${say("demo")}`} groups={groups}
      log={log} {...(d.readOnly ? {} : { onSave })} />
  );
}
