'use client';

import { useState } from 'react';
import { isSongBlocked, normalizeSongText, type BlockedSong } from '@/lib/blockedSongs';

export default function BlockedSongsSettings({
  songs,
  onSave,
}: {
  songs: BlockedSong[];
  onSave: (songs: BlockedSong[]) => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function save(next: BlockedSong[]) {
    setSaving(true);
    setMessage('');
    try {
      await onSave(next);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update blocked songs. Try again.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={{ borderTop: '1px solid #334155', marginTop: 20, paddingTop: 18 }}>
      <strong>Blocked songs</strong>
      <p style={{ color: '#94a3b8', fontSize: 13 }}>
        Block new selections for this show using the song title and artist as they appear in your catalog.
        Songs already in the queue stay there.
      </p>
      <form onSubmit={async (event) => {
        event.preventDefault();
        const song = { title: title.trim(), artist: artist.trim() };
        if (!normalizeSongText(song.title) || !normalizeSongText(song.artist)) return;
        if (isSongBlocked(songs, song)) {
          setMessage('This song is already blocked.');
          return;
        }
        if (await save([...songs, song])) {
          setTitle('');
          setArtist('');
        }
      }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
          <label>Song title<input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required disabled={saving} /></label>
          <label>Artist<input value={artist} onChange={e => setArtist(e.target.value)} maxLength={200} required disabled={saving} /></label>
          <button type="submit" className="sv-btn sv-btn-secondary" disabled={saving || songs.length >= 100}>
            Block song
          </button>
        </div>
      </form>
      {songs.length > 0 && (
        <ul style={{ display: 'grid', gap: 8, listStyle: 'none', padding: 0 }}>
          {songs.map((song, index) => (
            <li key={JSON.stringify(song)} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span>{song.title} · {song.artist}</span>
              <button type="button" className="sv-btn sv-btn-secondary" disabled={saving}
                aria-label={`Unblock ${song.title} by ${song.artist}`}
                onClick={() => void save(songs.filter((_, i) => i !== index))}>
                Unblock
              </button>
            </li>
          ))}
        </ul>
      )}
      {songs.length >= 100 && <p>This show has reached its limit of 100 blocked songs.</p>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
