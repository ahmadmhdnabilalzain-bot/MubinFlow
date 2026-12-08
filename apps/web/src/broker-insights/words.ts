// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the broker dashboards and scores, English and Arabic,
 * one file (the module owns its own text). The Arabic record is typed
 * `Record<keyof English, string>`, so a missing key fails the compiler,
 * and both languages use the same placeholders. The scores are sample
 * rules, never a promise about a client or a result.
 */
export const EN = {
  "bi.title": "Book and scores",
  "bi.badge": "Sample scores",
  "bi.lede": "Demo: figures are worked out from the sample book of " +
    "business. The scores are plain sample rules, not a statistical " +
    "model; every figure opens its working.",
  "bi.outside": "You cannot open this page.",
  "bi.why": "Why this figure",
  "bi.list.label": "Lists behind these figures",
  "bi.list.clients": "Clients and their cover",
  "bi.list.premiums": "Premium invoices",
  "bi.list.pastDue": "Past due invoices",
  "bi.list.renewals": "Due for renewal",
  "bi.list.motor": "Motor claims",
  "bi.list.medical": "Medical claims",
  "bi.list.statements": "Insurer statements",
  "bi.list.expected": "Expected commission",
  "bi.list.quotations": "Quotations",
  "bi.none": "None",
  "bi.dash": "None yet",
  "bi.viewLabel": "Choose a view",
  "bi.tab.book": "Book of business",
  "bi.tab.insurers": "Insurers",
  "bi.tab.retention": "Retention",
  "bi.tab.cash": "Cash flow",
  "bi.tab.leads": "Lead scores",
  "bi.tab.churn": "Renewal risk",
  "bi.tab.cross": "Cross-sell",
  // Headline tiles
  "bi.tile.inForce": "In-force premium",
  "bi.tile.growth": "Against a year ago",
  "bi.tile.retention": "Retention",
  "bi.tile.pastDue": "Past due",
  "bi.tile.policies": "{n} policies in force",
  "bi.tile.growthSub": "{n} policies a year ago",
  "bi.tile.newBiz": "New business, last 12 months",
  "bi.tile.newBizSub": "{n} new policies written",
  "bi.tile.retentionSub": "{renewed} renewed, {lapsed} lapsed",
  "bi.tile.pastDueSub": "{n} invoices",
  // Lines
  "bi.line.motor": "Motor",
  "bi.line.medical_individual": "Individual and family medical",
  "bi.line.medical_group": "Group medical",
  "bi.line.home": "Home",
  "bi.line.medical": "Medical",
  "bi.line.all": "All lines",
  // Columns shared
  "bi.col.month": "Month",
  "bi.col.line": "Line",
  "bi.col.insurer": "Insurer",
  "bi.col.policies": "Policies",
  "bi.col.premium": "Premium",
  "bi.col.share": "Share",
  // Book
  "bi.book.growthTitle": "Policies written and in force, by month",
  "bi.book.col.written": "Written",
  "bi.book.col.mix": "New and renewed",
  "bi.book.col.inForce": "In force at month end",
  "bi.book.mix": "{fresh} new, {renewed} renewed",
  "bi.book.byLine": "In force by line",
  "bi.book.byInsurer": "In force by insurer",
  "bi.book.thin": "The sample book has a short history, so the change " +
    "against a year ago is large. It is shown as worked out.",
  // Insurers
  "bi.ins.title": "Insurer profitability",
  "bi.ins.lede": "Commission earned on each insurer's policies, set " +
    "against the claims it paid and the effort the office spent on it.",
  "bi.ins.col.rank": "Rank",
  "bi.ins.col.placed": "Premium placed",
  "bi.ins.col.commission": "Commission earned",
  "bi.ins.col.claims": "Claims paid",
  "bi.ins.col.ratio": "Claims against premium",
  "bi.ins.col.open": "Open claims",
  "bi.ins.col.effort": "Effort units",
  "bi.ins.col.per": "Commission per unit",
  "bi.ins.rank": "No. {n}",
  // Retention
  "bi.ret.title": "Retention",
  "bi.ret.lede": "Of the policy terms that ended in the last twelve " +
    "months, how many were renewed.",
  "bi.ret.col.renewed": "Renewed",
  "bi.ret.col.lapsed": "Lapsed",
  "bi.ret.col.rate": "Retention",
  "bi.ret.dueSoon": "{n} policies end in the next 90 days.",
  // Cash flow
  "bi.cash.title": "Cash flow by line",
  "bi.cash.lede": "Premium billed and collected, what is still " +
    "outstanding or past due, and the commission earned on it.",
  "bi.cash.col.billed": "Billed",
  "bi.cash.col.collected": "Collected",
  "bi.cash.col.outstanding": "Outstanding",
  "bi.cash.col.pastDue": "Past due",
  "bi.cash.col.commission": "Commission earned",
  "bi.cash.col.statement": "On October statements",
  "bi.cash.total": "All lines",
  "bi.cash.monthsTitle": "Premium collected, by month",
  "bi.cash.demo": "Demo: payments and payment links are simulated.",
  // Leads
  "bi.lead.title": "Lead scores",
  "bi.lead.lede": "Open leads ranked by a plain sample score out of " +
    "100. Each row shows the points behind it.",
  "bi.lead.col.prospect": "Prospect",
  "bi.lead.col.stage": "Stage",
  "bi.lead.col.expected": "Expected premium",
  "bi.lead.col.score": "Score",
  // Churn
  "bi.churn.title": "Renewal risk",
  "bi.churn.lede": "Policies that end in the next 90 days, ranked by a " +
    "plain sample score of what may make the client leave.",
  "bi.churn.col.policy": "Policy",
  "bi.churn.col.client": "Client",
  "bi.churn.col.ends": "Ends",
  "bi.churn.col.score": "Risk",
  "bi.churn.ends": "In {n} days",
  // Cross-sell
  "bi.cross.title": "Cross-sell",
  "bi.cross.lede": "Clients with motor cover and no medical cover, and " +
    "the reverse.",
  "bi.cross.col.client": "Client",
  "bi.cross.col.direction": "Opportunity",
  "bi.cross.col.cover": "Cover now",
  "bi.cross.col.note": "Note",
  "bi.cross.motor_to_medical": "Motor, no medical",
  "bi.cross.medical_to_motor": "Medical, no motor",
  "bi.cross.noteBare": "{n} vehicles not on a live motor policy",
  "bi.cross.noteBare1": "1 vehicle not on a live motor policy",
  "bi.cross.noteKids": "{n} children under 18 not covered",
  "bi.cross.noteKids1": "1 child under 18 not covered",
  "bi.cross.noteNone": "No further note",
  "bi.cross.empty": "No client fits this list today.",
  // Stages and sources
  "bi.stage.lead_intake": "Lead intake",
  "bi.stage.risk_assessment": "Risk assessment",
  "bi.stage.insurer_submission": "Insurer submission",
  "bi.stage.quote_comparison": "Quote comparison",
  "bi.stage.binding": "Binding",
  "bi.stage.issued": "Issued",
  "bi.band.high": "High",
  "bi.band.medium": "Medium",
  "bi.band.low": "Low",
  "bi.source.referral": "referral",
  "bi.source.walk_in": "walk-in",
  "bi.source.website": "website",
  "bi.source.campaign": "campaign",
  "bi.source.partner": "partner",
  "bi.source.renewal_inbound": "renewal enquiry",
  "bi.source.cold_call": "cold call",
  "bi.budget.none": "no budget given",
  "bi.budget.stated": "budget stated",
  "bi.budget.firm": "firm budget",
  // Explain drawer
  "bi.ex.scope": "Sample book of business and sample rules, worked out " +
    "from the demo data.",
  "bi.ex.rule.sample": "A sample rule set: plain points added up, not a " +
    "statistical model. It does not say what a client will do.",
  "bi.ex.rule.bps": "Ratios are worked in whole basis points, rounded " +
    "half up.",
  "bi.ex.cite": "Our own convention for this demo",
  "bi.ex.from.policies": "Policy records",
  "bi.ex.from.invoices": "Premium invoices",
  "bi.ex.from.payments": "Payments",
  "bi.ex.from.claims": "Claim records",
  "bi.ex.from.statements": "Commission records",
  "bi.ex.from.leads": "The lead's record",
  "bi.ex.from.messages": "Message timeline",
  "bi.ex.from.clients": "Client records",
  "bi.ex.mark": "Sample: AED amounts are fictional.",
  "bi.ex.left.vat": "Premium figures are net of VAT unless a line says " +
    "VAT is included.",
  "bi.ex.left.future": "Nothing is forecast: only what is in the book " +
    "today.",
  "bi.ex.left.offbook": "Anything not in the sample book is left out.",
  // Book explanations
  "bi.ex.inForce.title": "In-force premium",
  "bi.ex.inForce.summary": "The net premium of every policy in force " +
    "today, added up by line.",
  "bi.ex.inForce.rule": "A policy is in force when today is between its " +
    "start and end and it was not cancelled.",
  "bi.ex.inForce.step": "{line}: {n} policies",
  "bi.ex.inForce.total": "In-force premium",
  "bi.ex.growth.title": "Change against a year ago",
  "bi.ex.growth.summary": "In-force premium today set against the " +
    "premium in force a year ago.",
  "bi.ex.growth.rule": "Change = (now - a year ago) / a year ago, in " +
    "basis points.",
  "bi.ex.growth.now": "In force now",
  "bi.ex.growth.ago": "In force a year ago",
  "bi.ex.growth.less": "Less: a year ago",
  "bi.ex.growth.diff": "Difference",
  "bi.ex.growth.pct": "Change",
  "bi.ex.growth.base": "The change against a year ago is shown only " +
    "when the premium in force a year ago is at least a quarter of " +
    "today's. Below that, the new business written this year is shown " +
    "instead.",
  "bi.ex.new.title": "New business, last 12 months",
  "bi.ex.new.summary": "Net premium of the policies first written in " +
    "the last 12 months, renewals left out.",
  "bi.ex.new.rule": "A policy counts when its first term was issued " +
    "in the last 12 months and it renews no earlier policy.",
  "bi.ex.new.step": "{n} new policies written",
  "bi.ex.new.total": "New business",
  "bi.ex.new.why": "The year-ago book is too small to compare with, so " +
    "no change against a year ago is shown.",
  "bi.ex.month.title": "Written in {month}",
  "bi.ex.month.summary": "Net premium of the policy terms issued in " +
    "{month}.",
  "bi.ex.month.rule": "A term counts in the month it was issued.",
  "bi.ex.month.step": "{n} policy terms issued",
  "bi.ex.month.total": "Written premium",
  "bi.ex.share.title": "Share of the book: {name}",
  "bi.ex.share.summary": "This slice of the in-force premium against " +
    "the whole.",
  "bi.ex.share.slice": "This slice",
  "bi.ex.share.whole": "The whole book",
  // Insurer explanations
  "bi.ex.per.title": "Commission per effort unit: {name}",
  "bi.ex.per.summary": "Commission earned on this insurer's policies, " +
    "divided by the effort units the office spent on it.",
  "bi.ex.per.rule": "Effort units: {policy} for each policy term, " +
    "{endorsement} for each endorsement and {claim} for each claim.",
  "bi.ex.per.commission": "Commission earned",
  "bi.ex.per.units": "Effort units in all",
  "bi.ex.per.policies": "{n} policy terms",
  "bi.ex.per.endorsements": "{n} endorsements",
  "bi.ex.per.claims": "{n} claims",
  "bi.ex.per.ranked": "Ranked by commission per unit: no. {n} of {total}.",
  "bi.ex.ratio.title": "Claims against premium: {name}",
  "bi.ex.ratio.summary": "What the insurer paid on claims, as a share of " +
    "the premium placed with it.",
  "bi.ex.ratio.paid": "Claims paid",
  "bi.ex.ratio.placed": "Premium placed",
  // Retention explanations
  "bi.ex.ret.title": "Retention: {line}",
  "bi.ex.ret.summary": "Of the terms that ended in the last twelve " +
    "months, the share that were renewed.",
  "bi.ex.ret.rule": "Retention = renewed / (renewed + lapsed). A term " +
    "cancelled part way is not counted.",
  "bi.ex.ret.renewed": "Renewed terms",
  "bi.ex.ret.lapsed": "Lapsed terms",
  "bi.ex.ret.total": "Terms that ended",
  "bi.ex.ret.none": "No term ended in this line in the period.",
  // Cash explanations
  "bi.ex.cash.title": "{what}: {line}",
  "bi.ex.cash.billed": "Billed",
  "bi.ex.cash.collected": "Collected",
  "bi.ex.cash.outstanding": "Outstanding",
  "bi.ex.cash.pastDue": "Past due",
  "bi.ex.cash.commission": "Commission earned",
  "bi.ex.cash.statement": "Commission on October statements",
  "bi.ex.cash.summary.billed": "Premium and endorsement invoices for " +
    "the line, VAT included, less credit notes.",
  "bi.ex.cash.summary.collected": "Payments received on those " +
    "invoices, less credit notes applied.",
  "bi.ex.cash.summary.outstanding": "What is billed and not yet " +
    "collected.",
  "bi.ex.cash.summary.pastDue": "The unpaid part of invoices whose due " +
    "date has passed.",
  "bi.ex.cash.summary.commission": "Commission expected from insurers on " +
    "the line's terms and endorsements, net of give-backs.",
  "bi.ex.cash.summary.statement": "Commission lines the insurers' " +
    "October statements print for the line.",
  "bi.ex.cash.rule.credit": "A credit note counts as settled by itself.",
  "bi.ex.cash.rule.past": "An invoice is past due when its state is " +
    "overdue, or it is unpaid or part paid past its due day. On an " +
    "instalment plan only the missed instalments count. Home, Client " +
    "360 and the past due premiums page use the same rule.",
  "bi.ex.cash.step.billed": "Billed",
  "bi.ex.cash.step.less": "Less: collected",
  "bi.ex.cash.step.out": "Outstanding",
  "bi.ex.cash.invoices": "{n} invoices",
  "bi.ex.cash.payments": "{n} payments",
  // Score explanations
  "bi.ex.lead.title": "Lead score: {name}",
  "bi.ex.lead.summary": "Points for each factor of the lead, added up " +
    "to a score out of {max}.",
  "bi.ex.lead.band": "{high} and over is high, {medium} and over is " +
    "medium, below that is low.",
  "bi.ex.lead.total": "Lead score",
  "bi.ex.churn.title": "Renewal risk: {name}",
  "bi.ex.churn.summary": "Points for each warning sign on the policy " +
    "and its client, added up to a score out of {max}.",
  "bi.ex.churn.band": "{high} and over is high, {medium} and over is " +
    "medium, below that is low.",
  "bi.ex.churn.total": "Risk score",
  "bi.f.source": "Where the lead came from: {fact}",
  "bi.f.response": "First reply after {fact} hours",
  "bi.f.line": "Line and size of the expected premium: {fact}",
  "bi.f.size": "People or vehicles to cover: {fact}",
  "bi.f.existing": "Existing client with {fact} live policies",
  "bi.f.expiry.known": "Current cover ends in {fact} days",
  "bi.f.expiry.none": "Renewal date not known",
  "bi.f.documents": "Documents shared: {fact}",
  "bi.f.budget": "Budget: {fact}",
  "bi.f.pastdue": "An invoice of the client is past due",
  "bi.f.pastdue.none": "No invoice of the client is past due",
  "bi.f.claims": "Claims by the client in the last twelve months: {fact}",
  "bi.f.price": "Premium change at the last renewal: {fact} basis points",
  "bi.f.price.none": "No earlier term to compare with",
  "bi.f.contact": "Days since the last message or call: {fact}",
  "bi.f.contact.never": "No message or call on record",
  // Cross-sell explanation
  "bi.ex.cross.title": "Cross-sell: {name}",
  "bi.ex.cross.summary": "Why this client is on the list.",
  "bi.ex.cross.has": "Has live cover: {what}",
  "bi.ex.cross.lacks": "Has no live {what} cover",
  "bi.ex.cross.motor": "motor",
  "bi.ex.cross.medical": "medical",
  "bi.ex.cross.existing": "Annual premium of the cover now",
  "bi.ex.cross.rule": "A household member is reached through the " +
    "household head. A child is not offered motor cover.",
  "bi.ex.cross.bare": "Vehicles not on a live motor policy",
  "bi.ex.cross.kids": "Children under 18 without medical cover",
};

export type WordKey = keyof typeof EN;
type Vars = Readonly<Record<string, string | number>>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "bi.title": "المحفظة والتقييمات",
  "bi.badge": "تقييمات تجريبية",
  "bi.lede": "عرض تجريبي: الأرقام محسوبة من محفظة أعمال تجريبية. " +
    "التقييمات قواعد بسيطة تجريبية وليست نموذجاً إحصائياً، وكل رقم " +
    "يفتح طريقة حسابه.",
  "bi.outside": "لا يمكنك فتح هذه الصفحة.",
  "bi.why": "لماذا هذا الرقم",
  "bi.list.label": "القوائم خلف هذه الأرقام",
  "bi.list.clients": "العملاء وتغطيتهم",
  "bi.list.premiums": "فواتير الأقساط التأمينية",
  "bi.list.pastDue": "الفواتير المتأخرة",
  "bi.list.renewals": "المستحقة للتجديد",
  "bi.list.motor": "مطالبات المركبات",
  "bi.list.medical": "المطالبات الطبية",
  "bi.list.statements": "كشوف شركات التأمين",
  "bi.list.expected": "العمولة المتوقعة",
  "bi.list.quotations": "عروض الأسعار",
  "bi.none": "لا شيء",
  "bi.dash": "لا شيء بعد",
  "bi.viewLabel": "اختر عرضاً",
  "bi.tab.book": "محفظة الأعمال",
  "bi.tab.insurers": "شركات التأمين",
  "bi.tab.retention": "الاحتفاظ",
  "bi.tab.cash": "التدفق النقدي",
  "bi.tab.leads": "تقييم العملاء المحتملين",
  "bi.tab.churn": "مخاطر التجديد",
  "bi.tab.cross": "البيع المتقاطع",
  "bi.tile.inForce": "القسط السارية وثائقه",
  "bi.tile.growth": "مقارنة بالعام الماضي",
  "bi.tile.retention": "الاحتفاظ",
  "bi.tile.pastDue": "المتأخر السداد",
  "bi.tile.policies": "{n} وثيقة سارية",
  "bi.tile.growthSub": "{n} وثيقة قبل عام",
  "bi.tile.newBiz": "الأعمال الجديدة، آخر 12 شهراً",
  "bi.tile.newBizSub": "{n} وثيقة جديدة مكتتبة",
  "bi.tile.retentionSub": "{renewed} مجددة، {lapsed} منتهية",
  "bi.tile.pastDueSub": "{n} فاتورة",
  "bi.line.motor": "المركبات",
  "bi.line.medical_individual": "الطبي للأفراد والعائلات",
  "bi.line.medical_group": "الطبي الجماعي",
  "bi.line.home": "Home",
  "bi.line.medical": "الطبي",
  "bi.line.all": "كل الأنواع",
  "bi.col.month": "الشهر",
  "bi.col.line": "النوع",
  "bi.col.insurer": "شركة التأمين",
  "bi.col.policies": "الوثائق",
  "bi.col.premium": "القسط",
  "bi.col.share": "الحصة",
  "bi.book.growthTitle": "الوثائق المكتتبة والسارية، حسب الشهر",
  "bi.book.col.written": "المكتتب",
  "bi.book.col.mix": "جديدة ومجددة",
  "bi.book.col.inForce": "السارية في نهاية الشهر",
  "bi.book.mix": "{fresh} جديدة، {renewed} مجددة",
  "bi.book.byLine": "السارية حسب النوع",
  "bi.book.byInsurer": "السارية حسب شركة التأمين",
  "bi.book.thin": "تاريخ المحفظة التجريبية قصير، لذا فالتغير مقارنة " +
    "بالعام الماضي كبير. يُعرض كما حُسب.",
  "bi.ins.title": "ربحية شركات التأمين",
  "bi.ins.lede": "العمولة المكتسبة على وثائق كل شركة، مقابل المطالبات " +
    "التي دفعتها والجهد الذي بذله المكتب.",
  "bi.ins.col.rank": "الترتيب",
  "bi.ins.col.placed": "القسط المسند",
  "bi.ins.col.commission": "العمولة المكتسبة",
  "bi.ins.col.claims": "المطالبات المدفوعة",
  "bi.ins.col.ratio": "المطالبات إلى القسط",
  "bi.ins.col.open": "المطالبات المفتوحة",
  "bi.ins.col.effort": "وحدات الجهد",
  "bi.ins.col.per": "العمولة لكل وحدة",
  "bi.ins.rank": "رقم {n}",
  "bi.ret.title": "الاحتفاظ",
  "bi.ret.lede": "من فترات الوثائق التي انتهت في الاثني عشر شهراً " +
    "الماضية، كم منها جُدّد.",
  "bi.ret.col.renewed": "مجددة",
  "bi.ret.col.lapsed": "منتهية",
  "bi.ret.col.rate": "الاحتفاظ",
  "bi.ret.dueSoon": "{n} وثيقة تنتهي خلال 90 يوماً.",
  "bi.cash.title": "التدفق النقدي حسب النوع",
  "bi.cash.lede": "الأقساط المفوترة والمحصّلة، وما بقي مستحقاً أو " +
    "متأخراً، والعمولة المكتسبة عليها.",
  "bi.cash.col.billed": "المفوتر",
  "bi.cash.col.collected": "المحصّل",
  "bi.cash.col.outstanding": "المتبقي",
  "bi.cash.col.pastDue": "المتأخر",
  "bi.cash.col.commission": "العمولة المكتسبة",
  "bi.cash.col.statement": "في كشوف أكتوبر",
  "bi.cash.total": "كل الأنواع",
  "bi.cash.monthsTitle": "الأقساط المحصّلة، حسب الشهر",
  "bi.cash.demo": "عرض تجريبي: الدفعات وروابط الدفع محاكاة.",
  "bi.lead.title": "تقييم العملاء المحتملين",
  "bi.lead.lede": "العملاء المحتملون المفتوحون مرتبون بتقييم تجريبي " +
    "بسيط من 100. يعرض كل صف النقاط وراءه.",
  "bi.lead.col.prospect": "العميل المحتمل",
  "bi.lead.col.stage": "المرحلة",
  "bi.lead.col.expected": "القسط المتوقع",
  "bi.lead.col.score": "التقييم",
  "bi.churn.title": "مخاطر التجديد",
  "bi.churn.lede": "الوثائق التي تنتهي خلال 90 يوماً، مرتبة بتقييم " +
    "تجريبي بسيط لما قد يدفع العميل إلى المغادرة.",
  "bi.churn.col.policy": "الوثيقة",
  "bi.churn.col.client": "العميل",
  "bi.churn.col.ends": "تنتهي",
  "bi.churn.col.score": "المخاطرة",
  "bi.churn.ends": "بعد {n} يوماً",
  "bi.cross.title": "البيع المتقاطع",
  "bi.cross.lede": "عملاء لديهم تأمين مركبات بلا تأمين طبي، والعكس.",
  "bi.cross.col.client": "العميل",
  "bi.cross.col.direction": "الفرصة",
  "bi.cross.col.cover": "التأمين الحالي",
  "bi.cross.col.note": "ملاحظة",
  "bi.cross.motor_to_medical": "مركبات بلا طبي",
  "bi.cross.medical_to_motor": "طبي بلا مركبات",
  "bi.cross.noteBare": "{n} مركبة ليست على وثيقة مركبات سارية",
  "bi.cross.noteBare1": "مركبة واحدة ليست على وثيقة مركبات سارية",
  "bi.cross.noteKids": "{n} طفل دون 18 بلا تغطية",
  "bi.cross.noteKids1": "طفل واحد دون 18 بلا تغطية",
  "bi.cross.noteNone": "لا ملاحظة أخرى",
  "bi.cross.empty": "لا عميل يناسب هذه القائمة اليوم.",
  "bi.stage.lead_intake": "استقبال العميل المحتمل",
  "bi.stage.risk_assessment": "تقييم الخطر",
  "bi.stage.insurer_submission": "التقديم لشركة التأمين",
  "bi.stage.quote_comparison": "مقارنة العروض",
  "bi.stage.binding": "التثبيت",
  "bi.stage.issued": "الإصدار",
  "bi.band.high": "مرتفع",
  "bi.band.medium": "متوسط",
  "bi.band.low": "منخفض",
  "bi.source.referral": "توصية",
  "bi.source.walk_in": "زيارة مباشرة",
  "bi.source.website": "الموقع",
  "bi.source.campaign": "حملة",
  "bi.source.partner": "شريك",
  "bi.source.renewal_inbound": "استفسار تجديد",
  "bi.source.cold_call": "اتصال مبدئي",
  "bi.budget.none": "لم تُذكر ميزانية",
  "bi.budget.stated": "ميزانية مذكورة",
  "bi.budget.firm": "ميزانية مؤكدة",
  "bi.ex.scope": "محفظة أعمال تجريبية وقواعد تجريبية، محسوبة من " +
    "البيانات التجريبية.",
  "bi.ex.rule.sample": "مجموعة قواعد تجريبية: نقاط بسيطة تُجمع، وليست " +
    "نموذجاً إحصائياً. ولا تقول ما سيفعله العميل.",
  "bi.ex.rule.bps": "النسب تُحسب بنقاط أساس كاملة، وتُقرّب إلى الأعلى " +
    "عند المنتصف.",
  "bi.ex.cite": "اصطلاحنا الخاص لهذا العرض التجريبي",
  "bi.ex.from.policies": "سجلات الوثائق",
  "bi.ex.from.invoices": "فواتير الأقساط",
  "bi.ex.from.payments": "الدفعات",
  "bi.ex.from.claims": "سجلات المطالبات",
  "bi.ex.from.statements": "سجلات العمولات",
  "bi.ex.from.leads": "سجل العميل المحتمل",
  "bi.ex.from.messages": "سجل الرسائل",
  "bi.ex.from.clients": "سجلات العملاء",
  "bi.ex.mark": "تجريبي: مبالغ الدرهم خيالية.",
  "bi.ex.left.vat": "أرقام القسط دون ضريبة القيمة المضافة ما لم يذكر " +
    "السطر خلاف ذلك.",
  "bi.ex.left.future": "لا شيء متوقع: فقط ما في المحفظة اليوم.",
  "bi.ex.left.offbook": "كل ما ليس في المحفظة التجريبية مستبعد.",
  "bi.ex.inForce.title": "القسط السارية وثائقه",
  "bi.ex.inForce.summary": "صافي قسط كل وثيقة سارية اليوم، مجموعاً " +
    "حسب النوع.",
  "bi.ex.inForce.rule": "تكون الوثيقة سارية إذا وقع اليوم بين بدايتها " +
    "ونهايتها ولم تُلغَ.",
  "bi.ex.inForce.step": "{line}: {n} وثيقة",
  "bi.ex.inForce.total": "القسط السارية وثائقه",
  "bi.ex.growth.title": "التغير مقارنة بالعام الماضي",
  "bi.ex.growth.summary": "القسط السارية وثائقه اليوم مقابل القسط " +
    "السارية وثائقه قبل عام.",
  "bi.ex.growth.rule": "التغير = (الآن - قبل عام) / قبل عام، بنقاط " +
    "الأساس.",
  "bi.ex.growth.now": "السارية الآن",
  "bi.ex.growth.ago": "السارية قبل عام",
  "bi.ex.growth.less": "ناقص: قبل عام",
  "bi.ex.growth.diff": "الفرق",
  "bi.ex.growth.pct": "التغير",
  "bi.ex.growth.base": "لا يظهر التغير مقارنة بالعام الماضي إلا إذا " +
    "كان القسط السارية وثائقه قبل عام ربع قسط اليوم على الأقل. دون " +
    "ذلك يظهر الأعمال الجديدة المكتتبة هذا العام بدلاً منه.",
  "bi.ex.new.title": "الأعمال الجديدة، آخر 12 شهراً",
  "bi.ex.new.summary": "صافي قسط الوثائق المكتتبة لأول مرة في آخر " +
    "12 شهراً، دون التجديدات.",
  "bi.ex.new.rule": "تُحتسب الوثيقة إذا صدرت مدتها الأولى في آخر 12 " +
    "شهراً ولم تجدد وثيقة سابقة.",
  "bi.ex.new.step": "{n} وثيقة جديدة مكتتبة",
  "bi.ex.new.total": "الأعمال الجديدة",
  "bi.ex.new.why": "دفتر العام الماضي صغير جداً للمقارنة، لذا لا يظهر " +
    "تغير مقارنة بالعام الماضي.",
  "bi.ex.month.title": "المكتتب في {month}",
  "bi.ex.month.summary": "صافي قسط فترات الوثائق الصادرة في {month}.",
  "bi.ex.month.rule": "تُحتسب الفترة في الشهر الذي صدرت فيه.",
  "bi.ex.month.step": "{n} فترة وثيقة صادرة",
  "bi.ex.month.total": "القسط المكتتب",
  "bi.ex.share.title": "حصة من المحفظة: {name}",
  "bi.ex.share.summary": "هذه الشريحة من القسط السارية وثائقه مقابل " +
    "الكل.",
  "bi.ex.share.slice": "هذه الشريحة",
  "bi.ex.share.whole": "المحفظة كلها",
  "bi.ex.per.title": "العمولة لكل وحدة جهد: {name}",
  "bi.ex.per.summary": "العمولة المكتسبة على وثائق هذه الشركة مقسومة " +
    "على وحدات الجهد التي بذلها المكتب لها.",
  "bi.ex.per.rule": "وحدات الجهد: {policy} لكل فترة وثيقة، " +
    "و{endorsement} لكل ملحق، و{claim} لكل مطالبة.",
  "bi.ex.per.commission": "العمولة المكتسبة",
  "bi.ex.per.units": "وحدات الجهد كلها",
  "bi.ex.per.policies": "{n} فترة وثيقة",
  "bi.ex.per.endorsements": "{n} ملحق",
  "bi.ex.per.claims": "{n} مطالبة",
  "bi.ex.per.ranked": "الترتيب حسب العمولة لكل وحدة: رقم {n} من {total}.",
  "bi.ex.ratio.title": "المطالبات إلى القسط: {name}",
  "bi.ex.ratio.summary": "ما دفعته الشركة على المطالبات، نسبةً إلى " +
    "القسط المسند إليها.",
  "bi.ex.ratio.paid": "المطالبات المدفوعة",
  "bi.ex.ratio.placed": "القسط المسند",
  "bi.ex.ret.title": "الاحتفاظ: {line}",
  "bi.ex.ret.summary": "من الفترات التي انتهت في الاثني عشر شهراً " +
    "الماضية، حصة التي جُددت.",
  "bi.ex.ret.rule": "الاحتفاظ = المجددة / (المجددة + المنتهية). الفترة " +
    "الملغاة في منتصفها لا تُحتسب.",
  "bi.ex.ret.renewed": "الفترات المجددة",
  "bi.ex.ret.lapsed": "الفترات المنتهية",
  "bi.ex.ret.total": "الفترات التي انتهت",
  "bi.ex.ret.none": "لم تنتهِ أي فترة في هذا النوع خلال المدة.",
  "bi.ex.cash.title": "{what}: {line}",
  "bi.ex.cash.billed": "المفوتر",
  "bi.ex.cash.collected": "المحصّل",
  "bi.ex.cash.outstanding": "المتبقي",
  "bi.ex.cash.pastDue": "المتأخر",
  "bi.ex.cash.commission": "العمولة المكتسبة",
  "bi.ex.cash.statement": "العمولة في كشوف أكتوبر",
  "bi.ex.cash.summary.billed": "فواتير الأقساط والملاحق للنوع شاملةً " +
    "ضريبة القيمة المضافة، ناقص إشعارات الدائن.",
  "bi.ex.cash.summary.collected": "الدفعات المستلمة على تلك الفواتير، " +
    "ناقص إشعارات الدائن المطبقة.",
  "bi.ex.cash.summary.outstanding": "ما فُوتر ولم يُحصّل بعد.",
  "bi.ex.cash.summary.pastDue": "الجزء غير المدفوع من فواتير فات " +
    "موعد استحقاقها.",
  "bi.ex.cash.summary.commission": "العمولة المتوقعة من شركات التأمين " +
    "على فترات النوع وملاحقه، صافية من المردودات.",
  "bi.ex.cash.summary.statement": "سطور العمولة التي تطبعها كشوف " +
    "أكتوبر لشركات التأمين لهذا النوع.",
  "bi.ex.cash.rule.credit": "إشعار الدائن يُعد مسوّىً بنفسه.",
  "bi.ex.cash.rule.past": "تكون الفاتورة متأخرة إذا كانت حالتها " +
    "متأخرة، أو غير مدفوعة أو مدفوعة جزئياً بعد موعد استحقاقها. ومع " +
    "خطة أقساط تُحسب الأقساط الفائتة فقط. الصفحة الرئيسية وصفحة " +
    "العميل وصفحة الأقساط المتأخرة تستخدم القاعدة نفسها.",
  "bi.ex.cash.step.billed": "المفوتر",
  "bi.ex.cash.step.less": "ناقص: المحصّل",
  "bi.ex.cash.step.out": "المتبقي",
  "bi.ex.cash.invoices": "{n} فاتورة",
  "bi.ex.cash.payments": "{n} دفعة",
  "bi.ex.lead.title": "تقييم العميل المحتمل: {name}",
  "bi.ex.lead.summary": "نقاط كل عامل من عوامل العميل المحتمل، " +
    "تُجمع في تقييم من {max}.",
  "bi.ex.lead.band": "{high} فأكثر مرتفع، {medium} فأكثر متوسط، وما " +
    "دون ذلك منخفض.",
  "bi.ex.lead.total": "تقييم العميل المحتمل",
  "bi.ex.churn.title": "مخاطر التجديد: {name}",
  "bi.ex.churn.summary": "نقاط كل علامة تحذير على الوثيقة وعميلها، " +
    "تُجمع في تقييم من {max}.",
  "bi.ex.churn.band": "{high} فأكثر مرتفع، {medium} فأكثر متوسط، وما " +
    "دون ذلك منخفض.",
  "bi.ex.churn.total": "تقييم المخاطرة",
  "bi.f.source": "مصدر العميل المحتمل: {fact}",
  "bi.f.response": "أول رد بعد {fact} ساعة",
  "bi.f.line": "النوع وحجم القسط المتوقع: {fact}",
  "bi.f.size": "الأشخاص أو المركبات المطلوب تأمينها: {fact}",
  "bi.f.existing": "عميل حالي لديه {fact} وثيقة سارية",
  "bi.f.expiry.known": "ينتهي التأمين الحالي بعد {fact} يوماً",
  "bi.f.expiry.none": "موعد التجديد غير معروف",
  "bi.f.documents": "المستندات المشاركة: {fact}",
  "bi.f.budget": "الميزانية: {fact}",
  "bi.f.pastdue": "فاتورة للعميل متأخرة السداد",
  "bi.f.pastdue.none": "لا فاتورة للعميل متأخرة السداد",
  "bi.f.claims": "مطالبات العميل في الاثني عشر شهراً الماضية: {fact}",
  "bi.f.price": "تغير القسط عند آخر تجديد: {fact} نقطة أساس",
  "bi.f.price.none": "لا فترة سابقة للمقارنة",
  "bi.f.contact": "الأيام منذ آخر رسالة أو مكالمة: {fact}",
  "bi.f.contact.never": "لا رسالة ولا مكالمة مسجلة",
  "bi.ex.cross.title": "البيع المتقاطع: {name}",
  "bi.ex.cross.summary": "سبب وجود هذا العميل في القائمة.",
  "bi.ex.cross.has": "لديه تأمين ساري: {what}",
  "bi.ex.cross.lacks": "ليس لديه تأمين {what} ساري",
  "bi.ex.cross.motor": "مركبات",
  "bi.ex.cross.medical": "طبي",
  "bi.ex.cross.existing": "القسط السنوي للتأمين الحالي",
  "bi.ex.cross.rule": "يُتواصل مع فرد الأسرة عبر ربّ الأسرة. ولا يُعرض " +
    "تأمين المركبات على الطفل.",
  "bi.ex.cross.bare": "مركبات ليست على وثيقة مركبات سارية",
  "bi.ex.cross.kids": "أطفال دون 18 بلا تغطية طبية",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
