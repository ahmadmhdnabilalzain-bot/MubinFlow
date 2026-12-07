import { lazy, Suspense } from "react";
import { useDemo } from "../demo/state";
import { Skeleton } from "../ui/Skeleton";
import { tenantConfig } from "../tenant/tenant";
import { maySeeCard } from "./access";

/**
 * On the pay run's Review: commission from the month's statements, for
 * a broker company only. Nothing for any other company (the body is a
 * lazy chunk that is never fetched there), so the bank's pay run reads
 * exactly as before.
 */
const Body = lazy(() => import("./CardBody"));

export function CommissionCard() {
  const { state } = useDemo();
  if (tenantConfig().sector.profile !== "broker" || !maySeeCard(state)) {
    return null;
  }
  return <Suspense fallback={<Skeleton height="8rem" />}>
    <Body /></Suspense>;
}
