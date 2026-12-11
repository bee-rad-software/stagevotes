'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import TriviaAudio from '@/components/trivia/TriviaAudio';
import { supabase } from '@/lib/supabase';
import type { triviaHostView, triviaView } from '@/lib/musicTrivia';
import styles from '../../trivia.module.css';

type Public = ReturnType<typeof triviaView>;
type Host = ReturnType<typeof triviaHostView>;
type State = Public & Partial<Host> & { title: string; revision: number };
type Action = Record<string, unknown>;

function Button({ children, onClick, disabled = false, primary = false }: { children: ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean }) {
  return <button type="button" className={primary ? 'sv-btn sv-btn-primary' : 'sv-btn sv-btn-secondary'} onClick={onClick} disabled={disabled}>{children}</button>;
}

function Standings({ data }: { data: Public['standings'] }) {
  return <table className={styles.table}><thead><tr><th>Place</th><th>Team</th><th>Points</th></tr></thead>
    <tbody>{data.map(row => <tr key={row.name}><td>{row.rank}</td><td>{row.name}</td><td>{row.points}</td></tr>)}</tbody>
  </table>;
}

function AnswerSheet({ data, submit, busy, draftKey }: {
  data: State; submit: (answers: string[]) => Promise<boolean>; busy: boolean; draftKey: string;
}) {
  const [draft, setDraft] = useState<string[]>(data.team?.answers || []);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const values = JSON.parse(saved);
        if (Array.isArray(values) && values.every(x => typeof x === 'string')) { setDraft(values); setDirty(true); }
      }
    } catch { /* Private browsing may block storage. */ }
  }, [draftKey]);
  const total = data.questions.reduce((n, q) => n + q.parts.length, 0);
  function setAnswer(index: number, value: string) {
    const next = [...draft]; next[index] = value;
    setDraft(next); setDirty(true);
    try { localStorage.setItem(draftKey, JSON.stringify(Array.from(next, x => x || ''))); } catch { /* Storage is optional. */ }
  }
  const open = data.phase === 'open';
  let offset = 0;
  return <form className={styles.card} onSubmit={async e => {
    e.preventDefault();
    if (await submit(Array.from({ length: total }, (_, i) => draft[i] || ''))) {
      setDirty(false);
      try { localStorage.removeItem(draftKey); } catch { /* Storage is optional. */ }
    }
  }}>
    <h2>{data.team?.name}’s answer sheet</h2>
    {data.questions.map((q, i) => {
      const start = offset;
      offset += q.parts.length;
      return <fieldset className={styles.question} disabled={!open || busy} key={i}>
        <legend>{i + 1}. {q.prompt}</legend>
        {q.options
          ? q.options.map(option => <label className={styles.choice} key={option}>
              <input type="radio" name={`answer-${start}`} checked={draft[start] === option}
                onChange={() => setAnswer(start, option)} /> {option}
            </label>)
          : q.parts.map((part, j) => <label key={j}>{part.label}
              <input maxLength={100} value={draft[start + j] || ''} onChange={e => setAnswer(start + j, e.target.value)} />
            </label>)}
      </fieldset>;
    })}
    <p role="status">{open
      ? dirty ? 'Changes on this phone haven’t been submitted.' : data.team?.answers ? 'Answer sheet submitted. You can still edit it.' : 'Submit before the host locks this round.'
      : data.team?.answers ? 'Round locked. Your submitted sheet is counted.' : 'Round locked. No answer sheet was submitted.'}</p>
    {open && <button type="submit" className="sv-btn sv-btn-primary" disabled={busy}>
      {data.team?.answers ? 'Update submitted answers' : 'Submit answer sheet'}
    </button>}
  </form>;
}

export default function TriviaGame() {
  const { gameId, view } = useParams<{ gameId: string; view: string }>();
  const host = view === 'host', tv = view === 'tv';
  const [data, setData] = useState<State | null>(null);
  const [joinUrl, setJoinUrl] = useState('');
  const [teamName, setTeamName] = useState('');
  const [error, setError] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [print, setPrint] = useState(false);
  const secret = useRef('');
  const inFlight = useRef(false);
  const key = `sv-trivia-team:${gameId}`;
  const playerUrl = `/trivia/${gameId}/play`;
  const call = useCallback(async (action?: Action, signal?: AbortSignal) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (host) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw Error('Sign in with your StageVotes host account.');
      headers.Authorization = `Bearer ${session.access_token}`;
    } else if (!tv && secret.current) headers['x-trivia-team'] = secret.current;
    const response = await fetch(`/api/trivia/${gameId}${host ? '?host=1' : ''}`, {
      method: action ? 'POST' : 'GET', body: action ? JSON.stringify(action) : undefined,
      headers, cache: 'no-store', signal,
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || 'Could not reach the trivia game.');
    if (signal?.aborted) return;
    if (result.secret) {
      secret.current = result.secret;
      try { localStorage.setItem(key, result.secret); } catch { /* Keep the team active in this tab. */ }
    }
    setData(old => !old || result.revision >= old.revision ? result : old);
    setConnectionError('');
  }, [gameId, host, tv, key]);

  useEffect(() => {
    if (!host && !tv && view !== 'play') return;
    setJoinUrl(window.location.origin + playerUrl);
    try { secret.current = !host && !tv ? localStorage.getItem(key) || '' : ''; } catch { secret.current = ''; }
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try { if (!inFlight.current) await call(undefined, controller.signal); }
      catch (e) { if (!controller.signal.aborted) setConnectionError((e as Error).message); }
      if (!controller.signal.aborted) timer = setTimeout(poll, 2000);
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [call, playerUrl, key, host, tv, view]);

  async function send(action: Action) {
    if (inFlight.current) return false;
    inFlight.current = true; setBusy(true); setError('');
    try { await call(action); return true; }
    catch (e) { setError((e as Error).message); return false; }
    finally { inFlight.current = false; setBusy(false); }
  }

  if (!host && !tv && view !== 'play') return <main className={styles.wrap}>Trivia page not found.</main>;
  if (!data) return <main className={styles.wrap}><p role="status">{connectionError || 'Loading music trivia…'}</p>{host && <Link href="/login">Host sign-in</Link>}</main>;
  const { phase, round, question } = data;
  const liveQuestion = data.questions[question];
  const isTie = round === 4;
  const phaseLabel = {
    lobby: 'Team check-in', open: 'Round open', locked: 'Submissions locked',
    answers: 'Answers revealed', standings: 'Standings revealed', finished: 'Game complete',
  }[phase];
  const standings = phase === 'standings' || phase === 'finished';
  const audioCues = host ? (data.packet ?? []).flatMap((r, ri) => r.questions.flatMap((q, qi) =>
    q.cue ? [{ id: `${ri}:${qi}`, label: `Round ${ri + 1}, clip ${qi + 1}`, title: q.cue }] : []
  )) : [];
  const hostAction = (type: string, extras: Action = {}) => void send({ type, phase, round, question, ...extras });
  return <>
  {host && print && data.packet && <main className={styles.print}>
    <div className={styles.printButtons}><Button onClick={() => setPrint(false)}>Back to game</Button><Button onClick={() => window.print()}>Print packet</Button></div>
    <article><h1>{data.title} — team answer sheet</h1><p>Team: __________________________________</p>
      {data.packet.map(r => <section key={r.title}><h2>{r.title}</h2><ol>{r.questions.map((q, j) =>
        <li key={j}>{q.parts.map((p, k) => <span key={k}>{p.label}: ____________________ &nbsp; </span>)}</li>)}</ol></section>)}
    </article>
    <article className={styles.newPage}><h1>{data.title} — host copy</h1>
      {data.packet.map(r => <section key={r.title}><h2>{r.title}</h2><ol>{r.questions.map((q, i) =>
        <li key={i}>{q.prompt} {q.options?.join(' / ')} <strong>{q.parts.map(p => p.answer).join(' · ')}</strong></li>)}</ol></section>)}
    </article>
  </main>}

  <main hidden={host && print} className={host ? styles.host : tv ? styles.tv : styles.wrap}>
    {host && <nav className={styles.hostNav} aria-label="Trivia tools"><Link href="/trivia">← Trivia games</Link>
      <a target="_blank" rel="noreferrer" href={`/trivia/${gameId}/tv`}>Open TV display ↗</a>
      <a target="_blank" rel="noreferrer" href={playerUrl}>Open team page ↗</a>
      <Button onClick={() => setPrint(true)}>Print backup packet</Button>
    </nav>}
    <p className={styles.kicker}>StageVotes Music Trivia</p><h1>{data.title}</h1>
    {connectionError && <p className={styles.error} role="alert">Connection issue: {connectionError} Retrying…</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {tv && phase === 'lobby' && joinUrl && <section className={styles.card}>
      <h2>Scan to join</h2><p>One phone per team.</p>
      <a className={styles.qr} href={playerUrl}><QRCodeSVG value={joinUrl} size={250} title="Join music trivia" /></a>
      <p>{data.teamCount} {data.teamCount === 1 ? 'team' : 'teams'} ready</p>
    </section>}
    {!host && phase !== 'lobby' && <p className={styles.kicker}>{isTie ? 'Tiebreaker' : `Round ${round + 1} of 4 · ${data.roundTitle}`}</p>}
    {host && <div className={styles.hostGrid}>
      <section className={styles.hostStage} aria-label="Round controls">
        <header className={styles.stageHeader}>
          <div>
            <span className={styles.roundLabel}>{isTie ? 'Bonus round' : `Round ${round + 1} of 4`}</span>
            <h2>{data.roundTitle}</h2>
          </div>
          <span role="status" className={styles.phase} data-phase={phase}>{phaseLabel}</span>
        </header>
        {phase === 'lobby' && <p className={styles.stageNote}>Open the TV display for the room and check your audio clips before starting.</p>}
        {phase === 'open' && liveQuestion && <div className={styles.liveQuestion}>
          <div className={styles.questionProgress}>
            <span id="question-progress">Question {question + 1} of {data.questionCount}</span>
            <progress aria-labelledby="question-progress" value={question + 1} max={data.questionCount} />
          </div>
          <h3>{liveQuestion.prompt}</h3>
          {liveQuestion.options && <ul className={styles.hostOptions}>{liveQuestion.options.map(option => <li key={option}>{option}</li>)}</ul>}
          {data.cue && <p className={styles.cue}><strong>Audio cue</strong> {data.cue}</p>}
          {data.packet?.[round]?.questions[question] && <p className={styles.hostAnswer}>
            <strong>Host answer</strong> {data.packet[round].questions[question].parts.map(part => part.answer).join(' · ')}
          </p>}
        </div>}
        <div className={styles.hostAudio}>
          <TriviaAudio key={gameId} gameId={gameId} cues={audioCues} lobby={phase === 'lobby'}
            currentId={!print && phase === 'open' && data.cue ? `${round}:${question}` : null}>
            {phase !== 'finished' && <div className={styles.hostActions}>
              {phase === 'lobby' && <Button primary disabled={busy} onClick={() => hostAction('start')}>Start round 1</Button>}
              {phase === 'open' && <>
                <Button disabled={busy || question === 0} onClick={() => hostAction('question', { step: -1 })}>Previous question</Button>
                {question + 1 < data.questionCount
                  ? <Button primary disabled={busy} onClick={() => hostAction('question', { step: 1 })}>Next question</Button>
                  : <Button primary disabled={busy} onClick={() => hostAction('lock')}>Lock round ({data.submittedCount}/{data.teamCount} submitted)</Button>}
              </>}
              {phase === 'locked' && <><Button disabled={busy} onClick={() => hostAction('reopen')}>Reopen submissions</Button>
                <Button primary disabled={busy} onClick={() => hostAction('answers')}>Reveal answers on TV</Button></>}
              {phase === 'answers' && <Button primary disabled={busy} onClick={() => hostAction('standings')}>Reveal standings on TV</Button>}
              {phase === 'standings' && <Button primary disabled={busy} onClick={() => hostAction('next')}>{isTie ? 'Finish game' : round === 3 ? 'Open tiebreaker' : 'Open next round'}</Button>}
              {phase === 'standings' && round === 3 && <Button disabled={busy} onClick={() => hostAction('finish')}>Finish without tiebreaker</Button>}
            </div>}
            {phase === 'locked' && <div className={styles.hostReview}><h3>{isTie ? 'Tiebreaker submissions' : 'Review answers'}</h3>
              {!isTie && <p>Automatic marks are shown below. Check an answer to award a point, or uncheck it to remove a point.</p>}
              {data.review?.map(team => <details key={team.id}><summary>{team.name} · {team.submitted ? 'submitted' : 'no submission'}</summary>
                <ol>{data.answerKey?.map((answer, i) => <li key={i}>
                  <label className={styles.choice}>{!isTie && <input type="checkbox" checked={team.marks[i]} disabled={busy}
                    onChange={e => hostAction('mark', { teamId: team.id, part: i, correct: e.target.checked })} />}
                    {team.answers[i] || 'Blank'} · Expected: {answer}</label>
                </li>)}</ol>
              </details>)}
            </div>}
          </TriviaAudio>
        </div>
      </section>
      <aside className={styles.hostRail} aria-label="Game status">
        <section className={styles.railCard}>
          <h2>Teams</h2>
          <div className={styles.metrics}>
            <div><strong>{data.teamCount}</strong><span>Joined</span></div>
            {phase !== 'lobby' && <div><strong>{data.submittedCount ?? 0}</strong><span>Submitted</span></div>}
          </div>
          {phase === 'lobby' && joinUrl && <div className={styles.hostJoin}>
            <a className={styles.qr} href={playerUrl}><QRCodeSVG value={joinUrl} size={132} title="Join music trivia" /></a>
            <p>Scan to join · One phone per team</p>
          </div>}
        </section>
        {data.packet && <section className={styles.railCard}>
          <h2>Round lineup</h2>
          <ol className={styles.lineup}>{data.packet.map((item, index) => <li key={item.title} aria-current={index === round && phase !== 'finished' ? 'step' : undefined}>
            <span>{item.title}</span><small>{item.questions.length} {item.questions.length === 1 ? 'question' : 'questions'}</small>
          </li>)}</ol>
        </section>}
      </aside>
    </div>}
    {tv && phase === 'open' && liveQuestion && <section className={styles.card}>
      <p>Question {question + 1} of {data.questionCount}</p><h2>{liveQuestion.prompt}</h2>
      {liveQuestion.options && <ul>{liveQuestion.options.map(option => <li key={option}>{option}</li>)}</ul>}
    </section>}
    {tv && phase === 'locked' && <section className={styles.card}><h2>Round locked</h2><p>Your host is reviewing answers.</p></section>}
    {!tv && !host && (data.team
      ? phase === 'lobby' ? <p>You’re in as <strong>{data.team.name}</strong>. Keep this page open.</p>
      : ['open','locked'].includes(phase) && <AnswerSheet key={round} draftKey={`${key}:${round}:draft`} data={data} busy={busy}
          submit={answers => send({ type: 'submit', round, answers })} />
      : (round === 0 && ['lobby','open'].includes(phase))
        ? <form className={styles.card} onSubmit={e => { e.preventDefault(); void send({ type: 'join', name: teamName }); }}>
            <label>Team name<input required value={teamName} maxLength={40} onChange={e => setTeamName(e.target.value)} /></label>
            <button className="sv-btn sv-btn-primary" disabled={busy}>Join with this phone</button>
          </form>
        : <p>Team registration is closed.</p>)}
    {phase === 'answers' && <section className={styles.card}><h2>Answers</h2><ol>{data.questions.map((q, i) => <li key={i}>
      {q.prompt} <strong>{q.parts.map(p => p.answer).join(' · ')}</strong>
    </li>)}</ol></section>}
    {standings && <section className={styles.card}><h2>{phase === 'finished' ? 'Final standings' : 'Standings'}</h2><Standings data={data.standings} /></section>}
  </main>
  </>;
}
