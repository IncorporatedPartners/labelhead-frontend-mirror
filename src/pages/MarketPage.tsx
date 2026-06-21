import React, { useState } from 'react';
import { useRoster } from '../context/RosterContext';
import { useAuth } from '../context/AuthContext';
import { type StaffId } from '../data/staffBriefing';
import { useStaffEntitlement } from '../hooks/useStaffEntitlement';
import { useRosterWindowHistory } from '../hooks/useRosterWindowHistory';
import type { SpecialistId } from '../data/staffPass';

import { Header } from '../components/Header';
import { HireModal } from '../components/market/HireModal';
import { StaffDetailModal } from '../components/market/StaffDetailModal';
import { StaffStorefront } from '../components/staff/StaffStorefront';
import { StaffHQ } from '../components/staff/StaffHQ';

export const MarketPage: React.FC = () => {
  const { profile } = useAuth();
  const { roster } = useRoster();
  const [hireModalStaff, setHireModalStaff] = useState<StaffId | null>(null);
  const [staffModalId, setStaffModalId] = useState<StaffId | null>(null);

  const entitlement = useStaffEntitlement();
  const { data: windowHistory, isLoading: whLoading, error: whError } = useRosterWindowHistory(
    entitlement.hasStaffPass ? roster?.id : null,
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg-base text-text-secondary">
      <Header />

      {entitlement.hasStaffPass ? (
        /* ── HQ state (subscribed) ─────────────────────────────── */
        <main className="flex-1 overflow-y-auto bg-bg-base">
          <StaffHQ
            windowHistory={windowHistory ?? null}
            windowHistoryLoading={whLoading}
            windowHistoryError={whError}
            onSpecialistClick={(id: SpecialistId) => setStaffModalId(id as StaffId)}
          />
        </main>
      ) : (
        /* ── Storefront state (free / no pass) ─────────────────── */
        <main className="flex-1 overflow-y-auto bg-bg-base">
          <StaffStorefront
            onGetStaffPass={() => setHireModalStaff('an')}
            onGetPressRoom={() => setHireModalStaff('pr')}
          />
        </main>
      )}

      {/* Hire modal — opened by Storefront CTA or HQ overflow actions */}
      {hireModalStaff && (
        <HireModal
          isOpen={true}
          staffId={hireModalStaff}
          onClose={() => setHireModalStaff(null)}
        />
      )}

      {/* Staff detail modal — opened by HQ specialist faces */}
      <StaffDetailModal
        isOpen={!!staffModalId}
        staffId={staffModalId}
        onClose={() => setStaffModalId(null)}
        onHire={(id) => {
          setStaffModalId(null);
          setHireModalStaff(id);
        }}
        userTier={profile?.tier}
      />
    </div>
  );
};
