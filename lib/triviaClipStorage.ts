import { createHash } from 'node:crypto';
import type { GameState } from '@/lib/musicTrivia';

export const TRIVIA_CLIP_MAX_BYTES = 4 * 1024 * 1024;

const contentTypes: Record<string, string> = {
  mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', aac: 'audio/aac',
  ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', webm: 'audio/webm',
  aiff: 'audio/aiff', aif: 'audio/aiff',
};

export function triviaClipType(name: string) {
  const extension = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return extension && Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : null;
}

export function triviaClipKeys(state: GameState) {
  const keys = new Map<string, string>();
  state.rounds.forEach((round, ri) => round.questions.forEach((question, qi) => {
    if (!question.cue) return;
    // Identify the actual song and artist rather than borrowing audio from
    // whatever song used the same question number in another game.
    const identity = question.parts.map(part => part.answer.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase());
    keys.set(`${ri}:${qi}`, createHash('sha256').update(JSON.stringify(identity)).digest('hex'));
  }));
  return keys;
}
