import useSWR from 'swr';
import { fetchApi } from '../lib/api';

/** Qualitative-only projection of a Scout report (BE §3B allowlist). */
export interface StaffBriefReadContent {
  headline?: string | null;
  summary?: string | null;
  bullCase?: string | null;
  riskCase?: string | null;
  rosterFit?: string | null;
  action?: 'sign' | 'watchlist' | 'pass' | 'monitor' | null;
  confidence?: 'low' | 'medium' | 'high' | null;
  signalTags?: string[];
  generatedAt?: string | null;
  sourceSnapshotAt?: string | null;
}

export interface StaffBriefRead {
  artistId: string;
  artistName: string | null;
  specialistId?: string | null;
  specialistName?: string | null;
  /** 'no_reads_yet' = placeholder slot; 'ready' = real read in `read`. */
  status: 'ready' | 'no_reads_yet' | string;
  generatedAt?: string | null;
  /** Populated when status === 'ready'. Nested qualitative-only projection. */
  read?: StaffBriefReadContent | null;
}

export interface StaffBriefResponse {
  entitled: boolean;
  status: 'ok' | 'empty' | 'locked' | string;
  reads: StaffBriefRead[];
  pagination?: { limit: number; offset: number; total: number; nextOffset: number | null };
}

export function useStaffBrief() {
  const { data, error, isLoading } = useSWR<StaffBriefResponse>(
    '/api/me/staff-brief',
    (url: string) => fetchApi<StaffBriefResponse>(url),
    { refreshInterval: 300_000 },
  );
  return { data, error, isLoading };
}
