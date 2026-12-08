import type { ReactElement } from "react";
import type { ClientPageId } from "../broker-client/access";
import type { ClientView } from "../broker-client/scope";
import { Claims } from "./pages/Claims";
import { Documents } from "./pages/Documents";
import { Fleet } from "./pages/Fleet";
import { Members } from "./pages/Members";
import { Overview } from "./pages/Overview";
import { CompanyRequest } from "./pages/Request";
import { PropertyPage } from "./pages/Property";

type Page = (p: { v: ClientView }) => ReactElement | null;

/**
 * The pages a company contact gets in the client app. A page that is
 * not here (Payments, Messages, Quotes) is the shared client page: the
 * same invoices, pay step and accept step an individual uses, read
 * through the company's own view. Mounted by broker-client/
 * ClientPages.tsx for a company seat only.
 */
export const COMPANY_PAGES: Partial<Record<ClientPageId, Page>> = {
  home: Overview, members: Members, fleet: Fleet, claims: Claims,
  documents: Documents, request: CompanyRequest, property: PropertyPage,
};
