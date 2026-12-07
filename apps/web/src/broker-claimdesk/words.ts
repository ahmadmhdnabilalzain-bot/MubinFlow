import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the claims desk screens. Arabic is parked by the owner
 * for the broker edition: `AR` repeats the English text, so the page
 * reads the same in both languages until it is translated.
 */
// NEEDS NATIVE REVIEW: no Arabic is authored here yet (parked).
export const EN = {
  "title.board": "Claims desk",
  "lede.board": "Motor and medical claims with the insurer: what to " +
    "send, what the insurer owes us and who to call.",
  "demo": "Demo: sending, replies and follow-ups are simulated. " +
    "Nothing leaves the product.",
  "nav.board": "Claims", "nav.inbox": "Claims inbox",
  "nav.settings": "Follow-up targets",
  "col.claim": "Claim", "col.line": "Line", "col.desk": "Insurer desk",
  "col.step": "Waiting for", "col.due": "Target", "col.amount": "Claimed",
  "seg.all": "All open", "seg.red": "To call", "seg.send": "To send",
  "seg.waiting": "With the insurer or garage",
  "seg.finished": "Finished", "seg.ours": "Waiting for us",
  "seg.done": "Finished", "seg.motor": "Motor", "seg.medical": "Medical",
  "kind.motor": "Motor claim",
  "kind.medical_reimbursement": "Medical reimbursement",
  "kind.pre_auth": "Pre-authorisation",
  "step.send": "Broker: send to the insurer",
  "step.register": "Insurer: to register the claim",
  "step.repairOrder": "Insurer: repair order",
  "step.decision": "Insurer: decision", "step.answer": "Insurer: answer",
  "step.ours": "Broker: papers", "step.done": "Nothing to time",
  "step.other": "Under way, no target",
  "state.started": "Started", "state.submitted": "Submitted",
  "state.received": "Received", "state.sent-to-insurer":
    "Sent to the insurer", "state.registered": "Registered",
  "state.surveyor-inspection": "Surveyor inspection",
  "state.repair-order-issued": "Repair order issued",
  "state.parts-ordered": "Parts ordered", "state.in-repair": "In repair",
  "state.ready-for-collection": "Ready for collection",
  "state.documents-needed": "Documents needed",
  "state.documents-complete": "Documents complete",
  "state.packet-sent": "Packet sent to the insurer",
  "state.insurer-reviewing": "Insurer reviewing", "state.paid": "Paid",
  "state.valuation": "Valuation", "state.checklist": "Checklist",
  "state.settled": "Settled", "state.declined": "Declined",
  "state.closed": "Closed", "state.sent-to-tpa": "Sent to the TPA",
  "state.tpa-reviewing": "TPA reviewing", "state.accepted": "Accepted",
  "state.more-information-needed": "More information needed",
  "state.authorised": "Authorised",
  "health.red": "Call the insurer", "health.called": "Called, waiting",
  "health.ok": "On time", "health.none": "Not timed",
  "due.none": "None",
  "count.open": "Open claims", "count.send": "To send",
  "count.red": "To call", "count.followups": "Follow-ups to send",
  "btn.why": "Why these figures", "btn.whyDue": "Why this target",
  "btn.sendFollowUps": "Send {n} follow-ups",
  "toast.followUps": "{n} follow-ups sent (simulated).",
  "none.followUps": "No follow-up is due.",
  "why.title": "Why these figures",
  "why.lede": "Each figure is worked out from the claims in the data " +
    "set and the demo clock.",
  "why.open": "Open claims: every claim that is not accepted, settled, " +
    "declined, authorised or closed. Now {open}.",
  "why.send": "To send: claims the insurer has not been told about " +
    "yet. Now {n}.",
  "why.red": "To call: the target passed, and no call has been logged " +
    "since. Now {n}.",
  "why.followups": "Follow-ups to send: the target passed and no polite " +
    "follow-up has gone out for that step. Now {n}.",
  "why.clock": "The demo clock reads {now}.",
  "why.due.title": "Why this target",
  "why.due.start": "The step began at {at}.",
  "why.due.hours": "The target for {insurer} is {hours} hours. It is a " +
    "setting of this broker, not a promise from anyone.",
  "why.due.sum": "Start plus {hours} hours is {due}.",
  "why.due.now": "The demo clock reads {now}, so the target has {state}.",
  "why.due.rule": "A medical claim is counted from its last step to the " +
    "demo clock, against the insurer's decision hours.",
  "why.due.passed": "passed", "why.due.notPassed": "not passed",
  "why.amount.title": "Why this figure",
  "why.amount.claimed": "Claimed is the amount on the claim as " +
    "reported:",
  "why.amount.settled": "Settled is what the insurer paid:",
  "why.amount.none": "The insurer has not paid anything on this claim.",
  "tab.timeline": "Timeline", "tab.send": "Send to the insurer",
  "tab.follow": "Follow-up",
  "stat.claimed": "Claimed", "stat.target": "Target", "stat.desk": "Desk",
  "claim.back": "Claims desk",
  "claim.lede": "{kind} for {client}, policy {policy}.",
  "claim.next.send": "Send it to the insurer's claims desk.",
  "claim.next.wait": "The insurer has until {due}.",
  "claim.next.late": "The target passed on {due}. Send a polite " +
    "follow-up, then call.",
  "claim.next.call": "A follow-up went out. Call the insurer and log it.",
  "claim.next.called": "You called on {at}. Waiting for the insurer.",
  "claim.next.ours": "The insurer is waiting for papers from us.",
  "claim.next.done": "Nothing is waiting on the insurer.",
  "btn.send": "Send to insurer", "btn.sendMissing": "Send without {n} " +
    "missing",
  "btn.followUp": "Send follow-up", "btn.call": "Log a call",
  "btn.undo": "Undo",
  "send.title": "Notification to the claims desk",
  "send.to": "To", "send.cc": "Copy", "send.subject": "Subject",
  "send.attached": "Attached", "send.missing": "Missing",
  "send.sent": "Sent to {to} on {at}. Simulated.",
  "send.missingNote": "{n} items are not in hand. They are listed in " +
    "the message as still to follow.",
  "send.on-file": "On file", "send.intake": "From the claim file",
  "send.gone": "Sent {to}",
  "toast.sent": "Notification sent to {to} (simulated).",
  "toast.called": "Call logged.",
  "toast.followUp": "Follow-up sent to {to} (simulated).",
  "follow.title": "Follow-up for this step",
  "follow.text": "The follow-up",
  "follow.sent": "A follow-up went out on {at}.",
  "follow.calls": "Calls logged",
  "follow.noCalls": "No call logged for this step.",
  "follow.noTimer": "This claim has no insurer step to time right now.",
  "tl.history": "{note}", "tl.dispatch": "Notification sent to {to}",
  "tl.followUp": "Follow-up sent", "tl.call": "Call logged",
  "tl.reply": "Insurer reply: {subject}",
  "tl.filed": "Reply filed by hand: {subject}",
  "tl.by": "{who}",
  "tl.label": "Claim timeline",
  "inbox.title": "Claims inbox",
  "inbox.lede": "Replies to claims@ are matched to their claim by the " +
    "claim reference. Replies with no match wait to be filed.",
  "inbox.toFile": "To file", "inbox.matched": "Matched to a claim",
  "inbox.noToFile": "Nothing to file",
  "inbox.noToFileWhy": "Every reply has been matched to a claim.",
  "inbox.noMatched": "No matched replies",
  "inbox.file": "File on claim", "inbox.pick": "Choose a claim",
  "inbox.fileBtn": "File", "inbox.unfile": "Take back",
  "inbox.from": "From {name}", "inbox.by.reference": "Matched by " +
    "reference", "inbox.by.filed": "Filed by hand",
  "inbox.toast": "Reply filed on {claim}.",
  "inbox.open": "Open the claim",
  "settings.title": "Follow-up targets",
  "settings.lede": "Hours each insurer has for a step before the desk " +
    "follows up. They are this broker's own settings, not promises to " +
    "anyone.",
  "settings.registerHours": "Hours to register a claim",
  "settings.repairOrderHours": "Hours to issue a repair order",
  "settings.medicalDecisionHours": "Hours to decide a medical claim",
  "settings.value": "{hours} hours",
  "settings.help": "Whole hours, from 1 to 336.",
  "settings.bad": "Enter whole hours from 1 to 336.",
  "settings.same": "That is already the target.",
  "settings.what": "{insurer}: {label} set to {hours} hours",
  "settings.undone": "{what} (undone)",
  "toast.target": "{what}.",
  "outside": "This page is for the principal broker, sales managers, " +
    "producers and account handlers.",
} as const;

export type WordKey = keyof typeof EN;
export const AR: Record<WordKey, string> = { ...EN };

export type Say = (k: WordKey, vars?: Record<string, string | number>)
  => string;

export const sayIn = (lang: "en" | "ar"): Say => (k, vars = {}) =>
  (lang === "ar" ? AR : EN)[k].replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = vars[name];
    return v === undefined ? all : String(v);
  });

export const useSay = (): Say => sayIn(useLocale().lang);
