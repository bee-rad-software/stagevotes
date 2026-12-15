'use client';

import { useEffect, useRef, useState } from 'react';
import type { triviaView } from '@/lib/musicTrivia';
import styles from './TriviaPlayer.module.css';

type Game = ReturnType<typeof triviaView> & { title: string };
type GameAction = (action: Record<string, unknown>) => Promise<boolean>;

function AnswerSheet({ data, draftKey, busy, error, send }: {
  data: Game; draftKey: string; busy: boolean; error: string; send: GameAction;
}) {
  const [draft, setDraft] = useState<string[]>(data.team?.answers ?? []);
  const [review, setReview] = useState<number | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (!saved) return;
      const values: unknown = JSON.parse(saved);
      if (Array.isArray(values) && values.every(value => typeof value === 'string')) {
        setDraft(values);
        setDirty(true);
      }
    } catch { /* The answer sheet still works without local storage. */ }
  }, [draftKey]);

  let total = 0;
  const questions = data.questions.map(question => {
    const start = total;
    total += question.parts.length;
    const complete = question.parts.every((_, index) => Boolean(draft[start + index]?.trim()));
    return { ...question, start, complete };
  });
  const answered = questions.filter(question => question.complete).length;

  const index = review ?? data.question;
  const question = questions[index];
  const saved = data.team?.answers;
  const hasAnswer = question.parts.some((_, part) => saved?.[question.start + part]?.trim());
  const submitted = !busy && !dirty && hasAnswer && question.parts.every((_, part) => {
    const position = question.start + part;
    return (draft[position] ?? '').trim() === (saved?.[position] ?? '');
  });

  function navigate(target: number) {
    if (questions[target]) setReview(target === data.question ? null : target);
  }

  function setAnswer(answerIndex: number, value: string) {
    setReview(index);
    const next = [...draft];
    next[answerIndex] = value;
    setDraft(next);
    setDirty(true);
    try { localStorage.setItem(draftKey, JSON.stringify(Array.from(next, answer => answer ?? ''))); } catch { /* Storage is optional. */ }
  }

  return <form className={styles.sheet} onSubmit={async event => {
    event.preventDefault();
    if (submitted || busy) return;
    if (await send({ type: 'submit', round: data.round, answers: Array.from({ length: total }, (_, index) => draft[index] ?? '') })) {
      if (index === data.question) setReview(null);
      setDirty(false);
      try { localStorage.removeItem(draftKey); } catch { /* Storage is optional. */ }
    }
  }}>
    <section className={styles.progress} aria-label="Round progress">
      <div><strong>{answered} of {questions.length} filled in</strong>
        {index !== data.question && <button type="button" onClick={() => navigate(data.question)}>Live · Q{data.question + 1} →</button>}
      </div>
      <nav className={styles.jump} aria-label="Available questions">
        {questions.map((item, number) => <button key={number} type="button" onClick={() => navigate(number)}
          aria-label={`Question ${number + 1}, ${item.complete ? 'filled in' : 'incomplete'}`}
          aria-current={number === index ? 'step' : undefined} data-complete={item.complete}>
          {number + 1}
        </button>)}
      </nav>
    </section>
    <fieldset key={index} className={styles.question} disabled={busy}
      onTouchStart={event => {
        const point = event.touches[0];
        touch.current = event.touches.length === 1 && !(event.target instanceof HTMLInputElement)
          ? { x: point.clientX, y: point.clientY } : null;
      }}
      onTouchEnd={event => {
        const start = touch.current;
        touch.current = null;
        if (!start) return;
        const point = event.changedTouches[0];
        const dx = point.clientX - start.x;
        if (Math.abs(dx) > Math.max(48, Math.abs(point.clientY - start.y) * 2)) {
          navigate(index + (dx < 0 ? 1 : -1));
        }
      }}>
      <legend><span>Question {index + 1} of {data.questionCount}</span>{question.prompt}</legend>
      {question.options ? question.options.map((option, optionIndex) => (
        <label key={option} className={styles.option} data-selected={draft[question.start] === option}>
          <input type="radio" name={`answer-${index}`} checked={draft[question.start] === option}
            onChange={() => setAnswer(question.start, option)} />
          <span><b>{String.fromCharCode(65 + optionIndex)}.</b>{option}</span>
        </label>
      )) : question.parts.map((part, partIndex) => (
        <label className={styles.field} key={partIndex}>{part.label}
          <input maxLength={100} value={draft[question.start + partIndex] ?? ''}
            onChange={event => setAnswer(question.start + partIndex, event.target.value)} />
        </label>
      ))}
    </fieldset>
    {questions.length > 1 && <nav className={styles.pager} aria-label="Change question">
      <button type="button" disabled={!index} onClick={() => navigate(index - 1)}>← Previous</button>
      <button type="button" disabled={index === questions.length - 1} onClick={() => navigate(index + 1)}>Next →</button>
    </nav>}
    <div className={styles.submitBar}>
      {error && <p className={styles.alert} role="alert">{error}</p>}
      <p role="status">{submitted ? 'Submitted. You can edit until the round locks.'
        : dirty ? 'Submit your changes before the round locks.' : 'Submit before the host locks the round.'}</p>
      <button type="submit" disabled={busy || submitted} data-submitted={submitted}>
        {busy ? 'Submitting…' : submitted ? 'Submitted' : hasAnswer ? 'Update answers' : 'Submit answers'}
      </button>
    </div>
  </form>;
}

export default function TriviaPlayer({ data, draftKey, busy, error, connectionError, send }: {
  data: Game; draftKey: string; busy: boolean; error: string; connectionError: string; send: GameAction;
}) {
  const [name, setName] = useState('');
  const { phase, round, team } = data;
  const joining = !team && phase !== 'finished';
  return <main className={styles.player}>
    <header className={styles.header}>
      <p className={styles.label}>StageVotes Music Trivia</p>
      <h1>{data.title}</h1>
      {team && <p className={styles.team}><span>Your team</span> {team.name}</p>}
    </header>
    {connectionError && <p className={styles.alert} role="alert">Connection interrupted. Reconnecting…</p>}
    {error && !(team && phase === 'open') && <p className={styles.alert} role="alert">{error}</p>}
    {joining && <form className={styles.panel} onSubmit={event => {
      event.preventDefault();
      void send({ type: 'join', name });
    }}>
      <h2>Join the game</h2>
      <p>Use one phone per team.</p>
      <label className={styles.field}>Team name
        <input maxLength={40} required value={name} disabled={busy} onChange={event => setName(event.target.value)} />
      </label>
      <button type="submit" disabled={busy || !name.trim()}>{busy ? 'Joining…' : 'Join team'}</button>
    </form>}
    {team && phase === 'lobby' && <section className={styles.panel} role="status">
      <h2>You’re in!</h2><p>Keep this page open. Your answer sheet appears when the host starts the game.</p>
    </section>}
    {!team && !joining && <p className={styles.panel}>Team registration is closed.</p>}
    {phase !== 'lobby' && <p className={styles.round}>{round === 4 ? 'Tiebreaker' : `Round ${round + 1} · ${data.roundTitle}`}</p>}
    {phase === 'open' && (data.pointsPerAnswer > 1 || data.speedBonus > 0) && <p className={styles.roundScoring}>
      {data.pointsPerAnswer > 1 && <strong>{data.pointsPerAnswer} points per correct answer. </strong>}
      {data.speedBonus > 0 && <>First correct submission per question earns +{data.speedBonus}. Submit as you go.</>}
    </p>}
    {team && phase === 'open' && <AnswerSheet key={round} data={data} draftKey={`${draftKey}:${round}:draft`} busy={busy} error={error} send={send} />}
    {phase === 'locked' && <section className={styles.panel} role="status">
      <h2>Round locked</h2>
      <p>{team ? team.answers ? 'Your submitted answers are in.' : 'No answer sheet was submitted for your team.' : 'The host is reviewing answers.'}</p>
    </section>}
    {phase === 'answers' && <section className={styles.panel}>
      <h2>Answer reveal</h2>
      <ol className={styles.reveal}>{data.questions.map((question, index) => <li key={index}>
        {question.prompt}<strong>{question.parts.map(part => part.answer).join(' · ')}</strong>
      </li>)}</ol>
    </section>}
    {(phase === 'standings' || phase === 'finished') && <section className={styles.panel}>
      <h2>{phase === 'finished' ? 'Final standings' : 'Round standings'}</h2>
      {data.standings.length ? <table className={styles.scores}>
        <thead><tr><th scope="col">Place</th><th scope="col">Team</th><th scope="col">Points</th></tr></thead>
        <tbody>{data.standings.map(row => <tr key={row.name} data-team={row.name === team?.name}>
          <td>{row.rank}</td><td>{row.name}{row.name === team?.name && <span>Your team</span>}</td>
          <td>{row.points}{Boolean(row.speedPoints) && <span>+{row.speedPoints} speed included</span>}</td>
        </tr>)}</tbody>
      </table> : <p>No teams joined this game.</p>}
    </section>}
  </main>;
}
