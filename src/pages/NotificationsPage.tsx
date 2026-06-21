import React from 'react';
import { NotificationSettings } from '../components/competition/NotificationSettings';

/** Settings surface for the locked Signal / Verdict / Window taxonomy (T6). */
export const NotificationsPage: React.FC = () => (
  <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
    <NotificationSettings />
  </main>
);
