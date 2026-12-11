export type Question = { prompt: string; options?: string[]; parts: { label: string; answer: string; aliases?: string[] }[]; cue?: string };
type Round = { title: string; questions: Question[] };

const text = (prompt: string, answer: string, aliases?: string[]): Question => ({ prompt, parts: [{ label: 'Answer', answer, aliases }] });
const choice = (prompt: string, answer: string, options: string[]): Question => ({ ...text(prompt, answer), options });
const clip = (n: number, title: string, artist: string, artistAliases?: string[], titleAliases?: string[]): Question => ({
  prompt: `Clip ${n}: Name the song and the artist.`, cue: `${title} — ${artist}`,
  parts: [{ label: 'Song title', answer: title, aliases: titleAliases }, { label: 'Artist', answer: artist, aliases: artistAliases }],
});

export const PUB_TRIVIA: Round[] = [
  { title: 'Warm-up', questions: [
    text('Which band recorded “Bohemian Rhapsody”?', 'Queen'),
    text('Who released the album Thriller?', 'Michael Jackson', ['MJ']),
    text('Which country singer recorded “Jolene”?', 'Dolly Parton', ['Dolly']),
    text('Which duo recorded “Hey Ya!”?', 'OutKast'),
    text('Who sang “Rolling in the Deep”?', 'Adele'),
    text('Which singer released “Born in the U.S.A.” in 1984?', 'Bruce Springsteen', ['Springsteen']),
    text('Which British band recorded “Wonderwall”?', 'Oasis'),
    text('Who released the 2008 hit “Poker Face”?', 'Lady Gaga'),
    text('Which group recorded “No Scrubs”?', 'TLC'),
    text('Which country singer released the hit “Friends in Low Places” on the album No Fences?', 'Garth Brooks'),
  ] },
  { title: 'Name That Tune', questions: [
    clip(1, 'Are You Gonna Be My Girl', 'Jet'),
    clip(2, 'September', 'Earth, Wind & Fire', ['Earth Wind and Fire']),
    clip(3, 'Mr. Brightside', 'The Killers', ['Killers']),
    clip(4, 'Before He Cheats', 'Carrie Underwood'),
    clip(5, 'Since U Been Gone', 'Kelly Clarkson'),
    clip(6, 'Sweet Caroline', 'Neil Diamond'),
    clip(7, 'I Wanna Dance with Somebody (Who Loves Me)', 'Whitney Houston', [], ['I Wanna Dance with Somebody']),
    clip(8, 'Man! I Feel Like a Woman!', 'Shania Twain'),
    clip(9, 'Crazy in Love', 'Beyoncé featuring Jay-Z', ['Beyoncé', 'Beyoncé feat Jay-Z', 'Beyoncé and Jay-Z']),
    clip(10, 'Tennessee Whiskey', 'Chris Stapleton'),
  ] },
  { title: 'One-Hit Wonders & Signature Hits', questions: [
    choice('Who recorded “Take On Me”?', 'a-ha', ['a-ha', 'Toto', 'A Flock of Seagulls', 'Duran Duran']),
    choice('Who recorded “Come On Eileen”?', 'Dexys Midnight Runners', ['The Proclaimers', 'Dexys Midnight Runners', 'Soft Cell', 'The Knack']),
    choice('Who recorded “My Sharona”?', 'The Knack', ['The Cars', 'Cheap Trick', 'The Knack', 'The Romantics']),
    choice('Who recorded “Mambo No. 5 (A Little Bit of…)”?', 'Lou Bega', ['Ricky Martin', 'Lou Bega', 'Shaggy', 'Las Ketchup']),
    choice('Who recorded “Ice Ice Baby”?', 'Vanilla Ice', ['MC Hammer', 'Sir Mix-a-Lot', 'Snow', 'Vanilla Ice']),
    choice('Who recorded “Tubthumping”?', 'Chumbawamba', ['Blur', 'Chumbawamba', 'Smash Mouth', 'Sugar Ray']),
    choice('Which duo recorded the 1990s hit “Macarena”?', 'Los del Río', ['Los del Río', 'Los Lobos', 'Las Ketchup', 'Gipsy Kings']),
    choice('Who recorded the 1985 hit “Walking on Sunshine”?', 'Katrina and the Waves', ['The Bangles', 'The Go-Go’s', 'Katrina and the Waves', 'The B-52s']),
    choice('Which group recorded “Who Let the Dogs Out”?', 'Baha Men', ['Vengaboys', 'Hanson', 'Aqua', 'Baha Men']),
    choice('Which band recorded the 1997 hit “MMMBop”?', 'Hanson', ['Hanson', 'Backstreet Boys', '98 Degrees', 'All-4-One']),
  ] },
  { title: 'Music Mix', questions: [
    text('Which band released Rumours, the album that includes “Dreams”?', 'Fleetwood Mac'),
    text('Which city is home to the Rock & Roll Hall of Fame?', 'Cleveland', ['Cleveland Ohio', 'Cleveland OH']),
    text('Who wrote and originally recorded “I Will Always Love You”?', 'Dolly Parton', ['Dolly']),
    text('Which Swedish group recorded “Dancing Queen”?', 'ABBA'),
    text('What instrument is Yo-Yo Ma best known for playing?', 'Cello', ['Violoncello']),
    text('What was the name of Prince’s backing band on Purple Rain?', 'The Revolution', ['Revolution']),
    text('Which Tennessee city is home to the Grand Ole Opry?', 'Nashville'),
    text('Who played drums for the Beatles during their first appearance on The Ed Sullivan Show?', 'Ringo Starr', ['Ringo']),
    text('Which rapper released the soundtrack hit “Lose Yourself”?', 'Eminem', ['Marshall Mathers', 'Slim Shady']),
    text('Which band opened its 1987 album Appetite for Destruction with “Welcome to the Jungle”?', 'Guns N’ Roses', ['Guns and Roses', 'GNR']),
  ] },
  { title: 'Tiebreaker', questions: [text('What year was Queen’s “Bohemian Rhapsody” first released? Closest year wins among tied teams.', '1975')] },
];

type Team = { id: string; name: string; secret: string; sheets: Record<number, string[]>; overrides: Record<number, Record<number, boolean>> };
export type GameState = {
  round: number; question: number; releasedQuestion: number; phase: 'lobby' | 'open' | 'locked' | 'answers' | 'standings' | 'finished';
  teams: Team[]; rounds: Round[];
};
export const initialTrivia = (): GameState => ({ round: 0, question: 0, releasedQuestion: 0, phase: 'lobby', teams: [], rounds: PUB_TRIVIA });
export const parts = (round: Round) => round.questions.flatMap(q => q.parts);
const normalize = (s: string) => s.normalize('NFKD').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
type AnswerPart = Question['parts'][number];
export const correct = (part: AnswerPart, value = '') => !!normalize(value) && [part.answer, ...part.aliases || []].some(answer => normalize(value) === normalize(answer));
export const marks = (game: GameState, team: Team, index: number) => parts(game.rounds[index]).map(
  (part, i) => team.overrides[index]?.[i] ?? correct(part, team.sheets[index]?.[i]),
);
const fail = (message: string): never => { throw new Error(message); };

export function applyTriviaAction(game: GameState, action: Record<string, unknown>, host: boolean, teamSecret: string, uuid: () => string) {
  const next = structuredClone(game);
  const { phase, round, question } = game;
  const questions = game.rounds[round].questions;
  if (host) {
    switch (action.type) {
      case 'start':
        if (phase !== 'lobby') fail('The game has already started.');
        next.phase = 'open'; break;
      case 'question':
        if (phase !== 'open' || (action.step !== 1 && action.step !== -1)) fail('Questions can only be changed during an open round.');
        next.question = Math.min(questions.length - 1, Math.max(0, question + (action.step as number)));
        next.releasedQuestion = Math.max(game.releasedQuestion, next.question); break;
      case 'lock':
        if (phase !== 'open' || question !== questions.length - 1) fail('Show every question before locking the round.');
        next.phase = 'locked'; break;
      case 'reopen':
        if (phase !== 'locked') fail('Only a locked round can be reopened.');
        next.phase = 'open'; break;
      case 'mark': {
        const team = next.teams.find(t => t.id === action.teamId);
        const index = Number(action.part);
        if (phase !== 'locked' || round === game.rounds.length - 1 || !team || !Number.isInteger(index) ||
            index < 0 || index >= parts(game.rounds[round]).length || typeof action.correct !== 'boolean') fail('This answer cannot be changed.');
        const checked = team!;
        (checked.overrides[round] ??= {})[index] = action.correct as boolean;
        break;
      }
      case 'answers':
        if (phase !== 'locked') fail('Lock the round before revealing answers.');
        next.phase = 'answers'; break;
      case 'standings':
        if (phase !== 'answers') fail('Reveal the answers first.');
        next.phase = 'standings'; break;
      case 'next':
        if (phase !== 'standings') fail('Show standings before moving on.');
        if (round < game.rounds.length - 1) { next.round++; next.question = 0; next.releasedQuestion = 0; next.phase = 'open'; }
        else next.phase = 'finished';
        break;
      case 'finish':
        if (phase !== 'standings' || round < game.rounds.length - 2) fail('Finish the four scored rounds first.');
        next.phase = 'finished'; break;
      default: fail('Unknown host action.');
    }
    return { next };
  }
  if (action.type === 'join') {
    if (game.teams.some(t => t.secret === teamSecret)) fail('This phone has already joined a team.');
    if (!['lobby', 'open'].includes(phase) || round !== 0) fail('Team registration is closed.');
    if (typeof action.name !== 'string') fail('Enter a team name.');
    const name = (action.name as string).trim().replace(/\s+/g, ' ');
    if (!name || name.length > 40) fail('Enter a team name of up to 40 characters.');
    if (game.teams.length >= 40) fail('This game already has 40 teams.');
    if (game.teams.some(t => t.name.toLowerCase() === name.toLowerCase())) fail('That team name is taken.');
    const secret = uuid();
    next.teams.push({ id: uuid(), secret, name, sheets: {}, overrides: {} });
    return { next, secret };
  }
  const team = next.teams.find(t => t.secret === teamSecret);
  if (!team || action.type !== 'submit') return fail('Join your team on this phone before submitting.');
  if (phase !== 'open' || action.round !== round) fail('This round is no longer accepting answers.');
  if (!Array.isArray(action.answers)) return fail('Invalid answer sheet.');
  const submitted = action.answers;
  const released = questions.slice(0, game.releasedQuestion + 1).flatMap(q => q.parts).length;
  if (submitted.length > released || submitted.some(a => typeof a !== 'string' || a.length > 100)) fail('Invalid answer sheet.');
  team.sheets[round] = parts(game.rounds[round]).map((_, i) => submitted[i]?.trim() || '');
  return { next };
}

export function triviaView(game: GameState, secret = '') {
  const { round, question, phase } = game;
  const current = game.rounds[round];
  const team = secret ? game.teams.find(t => t.secret === secret) : undefined;
  const showAnswers = ['answers', 'standings', 'finished'].includes(phase);
  const showStandings = ['standings', 'finished'].includes(phase);
  const last = game.rounds.length - 1;
  const tieAnswer = Number(game.rounds[last].questions[0].parts[0].answer);
  const distance = (answer = '') => /^\d{4}$/.test(answer) ? Math.abs(Number(answer) - tieAnswer) : Infinity;
  const ranked = game.teams.map(t => ({
    name: t.name,
    points: game.rounds.slice(0, Math.min(round + 1, last)).reduce((sum, _, i) => sum + marks(game, t, i).filter(Boolean).length, 0),
    distance: round === last ? distance(t.sheets[last]?.[0]) : Infinity,
  })).sort((a, b) => b.points - a.points || a.distance - b.distance || a.name.localeCompare(b.name));
  return {
    round, question, phase, roundTitle: current.title, questionCount: current.questions.length, teamCount: game.teams.length,
    team: team ? { name: team.name, answers: team.sheets[round] || null } : null,
    questions: phase === 'lobby' ? [] : current.questions.slice(0, showAnswers ? undefined : game.releasedQuestion + 1).map(q => ({
      prompt: q.prompt, options: q.options,
      parts: q.parts.map(p => ({ label: p.label, answer: showAnswers ? p.answer : undefined })),
    })),
    standings: showStandings ? ranked.map(entry => ({
      name: entry.name, points: entry.points,
      rank: ranked.findIndex(other => other.points === entry.points && other.distance === entry.distance) + 1,
    })) : [],
  };
}

export function triviaHostView(game: GameState) {
  const questions = game.rounds[game.round].questions;
  const current = questions[game.question];
  const answerOffset = questions.slice(0, game.question).reduce((count, question) => count + question.parts.length, 0);
  const questionSubmittedCount = game.teams.filter(team =>
    current.parts.every((_, index) => Boolean(team.sheets[game.round]?.[answerOffset + index]?.trim())),
  ).length;

  return {
    ...triviaView(game),
    packet: game.rounds,
    cue: current.cue,
    questionSubmittedCount,
    review: game.phase === 'locked' ? game.teams.map(t => ({
      id: t.id, name: t.name, submitted: !!t.sheets[game.round],
      answers: t.sheets[game.round] || [], marks: marks(game, t, game.round),
    })) : [],
    answerKey: game.phase === 'locked' ? parts(game.rounds[game.round]).map(p => p.answer) : [],
    submittedCount: game.teams.filter(t => !!t.sheets[game.round]).length,
  };
}
