import React from 'react';
import { useAdminAccess } from '../hooks/useNarrative';

/**
 * Blocks rendering of children unless GET /api/admin/access confirms admin.
 * This is the canonical frontend admin determination — does NOT rely on
 * client-side tier checks.
 */
export const AdminGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, state } = useAdminAccess();

  if (state === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-base">
        <div className="text-[12px] text-text-metadata">Checking access...</div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-base">
        <div className="text-center">
          <div className="text-[16px] font-[700] text-text-primary mb-2">Admin check failed</div>
          <div className="text-[12px] text-text-metadata">
            Could not verify admin access. Try refreshing.
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-base">
        <div className="text-center">
          <div className="text-[16px] font-[700] text-text-primary mb-2">Access Restricted</div>
          <div className="text-[12px] text-text-metadata">
            This page requires admin access.
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
