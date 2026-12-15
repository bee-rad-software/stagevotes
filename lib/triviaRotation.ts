import type { GameState, Question } from './musicTrivia';

type Round = GameState['rounds'][number];

export type RotationBank = {
  written: Question[];
  audio: Question[];
  tiebreakers: Question[];
  final?: { lyrics: Question[]; facts: Question[] };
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
  if (!bank.final && history.length === 0) return { ...state, rotationVenueLocked: true };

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
  const originalFinal = regular.at(-1)!;
  const opening = bank.final ? regular.slice(0, -1) : regular;
  const written = take([...opening.flatMap(round => round.questions.filter(question => !question.cue)), ...bank.written], 30);
  // Keep venue rotation within each difficulty pool for the scored game.
  const warmup = take([...opening[0].questions, ...bank.written.slice(0, 12)], 10);
  const warmupPool = new Set([...opening[0].questions, ...bank.written.slice(0, 12)].map(questionIdentity));
  const challenge = take([...opening[2].questions, ...bank.written.slice(12)]
    .filter(question => !warmupPool.has(questionIdentity(question))), 10);
  const final = bank.final ? {
    title: 'Final Round',
    pointsPerAnswer: 2,
    questions: [
      ...take(bank.final.facts, 5),
      ...take(originalFinal.questions, 3),
      ...take(bank.final.lyrics, 2),
    ],
  } : { title: 'Final Mix', questions: written.slice(20, 30) };
  const audio = take([...regular.flatMap(round => round.questions.filter(question => question.cue)), ...bank.audio], 10);
  const tiebreakers = take([...state.rounds[state.rounds.length - 1].questions, ...bank.tiebreakers], 1);
  return {
    ...state,
    rotationVenueLocked: true,
    ...(bank.final ? { speedBonus: 1 } : {}),
    rounds: [
      { title: 'Warm-up', questions: bank.final ? warmup : written.slice(0, 10) },
      { title: 'Name That Tune', questions: audio.map((question, index) => ({ ...question, prompt: `Clip ${index + 1}: Name the song and the artist.` })) },
      { title: opening[2].title, questions: bank.final ? challenge : written.slice(10, 20) },
      final,
      { title: 'Tiebreaker', questions: tiebreakers },
    ],
  };
}
