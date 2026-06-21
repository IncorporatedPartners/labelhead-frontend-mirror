import { supabase } from './supabase';
import type { Artist } from '../types/database';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Ensures an artist exists in the Supabase `artists` table by name.
 * Lookups go directly to Supabase (RLS allows SELECT).
 * Inserts go through the server API (which uses service role to bypass RLS).
 * Returns the DB artist record or null with an error message.
 */
export async function ensureArtistInDB(
  name: string
): Promise<{ artist: Artist | null; error?: string }> {
  try {
    // 1. Look up by name (case-insensitive)
    const { data: existing, error: lookupError } = await supabase
      .from('artists')
      .select('*')
      .ilike('name', name)
      .limit(1);

    if (lookupError) {
      console.error('[ensureArtistInDB] Lookup error:', lookupError);
      return { artist: null, error: 'Failed to search for artist' };
    }

    if (existing && existing.length > 0) {
      return { artist: existing[0] as Artist };
    }

    // 2. Artist not in DB — create via server API (bypasses RLS)
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;

    if (!token) {
      return { artist: null, error: 'You must be signed in to sign an artist.' };
    }

    const res = await fetch(`${API_BASE_URL}/api/ensure-artist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: 'Request failed' }));
      console.error('[ensureArtistInDB] Server error:', errBody);

      // Retry lookup — another request may have inserted concurrently
      const { data: retry } = await supabase
        .from('artists')
        .select('*')
        .ilike('name', name)
        .limit(1);

      if (retry && retry.length > 0) {
        return { artist: retry[0] as Artist };
      }

      return {
        artist: null,
        error: `"${name}" could not be added to the artist pool. Please try again.`,
      };
    }

    const { artist } = await res.json();
    console.log('[ensureArtistInDB] Auto-created artist record:', name);
    return { artist: artist as Artist };
  } catch (err) {
    console.error('[ensureArtistInDB] Unexpected error:', err);
    return { artist: null, error: 'Something went wrong. Please try again.' };
  }
}
