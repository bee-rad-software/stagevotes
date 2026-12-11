export const TRIVIA_GAME_CHOICES = [
  { id: 'music-mix', name: 'Music Mix', description: 'Pop, rock, country, and signature hits across decades.' },
  { id: '70s', name: '70s Hits', description: 'Disco, AM radio favorites, and classic rock albums.' },
  { id: '80s', name: '80s Hits', description: 'MTV-era pop, new wave, and arena rock.' },
  { id: '90s', name: '90s Hits', description: 'Alternative radio, pop, hip-hop, and R&B.' },
  { id: 'hair-bands', name: 'Hair Bands', description: 'Glam metal, arena anthems, and power ballads.' },
  { id: 'one-hit-wonders', name: 'One-Hit Wonders & Signature Hits', description: 'Breakout singles, cult favorites, and dance-floor staples.' },
  { id: 'country', name: 'Country', description: 'Nashville legends, ’90s country, and modern hits.' },
  { id: 'bar-favorites', name: 'Bar Favorites', description: 'Pub singalongs, jukebox staples, and karaoke crowd-pleasers.' },
] as const;

export type TriviaPackId = (typeof TRIVIA_GAME_CHOICES)[number]['id'];

export function isTriviaPackId(value: unknown): value is TriviaPackId {
  return TRIVIA_GAME_CHOICES.some(pack => pack.id === value);
}
