'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import TriviaAudio from '@/components/trivia/TriviaAudio';
import TriviaTv from '@/components/trivia/TriviaTv';
import TriviaPlayer from '@/components/trivia/TriviaPlayer';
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

export default function TriviaGame() {
  const { gameId, view } = useParams<{ gameId: string; view: string }>();
  const host = view === 'host', tv = view === 'tv';
  const [data, setData] = useState<State | null>(null);
  const [joinUrl, setJoinUrl] = useState('');
  const [error, setError] = useState('');
  const [connectionError, setConnectionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [print, setPrint] = useState(false);
  const [paperTeamName, setPaperTeamName] = useState('');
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
    if (response.status === 410 && !signal?.aborted) setData(null);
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
  if (tv) return <TriviaTv data={data} joinUrl={joinUrl} connectionError={connectionError} />;
  if (!host) return <TriviaPlayer key={data.run ?? 0} data={data} draftKey={data.run ? `${key}:run:${data.run}` : key} busy={busy} error={error} connectionError={connectionError} send={send} />;
  const { phase, round, question } = data;
  const liveQuestion = data.questions[question];
  const paperTeams = data.paperTeamCount ?? 0;
  const phoneTeams = data.teamCount - paperTeams;
  const allTeamsAnswered = phoneTeams > 0 && data.questionSubmittedCount === phoneTeams;
  const isTie = round === 4;
  const phaseLabel = {
    lobby: 'Team check-in', open: 'Round open', locked: 'Submissions locked',
    answers: 'Answers revealed', standings: 'Standings revealed', finished: 'Game complete',
  }[phase];
  const answerPage = data.answerPage ?? 0;
  const answerPageCount = Math.ceil(data.questionCount / (data.answerPageSize ?? 4));
  const hasNextAnswerPage = answerPage + 1 < answerPageCount;
  const reviewParts = data.packet?.[round]?.questions.flatMap((item, index) =>
    item.parts.map(part => `Q${index + 1} · ${part.label}`),
  );
  const standings = phase === 'standings' || phase === 'finished';
  const audioCues = host ? (data.packet ?? []).flatMap((r, ri) => r.questions.flatMap((q, qi) =>
    q.cue ? [{ id: `${ri}:${qi}`, label: `Round ${ri + 1}, clip ${qi + 1}`, title: q.cue }] : []
  )) : [];
  const hostAction = (type: string, extras: Action = {}) => send({ type, phase, round, question, run: data.run ?? 0, ...extras });
  return <>
  {host && print && data.packet && <main className={styles.print}>
    <div className={styles.printButtons}>
      <Button onClick={() => setPrint(false)}>Back to game</Button>
      <Button primary onClick={() => window.print()}>Print packet</Button>
    </div>
    <article><h1>{data.title} — team answer sheet</h1><p>Team: __________________________________</p>
      {data.packet.map(r => <section key={r.title}><h2>{r.title}</h2><ol>{r.questions.map((q, j) =>
        <li key={j}>{q.parts.map((p, k) => <span key={k}>{p.label}: ____________________ &nbsp; </span>)}</li>)}</ol></section>)}
    </article>
    <article className={styles.newPage}><h1>{data.title} — host copy</h1>
      {data.packet.map((r, roundIndex, packet) => <section key={r.title}><h2>{r.title}</h2><ol>{r.questions.map((q, i) =>
        <li key={i}>{q.prompt} {roundIndex === packet.length - 2 && q.options?.map((option, index) => `${String.fromCharCode(65 + index)}. ${option}`).join(' · ')} <strong>{q.parts.map(p => p.answer).join(' · ')}</strong></li>)}</ol></section>)}
    </article>
  </main>}

  <main hidden={host && print} className={host ? `${styles.host} sv-trivia-host` : styles.wrap}>
    {host && <nav className={styles.hostNav} aria-label="Trivia tools"><Link className="sv-btn sv-btn-secondary" href="/trivia">← Trivia games</Link>
      <a className="sv-btn sv-btn-secondary" target="_blank" rel="noreferrer" href={`/trivia/${gameId}/tv`}>Open TV display ↗</a>
      <a className="sv-btn sv-btn-secondary" target="_blank" rel="noreferrer" href={playerUrl}>Open team page ↗</a>
      <Button onClick={() => setPrint(true)}>Print backup packet</Button>
    </nav>}
    <header className={styles.gameHeading}>
      <p className={styles.kicker}>StageVotes Music Trivia</p>
      <h1>{data.title}</h1>
    </header>
    {connectionError && <p className={styles.error} role="alert">Connection issue: {connectionError} Retrying…</p>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {host && <div className={styles.hostGrid}>
      <section className={styles.hostStage} aria-label="Round controls">
        <header className={styles.stageHeader}>
          <div>
            <span className={styles.roundLabel}>{isTie ? 'Bonus round' : `Round ${round + 1} of 4`}</span>
            <h2>{data.roundTitle}</h2>
          </div>
          <span role="status" className={styles.phase} data-phase={phase}>{phaseLabel}</span>
        </header>
        {phase === 'lobby' && <p className={styles.stageNote}>Use the TV display to show the join code and questions.</p>}
        {phase === 'open' && liveQuestion && <div className={styles.liveQuestion}>
          <div className={styles.questionProgress}>
            <span id="question-progress">Question {question + 1} of {data.questionCount}{data.pointsPerAnswer > 1 && ` · ${data.pointsPerAnswer} points per correct answer`}{data.speedBonus > 0 && ` · +${data.speedBonus} for first correct`}</span>
            <progress aria-labelledby="question-progress" value={question + 1} max={data.questionCount} />
          </div>
          {data.questionSubmittedCount !== undefined && <p className={styles.questionSubmissions} data-complete={allTeamsAnswered} role="status">
            {data.teamCount === 0 ? 'No teams joined yet' : phoneTeams === 0 ? 'Paper teams will be scored after the round.' : <>
              {data.questionSubmittedCount} of {phoneTeams} {paperTeams > 0 ? 'phone teams' : 'teams'} answered this question
              {allTeamsAnswered && <strong>{paperTeams > 0 ? 'All phone teams answered' : 'All teams answered'}</strong>}
            </>}
          </p>}
          <h3>{liveQuestion.prompt}</h3>
          {liveQuestion.options && <ul className={styles.hostOptions}>{liveQuestion.options.map((option, index) =>
            <li key={option}>{String.fromCharCode(65 + index)}. {option}</li>)}</ul>}
          {data.cue && <p className={styles.cue}><strong>Audio cue</strong> {data.cue}</p>}
          {data.packet?.[round]?.questions[question] && <p className={styles.hostAnswer}>
            <strong>Host answer</strong> {data.packet[round].questions[question].parts.map(part => part.answer).join(' · ')}
          </p>}
        </div>}
        <div className={styles.hostAudio}>
          <TriviaAudio key={gameId} gameId={gameId} cues={audioCues} backgroundBlocked={print} finished={phase === 'finished'}
            currentId={!print && phase === 'open' && data.cue ? `${round}:${question}` : null}>
            {phase !== 'finished' && <div className={styles.hostActions}>
              {phase === 'lobby' && <Button primary disabled={busy} onClick={() => hostAction('start')}>Start round 1</Button>}
              {phase === 'open' && <>
                <Button disabled={busy || question === 0} onClick={() => hostAction('question', { step: -1 })}>Previous question</Button>
                {question + 1 < data.questionCount
                  ? <Button primary disabled={busy} onClick={() => hostAction('question', { step: 1 })}>Next question</Button>
                  : <Button primary disabled={busy} onClick={() => hostAction('lock')}>Lock round{phoneTeams > 0 && ` (${data.submittedCount}/${phoneTeams} submitted)`}</Button>}
              </>}
              {phase === 'locked' && <><Button disabled={busy} onClick={() => hostAction('reopen')}>Reopen submissions</Button>
                <Button primary disabled={busy} onClick={() => hostAction('answers')}>Reveal answers on TV</Button></>}
              {phase === 'answers' && <>
                {answerPageCount > 1 && <>
                  <span className={styles.answerPageStatus} role="status">TV answers · Page {answerPage + 1} of {answerPageCount}</span>
                  <Button disabled={busy || answerPage === 0} onClick={() => hostAction('answer-page', { step: -1, answerPage })}>
                    Previous answer page
                  </Button>
                  {hasNextAnswerPage && <Button primary disabled={busy} onClick={() => hostAction('answer-page', { step: 1, answerPage })}>
                    Next answer page
                  </Button>}
                </>}
                <Button primary={!hasNextAnswerPage} disabled={busy} onClick={() => hostAction('standings')}>Reveal round standings on TV</Button>
              </>}
              {phase === 'standings' && <Button primary disabled={busy} onClick={() => hostAction('next')}>{isTie ? 'Finish game' : round === 3 ? 'Open tiebreaker' : 'Open next round'}</Button>}
              {phase === 'standings' && round === 3 && <Button disabled={busy} onClick={() => hostAction('finish')}>Finish without tiebreaker</Button>}
            </div>}
            {phase === 'locked' && <div className={styles.hostReview}><h3>{isTie ? 'Tiebreaker submissions' : 'Review answers'}</h3>
              {!isTie && <p>Check each correct answer. Phone answers are marked automatically and can be adjusted here.</p>}
              {data.review?.map(team => <details key={team.id}>
                <summary>{team.name} · {team.paper
                  ? isTie ? team.submitted ? 'paper guess saved' : 'paper guess needed' : `paper · ${team.marks.filter(Boolean).length} correct`
                  : team.submitted ? 'phone sheet submitted' : 'no phone submission'}</summary>
                {isTie && team.paper ? <form className={styles.paperForm} onSubmit={event => {
                  event.preventDefault();
                  const year = new FormData(event.currentTarget).get('year');
                  void hostAction('paper-tiebreaker', { teamId: team.id, year });
                }}>
                  <label>Written year guess
                    <input name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} defaultValue={team.answers[0] ?? ''} disabled={busy} />
                  </label>
                  <button type="submit" className="sv-btn sv-btn-secondary" disabled={busy}>Save guess</button>
                </form> : <ol className={team.paper ? styles.paperMarks : undefined}>{data.answerKey?.map((answer, i) => <li key={i}>
                  <label className={styles.choice}>{!isTie && <input type="checkbox" checked={team.marks[i]} disabled={busy}
                    onChange={e => void hostAction('mark', { teamId: team.id, part: i, correct: e.target.checked })} />}
                    {team.paper ? `${reviewParts?.[i] ?? 'Expected'}: ${answer}` : `${team.answers[i] || 'Blank'} · Expected: ${answer}`}</label>
                </li>)}</ol>}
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
            {paperTeams > 0 && <div><strong>{paperTeams}</strong><span>On paper</span></div>}
            {phase !== 'lobby' && phoneTeams > 0 && <div><strong>{data.submittedCount ?? 0}</strong><span>Phone sheets submitted</span></div>}
          </div>
          {phase === 'lobby' && joinUrl && <div className={styles.hostJoin}>
            <a className={styles.qr} href={playerUrl}><QRCodeSVG value={joinUrl} size={132} title="Join music trivia" /></a>
            <p>Scan to join · One phone per team</p>
          </div>}
          {phase !== 'finished' && <details className={styles.paperSetup}><summary>Add a paper team</summary><form className={styles.paperForm} onSubmit={async event => {
            event.preventDefault();
            if (await hostAction('add-paper-team', { name: paperTeamName })) setPaperTeamName('');
          }}>
            <label>Paper team name
              <input maxLength={40} required value={paperTeamName} onChange={event => setPaperTeamName(event.target.value)} disabled={busy} />
            </label>
            <button type="submit" className="sv-btn sv-btn-secondary" disabled={busy || !paperTeamName.trim()}>Add paper team</button>
          </form></details>}
        </section>
        {data.packet && <section className={styles.railCard}>
          <h2>Round lineup</h2>
          <ol className={styles.lineup}>{data.packet.map((item, index) => <li key={item.title} aria-current={index === round && phase !== 'finished' ? 'step' : undefined}>
            <span>{item.title}</span><small>{item.questions.length} {item.questions.length === 1 ? 'question' : 'questions'}{item.pointsPerAnswer === 2 && ' · Double points'}</small>
          </li>)}</ol>
        </section>}
      </aside>
    </div>}
    {phase === 'answers' && <section className={styles.card}><h2>Answers</h2><ol>{data.questions.map((q, i) => <li key={i}>
      {q.prompt} <strong>{q.parts.map(p => p.answer).join(' · ')}</strong>
    </li>)}</ol></section>}
    {standings && <section className={styles.card}><h2>{phase === 'finished' ? 'Final standings' : 'Round standings'}</h2><Standings data={data.standings} /></section>}
  </main>
  </>;
}
