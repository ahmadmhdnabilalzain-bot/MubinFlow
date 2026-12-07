import type { WordKey } from "./words";

/**
 * The Arabic for the broker audit and consent page, key for key with
 * `EN` in `words.ts`. Same {placeholders}; no compliance claims.
 */
export const AR: Record<WordKey, string> = {
  "nav": "التدقيق والموافقة",
  "demo": "عرض تجريبي: إجابات الموافقة والمستندات وخطوات تسجيل الدخول " +
    "محاكاة ببيانات وهمية. لا يُرسل شيء إلى أحد.",
  "activity.title": "النشاط",
  "activity.lede": "أحدث السطور عن سجلات الوسيط.",
  "activity.search": "ابحث في النشاط",
  "activity.empty": "لم يُسجَّل أي شيء بعد في سجلات الوسيط.",
  "col.when": "الوقت",
  "col.what": "ما حدث",
  "col.client": "العميل",
  "col.by": "بواسطة",
  "kind.consent": "الموافقة",
  "kind.document": "مستند",
  "kind.audit": "تدقيق",
  "consent.title": "الموافقة",
  "consent.lede": "آخر إجابة لكل عميل بشأن التسويق وتسجيل المكالمات " +
    "ومشاركة البيانات. تغيير الرأي سطر جديد، والسطر القديم يبقى.",
  "consent.search": "ابحث عن العملاء",
  "consent.empty": "لا يوجد عملاء في السجل.",
  "form.label": "تسجيل إجابة موافقة",
  "form.client": "العميل",
  "form.purpose": "الغرض",
  "form.answer": "الإجابة",
  "form.given": "تم إعطاؤها",
  "form.withdrawn": "تم سحبها",
  "form.takenBy": "أُخذت عبر",
  "form.button": "سجّل الإجابة",
  "form.done.given": "تم التسجيل: {purpose} معطاة للعميل {client}.",
  "form.done.withdrawn": "تم التسجيل: {purpose} مسحوبة للعميل {client}.",
  "docs.title": "المستندات",
  "docs.lede": "النسخ المحفوظة لكل عميل. كل ملف هو عيّنة.",
  "docs.counted": "الحساب بتاريخ {today}. يُعدّ المستند \"ينتهي قريباً\" " +
    "عندما ينتهي خلال {days} يوماً.",
  "docs.search": "ابحث في المستندات",
  "docs.empty": "لا توجد مستندات في السجل.",
  "docs.onFile": "في السجل",
  "docs.expired": "منتهية",
  "docs.soon": "تنتهي قريباً",
  "docs.all": "الكل",
  "docs.document": "المستند",
  "docs.expires": "تاريخ الانتهاء",
  "docs.status": "الحالة",
  "docs.left.one": "{date} (يوم واحد)",
  "docs.left": "{date} ({n} يوماً)",
  "signin.title": "تسجيل الدخول",
  "signin.lede": "الخطوة الثانية عند تسجيل الدخول لكل مقعد في الوسيط.",
  "signin.rule": "عرض تجريبي: القاعدة معروضة هنا. شاشة تسجيل الدخول " +
    "نفسها لا تتغير من هذه الصفحة.",
  "signin.seat": "المقعد",
  "signin.step": "الخطوة الثانية",
  "signin.on": "مفعّلة",
  "signin.off": "متوقفة",
  "signin.empty": "لا توجد مقاعد.",
};
