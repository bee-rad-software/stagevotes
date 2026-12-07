'use client';

import { useCallback, useEffect, useState } from 'react';
import BlockedSongsSettings from './BlockedSongsSettings';
import type { BlockedSong } from '@/lib/blockedSongs';
import { supabase } from '@/lib/supabase';

async function venueSongs(venueId: string, songs?: BlockedSong[]): Promise<BlockedSong[]> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in to manage blocked songs.');
  const response = await fetch(`/api/account/venues/${venueId}/blocked-songs`, {
    method: songs ? 'PUT' : 'GET',
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    body: songs ? JSON.stringify(songs) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not manage blocked songs.');
  return data.songs;
}

export default function VenueBlockedSongs({ venueId }: { venueId: string }) {
  const [songs, setSongs] = useState<BlockedSong[] | null>(null);
  const [error, setError] = useState('');
  const search = useCallback(async (term: string, signal: AbortSignal): Promise<BlockedSong[]> => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Sign in to search the song catalog.');
    const response = await fetch(`/api/account/venues/${venueId}/blocked-songs/search?q=${encodeURIComponent(term)}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
      cache: 'no-store',
      signal,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not search the song catalog.');
    return data.songs;
  }, [venueId]);
  useEffect(() => {
    let active = true;
    venueSongs(venueId).then(list => { if (active) setSongs(list); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [venueId]);
  return (
    <div id="blocked-songs" style={{ scrollMarginTop: 24 }}>
      {error ? <p role="alert">{error}</p> : songs ? (
        <BlockedSongsSettings songs={songs} onSearch={search} onSave={async next => setSongs(await venueSongs(venueId, next))} />
      ) : <p>Loading blocked songs…</p>}
    </div>
  );
}
