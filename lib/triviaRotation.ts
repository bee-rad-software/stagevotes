import type { GameState, Question } from './musicTrivia';

type Round = GameState['rounds'][number];

export type RotationBank = {
  written: Question[];
  audio: Question[];
  tiebreakers: Question[];
};

function normalize(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
}

function questionIdentity(question: Question) {
  if (question.cue) return `clip:${question.parts.map(part => normalize(part.answer)).join(':')}`;
  return `prompt:${normalize(question.prompt)}`;
}

// History is newest first. Never-used questions sort ahead of the least recently used.
export function rotateTrivia(state: GameState, bank: RotationBank, history: Round[][]): GameState {
  if (history.length === 0) return { ...state, rotationVenueLocked: true };

  const lastUse = new Map<string, number>();
  history.forEach((packet, index) => packet.forEach(round => round.questions.forEach(question => {
    const key = questionIdentity(question);
    if (!lastUse.has(key)) lastUse.set(key, index);
  })));

  function take(questions: Question[], count: number) {
    const unique = new Map<string, Question>();
    for (const question of questions) {
      const key = questionIdentity(question);
      if (!unique.has(key)) unique.set(key, question);
    }
    return [...unique]
      .sort(([a], [b]) => (lastUse.get(b) ?? history.length) - (lastUse.get(a) ?? history.length))
      .slice(0, count)
      .map(([, question]) => question);
  }

  const regular = state.rounds.slice(0, -1);
  const written = take([...regular.flatMap(round => round.questions.filter(question => !question.cue)), ...bank.written], 30);
  const audio = take([...regular.flatMap(round => round.questions.filter(question => question.cue)), ...bank.audio], 10);
  const tiebreakers = take([...state.rounds[state.rounds.length - 1].questions, ...bank.tiebreakers], 1);
  return {
    ...state,
    rotationVenueLocked: true,
    rounds: [
      { title: 'Warm-up', questions: written.slice(0, 10) },
      { title: 'Name That Tune', questions: audio.map((question, index) => ({ ...question, prompt: `Clip ${index + 1}: Name the song and the artist.` })) },
      { title: 'Music Trivia', questions: written.slice(10, 20) },
      { title: 'Final Mix', questions: written.slice(20, 30) },
      { title: 'Tiebreaker', questions: tiebreakers },
    ],
  };
}
