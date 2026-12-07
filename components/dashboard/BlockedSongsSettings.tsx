'use client';

import { useEffect, useState } from 'react';
import { isSongBlocked, normalizeSongText, type BlockedSong } from '@/lib/blockedSongs';

export default function BlockedSongsSettings({
  songs,
  onSave,
  onSearch,
}: {
  songs: BlockedSong[];
  onSave: (songs: BlockedSong[]) => Promise<void>;
  onSearch: (term: string, signal: AbortSignal) => Promise<BlockedSong[]>;
}) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [query, setQuery] = useState('');
  const [searchResult, setSearchResult] = useState<{ term: string; songs?: BlockedSong[]; error?: string }>();
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      void onSearch(term, request.signal).then(matches => {
        if (!request.signal.aborted) setSearchResult({ term, songs: matches });
      }).catch(error => {
        if (!request.signal.aborted) setSearchResult({ term, error: error.message });
      });
    }, 250);
    return () => { clearTimeout(timer); request.abort(); };
  }, [onSearch, term]);

  const results = searchResult?.term === term ? searchResult : undefined;

  async function block(song: BlockedSong) {
    if (!normalizeSongText(song.title) || !normalizeSongText(song.artist)) return false;
    if (isSongBlocked(songs, song)) {
      setMessage('This song is already blocked.');
      return false;
    }
    if (!await save([...songs, song])) return false;
    setMessage(`Blocked ${song.title} by ${song.artist}.`);
    return true;
  }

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
        Search your catalog by title or artist to block a song at every show at this venue.
        Songs already in the queue stay there.
      </p>
      <label>
        Search songs
        <input type="search" value={query} onChange={e => {
          if (e.target.value.trim() !== term) setSearchResult(undefined);
          setQuery(e.target.value);
        }} placeholder="Song title or artist" maxLength={100} />
      </label>
      {term.length >= 2 && (
        <div aria-busy={!results}>
          {!results ? <p role="status">Searching songs…</p>
            : results.error ? <p role="alert">{results.error}</p>
            : !results.songs?.length ? <p role="status">No matching songs. Try another title or artist.</p>
            : <ul aria-label="Song search results" style={{ display: 'grid', gap: 8, listStyle: 'none', padding: 0 }}>
              {results.songs.map(song => {
                const blocked = isSongBlocked(songs, song);
                return (
                  <li key={JSON.stringify(song)} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span>{song.title} · {song.artist}</span>
                    <button type="button" className="sv-btn sv-btn-secondary" disabled={saving || blocked}
                      aria-label={`${blocked ? 'Already blocked:' : 'Block'} ${song.title} by ${song.artist}`}
                      onClick={() => void block(song)}>{blocked ? 'Blocked' : 'Block song'}</button>
                  </li>
                );
              })}
            </ul>}
        </div>
      )}
      <details>
        <summary>Enter a song manually</summary>
        <form onSubmit={async (event) => {
          event.preventDefault();
          const song = { title: title.trim(), artist: artist.trim() };
          if (await block(song)) {
            setTitle('');
            setArtist('');
          }
        }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
            <label>Song title<input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required disabled={saving} /></label>
            <label>Artist<input value={artist} onChange={e => setArtist(e.target.value)} maxLength={200} required disabled={saving} /></label>
            <button type="submit" className="sv-btn sv-btn-secondary" disabled={saving}>
              Block song
            </button>
          </div>
        </form>
      </details>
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
      {message && <p role="status">{message}</p>}
    </section>
  );
}
