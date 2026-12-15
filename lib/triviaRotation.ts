import type { GameState, Question } from './musicTrivia';

type Entry = [song: string, clue: string, answer: string, aliases?: string[]];

function lyrics(entries: Entry[]): Question[] {
  return entries.map(([song, clue, answer, aliases]) => ({
    prompt: `Complete the lyric (${song}): “${clue}”`,
    parts: [{ label: 'Missing word or phrase', answer, aliases }],
  }));
}

const TRIVIA_LYRIC_BANK = {
  easy: lyrics([
    ['Livin’ on a Prayer', 'Whoa, we’re halfway ___', 'there'],
    ['Don’t Stop Believin’', 'Livin’ in a ___ world', 'lonely'],
    ['Sweet Caroline', 'Good times never seemed so ___', 'good'],
    ['We Are the Champions', 'We are the champions, my ___', 'friends'],
    ['I Will Survive', 'At first I was afraid, I was ___', 'petrified'],
    ['Jolene', 'Please don’t take my ___', 'man'],
    ['Sweet Dreams (Are Made of This)', 'Sweet dreams are made of ___', 'this'],
    ['Take On Me', 'I’ll be gone in a day or ___', 'two', ['2']],
    ['Ice Ice Baby', 'Stop, collaborate and ___', 'listen'],
    ['Tubthumping', 'I get knocked down, but I get up ___', 'again'],
    ['Girls Just Want to Have Fun', 'Oh, girls just wanna have ___', 'fun'],
    ['I Want It That Way', 'Ain’t nothin’ but a ___ (first “Tell me why”)', 'heartache'],
    ['Wonderwall', 'You’re gonna be the one that ___ me', 'saves'],
    ['American Pie', 'Drove my Chevy to the ___', 'levee'],
    ['Smells Like Teen Spirit', 'With the lights out, it’s less ___', 'dangerous'],
    ['Friends in Low Places', 'Blame it all on my ___', 'roots'],
  ]),
  hard: lyrics([
    ['Bohemian Rhapsody', 'Scaramouche, Scaramouche, will you do the ___?', 'Fandango'],
    ['Hotel California', 'Warm smell of ___, rising up through the air', 'colitas'],
    ['Tiny Dancer', 'Blue jean baby, L.A. ___', 'lady'],
    ['Rocket Man', 'Mars ain’t the kind of place to raise your ___', 'kids'],
    ['Piano Man', 'And he’s talking with ___, who’s still in the Navy', 'Davy', ['Davey']],
    ['Africa', 'As sure as ___ rises like Olympus', 'Kilimanjaro', ['Mount Kilimanjaro']],
    ['Billie Jean', 'She was more like a beauty queen from a movie ___', 'scene'],
    ['9 to 5', 'Tumble outta bed and stumble to the ___', 'kitchen'],
    ['Bennie and the Jets', 'She’s got electric boots, a mohair ___', 'suit'],
    ['The Sound of Silence', 'People hearing without ___', 'listening'],
    ['Purple Rain', 'I never meant to cause you any ___ (first line)', 'sorrow'],
    ['No Scrubs', 'Hanging out the passenger side of his best friend’s ___', 'ride'],
    ['Kiss', 'You don’t have to watch ___ to have an attitude', 'Dynasty'],
    ['Semi-Charmed Life', 'I believe in the sand beneath my ___', 'toes'],
    ['A Thousand Miles', 'Making my way downtown, walking fast, faces ___', 'pass'],
    ['Man! I Feel Like a Woman!', 'The best thing about being a woman is the prerogative to have a little ___', 'fun'],
  ]),
};

type Round = GameState['rounds'][number];

export type RotationBank = {
  written: Question[];
  audio: Question[];
  tiebreakers: Question[];
  final?: Question[];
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
  const opening = bank.final ? regular.slice(0, -1) : regular;
  const written = take([...opening.flatMap(round => round.questions.filter(question => !question.cue)), ...bank.written], 30);
  const warmup = take([...opening[0].questions, ...bank.written.slice(0, 20)], 15);
  const easyLyrics = take(TRIVIA_LYRIC_BANK.easy, 8);
  const hardLyrics = take(TRIVIA_LYRIC_BANK.hard, 7);
  const lyricQuestions = easyLyrics.flatMap((question, index) =>
    hardLyrics[index] ? [question, hardLyrics[index]] : [question]);
  const final = bank.final ? {
    title: 'Final Round',
    pointsPerAnswer: 2,
    questions: take(bank.final, 15).map(question => {
      const options = [...question.options!];
      for (let index = options.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [options[index], options[other]] = [options[other], options[index]];
      }
      return { ...question, options };
    }),
  } : { title: 'Final Mix', questions: written.slice(20, 30) };
  const audio = take([...regular.flatMap(round => round.questions.filter(question => question.cue)), ...bank.audio], bank.final ? 15 : 10);
  const tiebreakers = take([...state.rounds[state.rounds.length - 1].questions, ...bank.tiebreakers], 1);
  return {
    ...state,
    rotationVenueLocked: true,
    ...(bank.final ? { speedBonus: 1 } : {}),
    rounds: [
      { title: 'Warm-up', questions: bank.final ? warmup : written.slice(0, 10) },
      { title: 'Name That Tune', questions: audio.map((question, index) => ({ ...question, prompt: `Clip ${index + 1}: Name the song and the artist.` })) },
      { title: bank.final ? 'Complete the Lyrics' : opening[2].title, questions: bank.final ? lyricQuestions : written.slice(10, 20) },
      final,
      { title: 'Tiebreaker', questions: tiebreakers },
    ],
  };
}
