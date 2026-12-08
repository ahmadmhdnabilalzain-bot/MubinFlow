import { useLocale } from "../i18n/LocaleProvider";

/**
 * The words of the client app and its invite. Arabic is parked by the
 * owner (broker edition): the Arabic reader gets the English line (the
 * project's existing fallback), so no Arabic is authored here.
 */
export const EN = {
  "app.name": "Client app",
  "nav.label": "Your account",
  "nav.home": "Home",
  "nav.cover": "My cover",
  "nav.claims": "Claims",
  "nav.payments": "Payments",
  "nav.documents": "Documents",
  "nav.messages": "Messages",
  "nav.profile": "Profile",
  "nav.signOut": "Sign out",
  "nav.overview": "Overview",
  "nav.members": "Group medical",
  "nav.fleet": "Fleet",
  "nav.property": "Property",
  "nav.invoices": "Invoices and payments",
  "demo.line": "Demo: this is a sample client app with fictional data.",
  "soon.line": "This page is coming next.",
  "home.title": "Welcome, {name}",
  "cover.title": "My cover",
  "claims.title": "Claims",
  "payments.title": "Payments",
  "documents.title": "Documents",
  "messages.title": "Messages",
  "profile.title": "Profile",
  "refused.title": "This page is not part of your account",
  "refused.text": "Your account opens only your own cover, claims, " +
    "payments, documents and messages.",
  "refused.home": "Back to Home",
  "invite.title": "Set up your app account",
  "invite.hello": "Hello {name}. Your broker has set up the client app " +
    "for you.",
  "invite.demo": "Demo: this link is simulated and nothing is sent.",
  "invite.step1": "Step 1 of 2: choose a password",
  "invite.password": "Password",
  "invite.again": "Type it again",
  "invite.next": "Next",
  "invite.short": "Use at least 8 characters.",
  "invite.different": "The two passwords are not the same.",
  "invite.nothingSaved": "Demo: the password is not saved anywhere.",
  "invite.step2": "Step 2 of 2: check your phone",
  "invite.codeHelp": "Enter the code from your phone. Demo: the code is " +
    "{code}.",
  "invite.code": "Code",
  "invite.wrongCode": "That code is not right.",
  "invite.finish": "Finish set-up",
  "invite.done": "Your account is ready.",
  "invite.signIn": "Sign in to the app",
  "invite.unknown": "This invite link is not valid.",
  "invite.unknownText": "Ask your broker to send a new invite.",
  "access.title": "Client app access",
  "access.lede": "Clients can use the app once they have paid. Send each " +
    "an invite; they set up sign-in from the link.",
  "access.col.client": "Client",
  "access.col.paid": "Paid",
  "access.col.invite": "Invite",
  "access.paid": "Paid",
  "access.notPaid": "Not paid yet",
  "access.send": "Send app invite",
  "access.sendFor": "Send app invite to {name}",
  "access.needPay": "Invite after the first premium is paid.",
  "access.overdue": "Premium overdue",
  "access.notYetLate": "Not offered yet. A premium is overdue; the " +
    "invite is offered once it is paid.",
  "access.notYet": "Not offered yet. The invite is offered once the " +
    "first premium is paid, in full or the first instalment.",
  "access.status.not-sent": "Not invited",
  "access.status.sent": "Invite sent on {date}. Waiting for the client " +
    "to open it.",
  "access.status.opened": "Opened. Waiting for the client to set up " +
    "sign-in.",
  "access.status.account-ready": "Account ready. Waiting for the " +
    "client's first sign-in.",
  "access.status.signed-in": "Signed in to the app",
  "access.status.expired": "Invite expired. Send it again.",
  "access.sendAgain": "Send again",
  "access.sendAgainFor": "Send app invite again to {name}",
  "access.openLink": "Open the invite link (demo)",
  "access.empty": "No clients yet.",
  "rel.head": "Main member", "rel.spouse": "Spouse", "rel.child": "Child",
  "rel.parent": "Parent",
  "signin.back": "Back to the start",
  "switch.view": "Switch view",
  "signin.head": "Clients",
  "signin.lede": "A client of the broker, signed in to the client app.",
  "signin.role": "Client",
  "signin.job": "Household head, motor and family medical cover",
  "signin.co.head": "Company contacts",
  "signin.co.lede": "A person at a company client of the broker, signed " +
    "in to the client app. Each sees their own company only.",
  "signin.co.role": "Company contact",
  "nav.hide": "Hide amounts",
  "fig.policies": "Policies in force",
  "fig.due": "Payments due",
  "fig.claims": "Open claims",
  "row.due": "due {date}",
  "row.sample": "SAMPLE - fictional",
  "row.fromYou": "from you",
  "row.fromHandler": "from your account handler",
} as const;

export type WordKey = keyof typeof EN;

export const sayIn = (_lang: "en" | "ar") =>
  (k: WordKey, vars?: Record<string, string | number>): string =>
    EN[k].replace(/\{(\w+)\}/g, (all, n: string) =>
      vars?.[n] === undefined ? all : String(vars[n]));

export const useSay = () => sayIn(useLocale().lang);
