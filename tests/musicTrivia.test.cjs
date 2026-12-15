const assert = require('node:assert/strict');
const { test } = require('node:test');
const { initialTrivia, applyTriviaAction, triviaView, triviaHostView } = require('../lib/musicTrivia.ts');

function game() {
  let state = initialTrivia(), id = 0;
  const act = (action, host = true, secret = '') => {
    const result = applyTriviaAction(state, action, host, secret, () => 'id-' + ++id);
    state = result.next;
    return result.secret;
  };
  const host = type => act({ type });
  const join = name => act({ type: 'join', name }, false);
  const advance = () => act({ type: 'question', step: 1 });
  const submit = (secret, answers, round = state.round) => act({ type: 'submit', round, answers }, false, secret);
  const publish = () => { host('lock'); host('answers'); host('standings'); };
  return { act, host, join, advance, submit, publish, state: () => state };
}

test('phone and TV do not get the clips, answers, or other teams’ data before the reveal', () => {
  const g = game(), one = g.join('Table One'), two = g.join('Table Two');
  g.host('start');
  assert.deepEqual(g.state().rounds.map(round => round.questions.length), [10, 10, 10, 10, 1]);
  assert.equal(triviaView(g.state()).questions.length, 1);
  assert.equal(triviaView(g.state()).questions[0].parts[0].answer, undefined);
  g.submit(one, ['Queen']);
  assert.equal(triviaView(g.state(), two).team.answers, null);
  assert.equal(triviaView(g.state(), one).team.answers[0], 'Queen');
  assert.ok(!JSON.stringify(triviaView(g.state())).includes(one));
  assert.throws(() => g.host('lock'), /every question/);
  for (let i = 0; i < 9; i++) g.advance();
  g.act({ type: 'question', step: -1 });
  g.submit(one, ['Queen', 'Michael Jackson', 'Dolly', 'Outkast', 'Adele']);
  g.advance();
  g.publish();
  assert.equal(triviaView(g.state()).standings[0].points, 5);
  g.host('next');
  assert.equal(triviaHostView(g.state()).cue, 'Are You Gonna Be My Girl — Jet');
  assert.ok(!JSON.stringify(triviaView(g.state())).includes('Are You Gonna Be My Girl'));
});

test('a complete game supports revisions, manual scoring, lock, and cumulative numeric tiebreaks', () => {
  const g = game(), one = g.join('One'), two = g.join('Two');
  assert.throws(() => g.join(' one '), /taken/);
  assert.throws(() => g.act({ type: 'start' }, false, one), /before submitting/);
  g.host('start');
  for (let i = 0; i < 9; i++) g.advance();
  g.submit(one, ['Queen', 'Wrong']);
  g.submit(one, ['Queen', 'Michael J.']);
  g.submit(two, ['Queen', 'MJ']);
  g.host('lock');
  assert.throws(() => g.submit(one, ['Queen']), /no longer/);
  const [first] = triviaHostView(g.state()).review;
  assert.equal(first.answers[1], 'Michael J.');
  assert.equal(first.marks[1], false);
  g.act({ type: 'mark', teamId: first.id, part: 1, correct: true });
  g.host('answers');
  assert.equal(triviaView(g.state()).questions[1].parts[0].answer, 'Michael Jackson');
  g.host('standings');
  assert.equal(triviaView(g.state()).standings[1].rank, 1);
  for (let round = 1; round < 4; round++) {
    g.host('next');
    for (let i = 0; i < 9; i++) g.advance();
    if (round === 1) {
      g.submit(one, ['Are You Gonna Be My Girl', 'Jet']);
      g.submit(two, ['Are You Gonna Be My Girl', 'Jet']);
    }
    g.publish();
    assert.deepEqual(triviaView(g.state()).standings.map(team => team.points), round === 1 ? [2, 2] : [0, 0]);
  }
  g.host('next');
  assert.throws(() => g.submit(two, ['1975'], 3), /no longer/);
  g.submit(one, ['1985']);
  g.submit(two, ['1976']);
  g.publish(); g.host('next');
  assert.equal(g.state().phase, 'finished');
  assert.deepEqual(triviaView(g.state()).standings, [
    { name: 'Two', points: 4, rank: 1 }, { name: 'One', points: 4, rank: 2 },
  ]);
});

test('hosts see complete submitted answers for the current question only', () => {
  const g = game();
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 0);
  const one = g.join('One'), two = g.join('Two');
  g.host('start');
  g.submit(one, ['Queen']);
  g.submit(two, ['   ']);
  assert.equal(triviaHostView(g.state()).submittedCount, 2);
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 1);
  assert.equal('questionSubmittedCount' in triviaView(g.state(), one), false);

  g.advance();
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 0);
  g.submit(one, ['Queen', 'MJ']);
  g.submit(two, ['', 'Michael Jackson']);
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 2);

  for (let i = 2; i < 10; i++) g.advance();
  g.publish();
  g.host('next');
  g.advance();
  g.submit(one, ['Are You Gonna Be My Girl', 'Jet', 'September']);
  g.submit(two, ['', '', 'September', 'Earth, Wind & Fire']);
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 1);
  g.submit(two, ['', '', 'September', '']);
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 0);
});

test('each selectable game has a complete and distinct question packet', () => {
  const { TRIVIA_GAME_CHOICES, isTriviaPackId } = require('../lib/triviaGameChoices.ts');
  const firstQuestions = new Set();

  for (const { id } of TRIVIA_GAME_CHOICES) {
    assert.equal(isTriviaPackId(id), true);
    const state = initialTrivia(id);
    assert.deepEqual(state.rounds.map(round => round.questions.length), [10, 10, 10, 10, 1]);
    assert.equal(state.rounds[1].questions.filter(question => question.cue).length, 10);
    assert.match(state.rounds[4].questions[0].parts[0].answer, /^\d{4}$/);
    firstQuestions.add(state.rounds[0].questions[0].prompt);
  }

  assert.equal(firstQuestions.size, TRIVIA_GAME_CHOICES.length);
  assert.deepEqual(initialTrivia().rounds, initialTrivia('music-mix').rounds);
  assert.equal(isTriviaPackId('unknown'), false);
  assert.equal(isTriviaPackId(null), false);
});

test('each theme can run consecutive games at the same venue without repeating a question', () => {
  const { TRIVIA_GAME_CHOICES } = require('../lib/triviaGameChoices.ts');
  const { TRIVIA_ROTATION_BANKS } = require('../lib/triviaRotationBank.ts');
  const { rotateTrivia } = require('../lib/triviaRotation.ts');
  const keys = state => state.rounds.flatMap(round => round.questions.map(question => question.cue || question.prompt));

  for (const { id } of TRIVIA_GAME_CHOICES) {
    const original = initialTrivia(id);
    const history = [original.rounds];
    let previous = original;
    for (let game = 0; game < 5; game++) {
      const next = rotateTrivia(original, TRIVIA_ROTATION_BANKS[id], history);
      assert.deepEqual(next.rounds.map(round => round.questions.length), [10, 10, 10, 10, 1], id);
      assert.equal(next.rounds[1].questions.every(question => question.cue), true);
      assert.equal(new Set(keys(next)).size, 41, id);
      assert.deepEqual(keys(next).filter(key => keys(previous).includes(key)), [], id);
      assert.equal(next.rotationVenueLocked, true);
      history.unshift(next.rounds);
      previous = next;
    }
    // A different venue with no history can still draw the original questions.
    assert.deepEqual(keys(rotateTrivia(original, TRIVIA_ROTATION_BANKS[id], [])), keys(original), id);
  }
});

test('teams can join between rounds and during later questions until the game finishes', () => {
  const g = game();
  g.host('start');
  for (let i = 1; i < 10; i++) g.advance();
  g.host('lock');
  const late = g.join('Joined during review');
  assert.throws(() => g.submit(late, ['Queen']), /no longer accepting/);
  g.host('answers');
  g.join('Joined during answers');
  g.host('standings');
  g.join('Joined during standings');
  g.host('next');
  g.advance();
  const later = g.join('Joined in round two');
  g.submit(later, ['', '', 'September', 'Earth, Wind & Fire']);
  assert.equal(triviaView(g.state(), later).team.answers[2], 'September');
  assert.equal(triviaHostView(g.state()).questionSubmittedCount, 1);
  assert.equal(g.state().teams[3].sheets[0], undefined);
  assert.throws(() => applyTriviaAction({ ...g.state(), phase: 'finished' }, { type: 'join', name: 'Too late' }, false, '', () => 'unused'), /registration is closed/);
});

test('hosts control answer pages and start each round reveal on the first page', () => {
  const g = game(), team = g.join('Table One');
  g.host('start');
  assert.throws(() => g.act({ type: 'answer-page', step: 1 }), /during the reveal/);
  for (let i = 1; i < 10; i++) g.advance();
  g.host('lock');
  g.host('answers');
  assert.equal(triviaView(g.state()).answerPage, 0);
  assert.equal(triviaView(g.state()).answerPageSize, 4);
  assert.throws(() => g.act({ type: 'answer-page', step: 1 }, false, team), /before submitting/);
  g.act({ type: 'answer-page', step: 1 });
  g.act({ type: 'answer-page', step: 1 });
  assert.equal(triviaView(g.state()).answerPage, 2);
  assert.equal(triviaView(g.state(), team).questions.length, 10);
  assert.throws(() => g.act({ type: 'answer-page', step: 1 }), /page is unavailable/);
  g.act({ type: 'answer-page', step: -1 });
  assert.equal(triviaView(g.state()).answerPage, 1);
  g.host('standings');
  g.host('next');
  for (let i = 1; i < 10; i++) g.advance();
  g.host('lock');
  g.host('answers');
  assert.equal(triviaView(g.state()).answerPage, 0);
});

test('new games rotate 15-question rounds with a lyric round and a multiple-choice finale', () => {
  const { correct } = require('../lib/musicTrivia.ts');
  const { TRIVIA_GAME_CHOICES } = require('../lib/triviaGameChoices.ts');
  const { TRIVIA_ROTATION_BANKS } = require('../lib/triviaRotationBank.ts');
  const { TRIVIA_FINAL_BANKS, TRIVIA_FINAL_RESERVE } = require('../lib/triviaFinalBank.ts');
  const { rotateTrivia } = require('../lib/triviaRotation.ts');
  const keys = state => state.rounds.flatMap(round => round.questions.map(question => question.cue || question.prompt));
  for (const { id } of TRIVIA_GAME_CHOICES) {
    const original = initialTrivia(id);
    const bank = { ...TRIVIA_ROTATION_BANKS[id], final: [...TRIVIA_FINAL_BANKS[id], ...TRIVIA_FINAL_RESERVE] };
    let previous = original;
    const history = [];
    for (let index = 0; index < 5; index++) {
      const next = rotateTrivia(original, bank, history);
      assert.deepEqual(next.rounds.map(round => round.questions.length), [15, 15, 15, 15, 1], id);
      assert.equal(next.rounds[2].questions.filter(q => q.prompt.startsWith('Complete the lyric (')).length, 15, id);
      assert.equal(next.rounds[3].pointsPerAnswer, 2);
      assert.equal(next.rounds[3].questions.some(q => q.prompt.startsWith('Complete the lyric')), false, id);
      assert.equal(next.rounds.filter((_, round) => round !== 3).flatMap(round => round.questions).some(q => q.options), false, id);
      for (const q of next.rounds[3].questions) {
        assert.equal(new Set(q.options).size, 4, q.prompt);
        assert.deepEqual(q.options.filter(option => correct(q.parts[0], option)), [q.parts[0].answer], q.prompt);
      }
      const publicFinal = triviaView({ ...next, phase: 'open', round: 3 });
      assert.deepEqual(publicFinal.questions[0].options, next.rounds[3].questions[0].options);
      assert.equal(publicFinal.questions[0].parts[0].answer, undefined);
      if (index) assert.deepEqual(next.rounds[3].questions.filter(q => previous.rounds[3].questions.some(old => old.prompt === q.prompt)), [], id);
      assert.equal(next.rounds[0].questions.some(question => next.rounds[2].questions.includes(question)), false, id);
      assert.equal(next.speedBonus, 1);
      assert.equal(new Set(keys(next)).size, 61, id);
      if (index) assert.deepEqual(next.rounds[2].questions.filter(q => previous.rounds[2].questions.includes(q)), [], id);
      history.unshift(next.rounds);
      previous = next;
    }
  }
});

test('first complete correct submission earns speed and the final round doubles base points', () => {
  let state = { ...structuredClone(initialTrivia()), round: 3, phase: 'open', speedBonus: 1, releasedQuestion: 1 };
  state.rounds[3].pointsPerAnswer = 2;
  let id = 0;
  const action = (action, host = true, secret = '') => {
    const result = applyTriviaAction(state, action, host, secret, () => 'speed-' + ++id);
    state = result.next;
    return result.secret;
  };
  const one = action({ type: 'join', name: 'A' }, false);
  const two = action({ type: 'join', name: 'B' }, false);
  const send = (secret, answers) => action({ type: 'submit', round: 3, answers }, false, secret);
  send(one, ['wrong', 'Cleveland']);
  send(two, ['Fleetwood Mac', 'Cleveland']);
  send(one, ['Fleetwood Mac', 'Cleveland']); // Updating Q1 preserves Q2's priority.
  const leaderboard = () => triviaView({ ...state, phase: 'standings' }).standings;
  assert.deepEqual(leaderboard(), [
    { name: 'A', points: 5, speedPoints: 1, rank: 1 },
    { name: 'B', points: 5, speedPoints: 1, rank: 1 },
  ]);
  send(one, ['Fleetwood Mac', '']);
  assert.deepEqual(leaderboard(), [
    { name: 'B', points: 6, speedPoints: 2, rank: 1 },
    { name: 'A', points: 2, speedPoints: 0, rank: 2 },
  ]);
});

test('restarting clears the run and preserves its packet and scoring rules', () => {
  const original = structuredClone(initialTrivia('bar-favorites'));
  original.rounds[3].pointsPerAnswer = 2;
  const existing = {
    ...original, speedBonus: 1, run: 2, round: 3, question: 9, releasedQuestion: 9,
    phase: 'standings', answerPage: 2, submissionSequence: 18,
    teams: [{ id: 'table', name: 'Table', secret: 'old-token', sheets: { 3: ['answer'] }, overrides: {}, answerOrder: { 3: { 0: 1 } } }],
  };
  const { next } = applyTriviaAction(existing, { type: 'restart' }, true, '', () => 'unused');
  assert.equal(next.phase, 'lobby');
  assert.deepEqual([next.round, next.question, next.releasedQuestion, next.answerPage, next.submissionSequence], [0, 0, 0, 0, 0]);
  assert.equal(triviaView(next, 'old-token').team, null);
  assert.equal(triviaView(next).run, 3);
  assert.deepEqual(next.rounds, original.rounds);
  assert.equal(next.speedBonus, 1);
  assert.throws(() => applyTriviaAction(existing, { type: 'delete' }, false, 'old-token', () => 'unused'), /before submitting/);
  const deleted = applyTriviaAction(existing, { type: 'delete' }, true, '', () => 'unused').next;
  assert.equal(deleted.deleted, true);
  assert.deepEqual(deleted.rounds, original.rounds);
});

test('hosts can register and score paper teams, including their written tiebreaker', () => {
  const g = game();
  g.act({ type: 'add-paper-team', name: ' Paper Team ' });
  assert.throws(() => g.join('paper team'), /taken/);
  assert.throws(() => g.act({ type: 'add-paper-team', name: 'Untrusted' }, false), /before submitting/);
  const phone = g.join('Phone Team');
  g.host('start');
  assert.equal(triviaHostView(g.state()).paperTeamCount, 1);
  assert.equal(triviaHostView(g.state()).submittedCount, 0);
  for (let round = 0; round < 4; round++) {
    for (let i = 1; i < 10; i++) g.advance();
    if (round === 0) g.submit(phone, ['Queen']);
    g.host('lock');
    const paper = triviaHostView(g.state()).review.find(team => team.paper);
    assert.equal(paper.name, 'Paper Team');
    if (round === 0) g.act({ type: 'mark', teamId: paper.id, part: 0, correct: true });
    g.host('answers');
    g.host('standings');
    g.host('next');
  }
  g.submit(phone, ['1980']);
  g.host('lock');
  const paper = triviaHostView(g.state()).review.find(team => team.paper);
  assert.throws(() => g.act({ type: 'paper-tiebreaker', teamId: paper.id, year: '75' }), /four-digit/);
  g.act({ type: 'paper-tiebreaker', teamId: paper.id, year: '1976' });
  g.host('answers');
  g.host('standings');
  assert.deepEqual(triviaView(g.state()).standings.map(team => team.points), [0, 0]);
  g.host('next');
  assert.deepEqual(triviaView(g.state()).standings, [
    { name: 'Paper Team', points: 1, rank: 1 },
    { name: 'Phone Team', points: 1, rank: 2 },
  ]);
  assert.throws(() => g.act({ type: 'add-paper-team', name: 'Too late' }), /registration is closed/);
});
