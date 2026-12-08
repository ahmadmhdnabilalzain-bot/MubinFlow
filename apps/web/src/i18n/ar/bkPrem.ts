// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { bkPrem as en } from "../en/bkPrem";
import type { ArOf } from "../types";

export const bkPrem: ArOf<typeof en> = {
  demoNote: "تجريبي: روابط الدفع. روابط الدفع محاكاة: لا تؤدي إلى أي " +
    "مكان ولا يُخصم أي مبلغ. يدفع العملاء بالبطاقة أو المحفظة أو " +
    "بالأقساط.",
  title: "الأقساط",
  lede: "فواتير الأقساط لكل وثيقة، وما تم دفعه وما لا يزال مستحقاً.",
  pastDueTitle: "الأقساط المتأخرة",
  pastDueLede: "القاعدة: تكون الفاتورة متأخرة إذا كانت حالتها متأخرة، أو " +
    "غير مدفوعة أو مدفوعة جزئياً بعد موعد استحقاقها؛ ومع خطة أقساط تُحسب " +
    "الأقساط الفائتة فقط. تقرأ الصفحة الرئيسية والتحليلات وصفحة العميل " +
    "والتجديدات هذه القائمة نفسها.",
  cashTitle: "التدفق النقدي حسب فرع التأمين",
  cashPeriod: "حتى 27 أكتوبر 2026",
  cashNote: "أرقام تجريبية من سجل الوساطة النموذجي. النقد هو ما دفعه " +
    "العملاء على الفواتير؛ وإشعارات الدائن هي الأيام غير المستخدمة من " +
    "الوثائق الملغاة. سجلات الوسيط فقط.",
  colInvoice: "الفاتورة",
  colClient: "العميل",
  colPolicy: "الوثيقة",
  colLine: "الفرع",
  colKind: "النوع",
  colTotal: "الإجمالي",
  colPaid: "المدفوع",
  colOwed: "المستحق",
  colDue: "الاستحقاق",
  colStatus: "الحالة",
  colLate: "أيام التأخير",
  colBilled: "المفوتر",
  colCollected: "المحصّل",
  colCredited: "إشعارات الدائن",
  colOutstanding: "المتبقي",
  colNet: "صافي النقد",
  lineMotor: "المركبات",
  lineMedical: "الطبي",
  lineHome: "المنزل",
  lineProperty: "ممتلكات الشركات",
  kindPremium: "قسط",
  kindEndorsement: "ملحق",
  kindFee: "أتعاب الوساطة",
  stInvoiced: "مفوترة",
  stLinkSent: "أُرسل الرابط",
  stPaid: "مدفوعة",
  stPart: "مدفوعة جزئياً",
  stOverdue: "متأخرة",
  stCredited: "مُرصدة كدائن",
  stRefunded: "مستردة",
  segAll: "الكل",
  total: "الإجمالي",
  none: "لا شيء",
  noRows: "لا توجد فواتير مطابقة.",
  noPastDue: "لا شيء متأخر.",
  summaryOwed: "إجمالي المستحق",
  summaryPastDue: "المتأخر",
  summaryHeld: "قسط محتجز",
  heldNote: "القسط المحتجز هو مبلغ حُصّل عبر الإنترنت بينما تراجع شركة " +
    "التأمين إقرارًا صحيًا فيه إجابة بنعم. يتحول إلى فاتورة عند إصدار " +
    "شركة التأمين للوثيقة. وإذا رفضت شركة التأمين يُردّ كاملًا.",
  summaryCount: "الفواتير",
  receiptsTitle: "إيصالات من روابط الدفع",
  noReceipts: "لم يُدفع أي رابط دفع بعد.",
  makeLink: "إنشاء رابط دفع",
  linkMade: "تم إنشاء رابط الدفع.",
  paidBy: "الدفع عبر",
  payCard: "البطاقة",
  payWallet: "المحفظة",
  payInstalment: "الأقساط",
  recordPaid: "تسجيل الدفعة على الرابط",
  receiptRaised: "تم تسجيل الدفعة. صدر الإيصال {no}.",
  planTitle: "الأقساط",
  planOwn: "خطة أُنشئت في هذا العرض",
  planNew: "إنشاء {n} أقساط",
  instDue: "الاستحقاق {date}",
  instPaid: "مدفوع",
  instOpen: "مفتوح",
  linkFor: "رابط لـ {what}",
  linkWhole: "الرصيد",
  linkInst: "القسط {n}",
  back: "العودة إلى الأقساط",
  notFound: "هذه الفاتورة ليست في سجل الأقساط.",
  creditNotes: "إشعارات الدائن",
  creditNote: "إشعار الدائن {no}",
  openInvoice: "فتح الفاتورة {no}",
};

declare module "../types" {
  interface ArCatalogParts { bkPrem: typeof bkPrem }
}
