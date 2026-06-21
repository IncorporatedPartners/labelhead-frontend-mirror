import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { fetchCurrentRoster, submitRosterChange } from '../lib/api';
import { buildRosterChangeBody, derivePickType, type PickType } from '../lib/rosterChangeContract';
import { runSwap } from '../lib/rosterFlow';
import { useAuth } from './AuthContext';
import { getCurrentWeekId, getNextLockTime, isRosterLocked } from '../lib/constants';
import type { Artist, Roster } from '../types/database';

interface RosterArtist extends Artist {
  slot: number;
}

interface RosterContextType {
  // State
  roster: Roster | null;
  rosterArtists: RosterArtist[];
  loading: boolean;
  error: string | null;
  isLocked: boolean;
  lockTime: Date;
  weekId: string;

  // Actions
  signArtist: (artist: Artist) => Promise<{ success: boolean; error?: string; batchPending?: boolean }>;
  removeArtist: (slot: number) => Promise<{ success: boolean; error?: string }>;
  removeArtistById: (artistId: string) => Promise<{ success: boolean; error?: string }>;
  /** Atomic swap — ONE §6.2 replace call (never drop+add). */
  replaceArtist: (
    replacedArtistId: string,
    artistId: string,
    pickType: PickType,
  ) => Promise<{ success: boolean; error?: string; batchPending?: boolean }>;
  refreshRoster: () => Promise<void>;
}

const RosterContext = createContext<RosterContextType | undefined>(undefined);

const slotArtistIds = (r: Roster): (string | null)[] => [
  r.artist_slot_1,
  r.artist_slot_2,
  r.artist_slot_3,
  r.artist_slot_4,
  r.artist_slot_5,
];

export const RosterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [roster, setRoster] = useState<Roster | null>(null);
  const [rosterArtists, setRosterArtists] = useState<RosterArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTime, setLockTime] = useState(getNextLockTime());
  // weekId is kept for display ("Cycle N") only — it no longer drives roster
  // resolution. The roster is a single persistent row resolved by the backend.
  const [weekId] = useState(getCurrentWeekId());

  /**
   * Fetch the persistent roster. Resolution is BACKEND-owned: GET /api/rosters/current
   * returns the user's single roster id (server get-or-creates an empty header — the
   * SPA never writes the rosters table). Slot CONTENTS are then read from the flat
   * artist_slot_* columns, which post-migration-024 are a trigger-maintained read-only
   * projection of roster_slots. Reads stay on the existing surface; only writes moved.
   */
  const fetchRoster = useCallback(async () => {
    if (!user) {
      setRoster(null);
      setRosterArtists([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // 1) Resolve the persistent roster id from the backend (no client header writes).
      const current = await fetchCurrentRoster();

      // 2) Read slot contents via the existing read surface (flat columns = projection).
      const { data: rosterData, error: rosterError } = await supabase
        .from('rosters')
        .select('*')
        .eq('id', current.rosterId)
        .single();

      if (rosterError || !rosterData) {
        console.error('[Roster] Failed to read resolved roster:', rosterError);
        setError('Failed to load roster');
        setLoading(false);
        return;
      }

      const typedRoster = rosterData as Roster;
      setRoster(typedRoster);
      setIsLocked(Boolean(current.isLocked) || typedRoster.is_locked || isRosterLocked());

      // 3) Hydrate the artist objects for the occupied slots.
      const slots = slotArtistIds(typedRoster);
      const artistIds = slots.filter(Boolean) as string[];

      if (artistIds.length > 0) {
        const { data: artistsData, error: artistsError } = await supabase
          .from('artists')
          .select('*')
          .in('id', artistIds);

        if (artistsError) {
          console.error('Error fetching artists:', artistsError);
          setRosterArtists([]);
        } else {
          const artists = artistsData as Artist[];
          const rosterWithSlots: RosterArtist[] = [];
          slots.forEach((slotId, index) => {
            if (slotId) {
              const artist = artists.find((a) => a.id === slotId);
              if (artist) rosterWithSlots.push({ ...artist, slot: index + 1 });
            }
          });
          setRosterArtists(rosterWithSlots);
        }
      } else {
        setRosterArtists([]);
      }
    } catch (err) {
      console.error('Error in fetchRoster:', err);
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Initialize roster — wait for auth to finish before fetching.
  useEffect(() => {
    if (authLoading) return;
    fetchRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // Failsafe: ensure loading resolves within 12 seconds (exceeds AuthContext's 10s).
  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoading((prev) => {
        if (prev) console.warn('[RosterContext] Loading failsafe triggered');
        return false;
      });
    }, 12000);
    return () => clearTimeout(timeout);
  }, []);

  // Update lock time every minute.
  useEffect(() => {
    const interval = setInterval(() => {
      setLockTime(getNextLockTime());
      setIsLocked((prev) => isRosterLocked() || prev);
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  /**
   * Sign an artist — AUTHORITATIVE, BLOCKING server write (§6.2). The backend owns
   * roster_slots + the ledger; the SPA derives the pick intent, awaits the write,
   * surfaces the server's error verbatim on failure, and re-fetches on success.
   * No direct roster-store writes; the server resolves the actual slot index.
   */
  const signArtist = async (
    artist: Artist,
  ): Promise<{ success: boolean; error?: string; batchPending?: boolean }> => {
    if (!user) return { success: false, error: 'Not authenticated' };
    if (isLocked) return { success: false, error: 'Roster is locked' };
    if (!roster) return { success: false, error: 'Roster not loaded. Try refreshing.' };

    const slots = slotArtistIds(roster);
    if (slots.includes(artist.id)) return { success: false, error: 'Artist already in roster' };

    // Fill core (slots 1–3) before flex (4–5), matching the backend's slot resolution.
    const pickType = derivePickType(slots);
    if (!pickType) return { success: false, error: 'Roster is full. Remove an artist first.' };

    try {
      const body = buildRosterChangeBody({ action: 'add', artistId: artist.id, pickType });
      const result = await submitRosterChange(roster.id, body);
      await fetchRoster();
      return { success: true, batchPending: result.batchPending };
    } catch (err) {
      console.error('[Sign] Roster change failed:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to sign artist' };
    }
  };

  /** Remove (drop) an artist by slot — authoritative, blocking server write (§6.2). */
  const removeArtist = async (slot: number): Promise<{ success: boolean; error?: string }> => {
    if (!user || !roster) return { success: false, error: 'Not authenticated' };
    if (isLocked) return { success: false, error: 'Roster is locked' };

    const artistId = slotArtistIds(roster)[slot - 1];
    if (!artistId) return { success: false, error: 'No artist in that slot' };

    try {
      const body = buildRosterChangeBody({ action: 'drop', artistId });
      await submitRosterChange(roster.id, body);
      await fetchRoster();
      return { success: true };
    } catch (err) {
      console.error('[Remove] Roster change failed:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to remove artist' };
    }
  };

  /** Remove an artist by ID (finds the slot automatically). */
  const removeArtistById = async (artistId: string): Promise<{ success: boolean; error?: string }> => {
    if (!user || !roster) return { success: false, error: 'Not authenticated' };
    if (isLocked) return { success: false, error: 'Roster is locked' };

    const slotIndex = slotArtistIds(roster).findIndex((s) => s === artistId);
    if (slotIndex === -1) return { success: false, error: 'Artist not on roster' };

    return removeArtist(slotIndex + 1);
  };

  /**
   * Replace one roster artist with another in a SINGLE §6.2 `replace` call — the
   * backend drops + signs in one transaction, so the roster can never half-commit.
   * Re-reads from the server on EVERY outcome (success or 4xx) so the UI is always
   * consistent with the server — no stranded optimistic state.
   */
  const replaceArtist = async (
    replacedArtistId: string,
    artistId: string,
    pickType: PickType,
  ): Promise<{ success: boolean; error?: string; batchPending?: boolean }> => {
    if (!user || !roster) return { success: false, error: 'Not authenticated' };
    if (isLocked) return { success: false, error: 'Roster is locked' };
    const result = await runSwap(submitRosterChange, { rosterId: roster.id, replacedArtistId, artistId, pickType });
    await fetchRoster(); // re-sync to authoritative server state regardless of outcome
    return result;
  };

  // Refresh roster
  const refreshRoster = async () => {
    await fetchRoster();
  };

  const value: RosterContextType = {
    roster,
    rosterArtists,
    loading,
    error,
    isLocked,
    lockTime,
    weekId,
    signArtist,
    removeArtist,
    removeArtistById,
    replaceArtist,
    refreshRoster,
  };

  return <RosterContext.Provider value={value}>{children}</RosterContext.Provider>;
};

export const useRoster = () => {
  const context = useContext(RosterContext);
  if (!context) {
    throw new Error('useRoster must be used within a RosterProvider');
  }
  return context;
};
