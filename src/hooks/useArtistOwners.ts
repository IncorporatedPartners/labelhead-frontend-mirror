/**
 * useArtistOwners — Batch-fetches which users own which artists for the current week.
 *
 * Returns a Map<artistDbId, OwnerInfo[]> so artist cards can look up their owners
 * without each card making its own query.
 */

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { getCurrentWeekId } from '../lib/constants';
import type { OwnerInfo } from '../components/artists/OwnerAvatarStack';

export interface ArtistOwnersMap {
  /** Map from artist DB id → list of owners */
  owners: Map<string, OwnerInfo[]>;
  /** Map from lowercase artist name → artist DB id (for card lookup) */
  nameToId: Map<string, string>;
  loading: boolean;
}

export function useArtistOwners(): ArtistOwnersMap {
  const [owners, setOwners] = useState<Map<string, OwnerInfo[]>>(new Map());
  const [nameToId, setNameToId] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const weekId = getCurrentWeekId();

        // 1. Get each label's latest active roster up to the current week.
        //    Mirrors the API's loadLatestActiveRosters: not restricted to a single
        //    week and applies no label-type filter, so human, bot (b071*), and
        //    ghost (a0c1*) labels all surface in owner stacks.
        const { data: rosterRows } = await supabase
          .from('rosters')
          .select('user_id, week_id, created_at, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
          .lte('week_id', weekId)
          .order('created_at', { ascending: false })
          .limit(2000);

        if (!rosterRows || rosterRows.length === 0) {
          setLoading(false);
          return;
        }

        // Keep only each user's most-recent roster (rows sorted newest-first)
        const latestByUser = new Map<string, (typeof rosterRows)[number]>();
        for (const row of rosterRows) {
          if (!latestByUser.has(row.user_id)) latestByUser.set(row.user_id, row);
        }
        const rosters = [...latestByUser.values()];

        // 2. Build artist→userIds map
        const artistToUserIds = new Map<string, Set<string>>();
        const allUserIds = new Set<string>();

        for (const roster of rosters) {
          const slots = [
            roster.artist_slot_1,
            roster.artist_slot_2,
            roster.artist_slot_3,
            roster.artist_slot_4,
            roster.artist_slot_5,
          ].filter(Boolean) as string[];

          for (const artistId of slots) {
            if (!artistToUserIds.has(artistId)) {
              artistToUserIds.set(artistId, new Set());
            }
            artistToUserIds.get(artistId)!.add(roster.user_id);
            allUserIds.add(roster.user_id);
          }
        }

        // 3. Batch-fetch all user profiles
        const userIds = [...allUserIds];
        const { data: usersData } = await supabase
          .from('users')
          .select('id, handle, display_name, avatar_url, tier')
          .in('id', userIds);

        const userById = new Map(
          (usersData || []).map(u => [u.id, {
            handle: u.handle,
            display_name: u.display_name,
            avatar_url: u.avatar_url,
            tier: u.tier,
          } as OwnerInfo])
        );

        // 4. Build final artist→OwnerInfo[] map
        const result = new Map<string, OwnerInfo[]>();
        for (const [artistId, userIdSet] of artistToUserIds) {
          const ownerList: OwnerInfo[] = [];
          for (const uid of userIdSet) {
            const owner = userById.get(uid);
            if (owner) ownerList.push(owner);
          }
          result.set(artistId, ownerList);
        }

        // 5. Build name→id lookup for the artists that have owners
        const artistIds = [...artistToUserIds.keys()];
        const { data: artistRows } = await supabase
          .from('artists')
          .select('id, name')
          .in('id', artistIds);

        const nameLookup = new Map<string, string>();
        for (const a of artistRows || []) {
          nameLookup.set(a.name.toLowerCase(), a.id);
        }

        setOwners(result);
        setNameToId(nameLookup);
      } catch (err) {
        console.error('[useArtistOwners] Error:', err);
      }
      setLoading(false);
    };

    fetchAll();
  }, []);

  return { owners, nameToId, loading };
}
