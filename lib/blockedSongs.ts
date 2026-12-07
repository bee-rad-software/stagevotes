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
