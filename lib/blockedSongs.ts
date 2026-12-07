export type BlockedSong = { title: string; artist: string };

export const BLOCKED_SONG_MESSAGE = 'The host has blocked this song for tonight. Please choose another song.';

export function normalizeSongText(value: string | null | undefined) {
  return (value ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function isSongBlocked(
  blocked: readonly BlockedSong[] | null | undefined,
  song: { title?: string | null; artist?: string | null },
) {
  const title = normalizeSongText(song.title);
  const artist = normalizeSongText(song.artist);
  return blocked?.some(entry =>
    normalizeSongText(entry.title) === title && normalizeSongText(entry.artist) === artist
  ) ?? false;
}

export function parseBlockedSongs(value: unknown): BlockedSong[] {
  if (!Array.isArray(value)) throw new Error('Enter a list of blocked songs.');
  const songs: BlockedSong[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry?.title !== 'string' || typeof entry?.artist !== 'string' ||
        entry.title.length > 200 || entry.artist.length > 200) {
      throw new Error('Enter a title and artist for each blocked song.');
    }
    const title = normalizeSongText(entry.title);
    const artist = normalizeSongText(entry.artist);
    if (!title || !artist) throw new Error('Enter a title and artist for each blocked song.');
    const key = JSON.stringify([title, artist]);
    if (seen.has(key)) continue;
    seen.add(key);
    songs.push({ title: entry.title.trim(), artist: entry.artist.trim() });
  }
  return songs;
}
