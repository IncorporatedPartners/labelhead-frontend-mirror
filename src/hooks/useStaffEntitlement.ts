/**
 * Staff entitlement — the SINGLE seam for Staff Pass / Press Room access.
 *
 * FE-05-R1 §1.1 (founder ruling): entitlement is a BACKEND-OWNED truth. The FE consumes it;
 * it must NEVER infer entitlement from the presence of per-`staff_id` subscription rows (the
 * legacy `staff_subscriptions` table). One pass (`hasStaffPass`) unlocks all four specialists
 * together (Jordan / Marcus / Market Intel / Trend Forecaster); Press Room (`hasPressRoom`) is
 * a separate $99 product.
 *
 * Wired to GET /api/me/entitlements (BE-17). Degrades to FREE on 401 / unauthenticated.
 */
import useSWR from 'swr';
import { fetchApi } from '../lib/api';

export interface StaffEntitlement {
  /** Unlocks all four Staff Pass specialists together. Backend truth, never FE-inferred. */
  hasStaffPass: boolean;
  /** Separate $99/mo Press Room product. Never unlocked by the Staff Pass. */
  hasPressRoom: boolean;
  /** True until the backend entitlement has resolved — render the free state, never flash paid. */
  loading: boolean;
}

const FREE: StaffEntitlement = { hasStaffPass: false, hasPressRoom: false, loading: false };

export const useStaffEntitlement = (): StaffEntitlement => {
  const { data, error, isLoading } = useSWR(
    '/api/me/entitlements',
    (url) => fetchApi<{ hasStaffPass: boolean; hasPressRoom: boolean }>(url),
    { revalidateOnFocus: false },
  );
  if (isLoading) return { hasStaffPass: false, hasPressRoom: false, loading: true };
  if (error || !data) return FREE;
  return { hasStaffPass: data.hasStaffPass, hasPressRoom: data.hasPressRoom, loading: false };
};
