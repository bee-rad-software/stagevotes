'use client';

import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { triviaView } from '@/lib/musicTrivia';
import { TRIVIA_GAME_CHOICES, type TriviaPackId } from '@/lib/triviaGameChoices';
import triviaStyles from '@/app/trivia/trivia.module.css';
import styles from './TriviaTv.module.css';

type TvState = ReturnType<typeof triviaView> & { title: string; packId?: TriviaPackId };
const TEAMS_PER_PAGE = 5;

function useCarousel(count: number) {
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (count <= 1) return;
    const timer = window.setInterval(() => setPage(index => (index + 1) % count), 15000);
    return () => window.clearInterval(timer);
  }, [count]);
  return Math.min(page, Math.max(0, count - 1));
}

function Answers({ questions, answerPage: page = 0, answerPageSize: pageSize = 4 }: Pick<TvState, 'questions' | 'answerPage' | 'answerPageSize'>) {
  const count = Math.ceil(questions.length / pageSize);
  const offset = page * pageSize;
  return <>
    <h2 className={styles.sectionTitle}>Answer reveal</h2>
    <ol className={styles.answers} start={offset + 1}>
      {questions.slice(offset, offset + pageSize).map((question, index) => (
        <li key={offset + index}>
          <span>{question.prompt}</span>
          <strong>{question.parts.map(part => part.answer).join(' · ')}</strong>
        </li>
      ))}
    </ol>
    {count > 1 && <p className={styles.pageCount}>Page {page + 1} of {count}</p>}
  </>;
}

function Scoreboard({ standings, finished }: { standings: TvState['standings']; finished: boolean }) {
  const champion = finished && standings[0]?.rank === 1 && standings[1]?.rank !== 1 ? standings[0] : null;
  const tied = finished && standings[1]?.rank === 1;
  const teams = champion ? standings.slice(1) : standings;
  const pageSize = champion ? 3 : TEAMS_PER_PAGE;
  const count = Math.ceil(teams.length / pageSize);
  const page = useCarousel(count);
  const offset = page * pageSize;
  return <>
    {champion || tied ? <section className={styles.champion} data-solo={teams.length === 0}>
      <div className={styles.trophyStage} aria-hidden="true"><Trophy strokeWidth={1.4} /></div>
      <div className={styles.championTitle}>
        <p className={styles.eyebrow}>Final results</p>
        <h2>{champion ? champion.name : 'Tied for first'}</h2>
        {champion && <p className={styles.championLabel}>Trivia champions</p>}
      </div>
      {champion && <div className={styles.championScore}>
        <strong>{champion.points}</strong>
        <span>{champion.points === 1 ? 'Point' : 'Points'}</span>
        {Boolean(champion.speedPoints) && <small>Includes +{champion.speedPoints} speed</small>}
      </div>}
    </section> : <h2 className={styles.sectionTitle}>{finished ? 'Final standings' : 'Round standings'}</h2>}
    {teams.length > 0 && <table className={styles.scores} aria-label={finished ? 'Final standings' : 'Round standings'}>
      <thead><tr><th scope="col">Place</th><th scope="col">Team</th><th scope="col">Points</th></tr></thead>
      <tbody>{teams.slice(offset, offset + pageSize).map(team => <tr key={team.name} data-rank={team.rank}>
        <td>{team.rank}</td><td>{team.name}{Boolean(team.speedPoints) && <small> · +{team.speedPoints} speed</small>}</td><td>{team.points}</td>
      </tr>)}</tbody>
    </table>}
    {!standings.length && <p className={styles.message}>No teams joined this game.</p>}
    {count > 1 && <p className={styles.pageCount}>Page {page + 1} of {count}</p>}
  </>;
}

export default function TriviaTv({ data, joinUrl, connectionError }: {
  data: TvState; joinUrl: string; connectionError: string;
}) {
  const { phase, question, round } = data;
  const current = data.questions[question];
  const category = TRIVIA_GAME_CHOICES.find(item => item.id === data.packId);
  return <main className={styles.tv} data-phase={phase}>
    <header className={styles.header}>
      <div className={styles.headerTitle}>
        <p className={styles.eyebrow}>StageVotes Music Trivia</p>
        {phase !== 'lobby' && phase !== 'finished' && <p className={styles.round}>
          {round === 4 ? 'Tiebreaker' : `Round ${round + 1} · ${data.roundTitle}`}
        </p>}
      </div>
      <div className={styles.liveHeader}>
        {joinUrl && phase !== 'lobby' && phase !== 'finished' && <a href={joinUrl} className={styles.liveJoin}>
          <span>Scan to join</span>
          <QRCodeSVG value={joinUrl} size={128} marginSize={4} aria-hidden="true" />
        </a>}
        {category && <div className={styles.category}>
          <span>{category.name}</span>
          <span className={triviaStyles.packArtwork} data-pack={category.id} aria-hidden="true" />
        </div>}
      </div>
    </header>
    {connectionError && <p role="alert" className={styles.connection}>Connection interrupted. Reconnecting…</p>}
    <div className={styles.content} key={`${round}:${phase}`}>
      {phase === 'lobby' && <section className={styles.lobby}>
        <div>
          <h1>{data.title}</h1>
          <p className={styles.message}>{data.teamCount} {data.teamCount === 1 ? 'team' : 'teams'} ready</p>
        </div>
        {joinUrl && <div className={styles.join}>
          <a href={joinUrl} className={styles.qr}><QRCodeSVG value={joinUrl} size={256} marginSize={4} title="Scan to join music trivia" /></a>
          <h2>Scan to join</h2>
          <p>One phone per team</p>
        </div>}
      </section>}
      {phase === 'open' && current && <section className={styles.question} key={question}>
        <p className={styles.eyebrow}>Question {question + 1} of {data.questionCount}{data.pointsPerAnswer > 1 && ` · ${data.pointsPerAnswer} points per correct answer`}{data.speedBonus > 0 && ` · +${data.speedBonus} for first correct`}</p>
        <h2>{current.prompt}</h2>
        {current.options && <ol className={styles.options} type="A">
          {current.options.map((option, index) => <li key={option}><span aria-hidden="true">{String.fromCharCode(65 + index)}.</span>{option}</li>)}
        </ol>}
      </section>}
      {phase === 'locked' && <section className={styles.question}>
        <h2>Round locked</h2><p className={styles.message}>Your host is reviewing answers.</p>
      </section>}
      {phase === 'answers' && <Answers questions={data.questions} answerPage={data.answerPage} answerPageSize={data.answerPageSize} />}
      {(phase === 'standings' || phase === 'finished') && <Scoreboard standings={data.standings} finished={phase === 'finished'} />}
    </div>
    {phase !== 'lobby' && <footer className={styles.footer}>{data.title}</footer>}
  </main>;
}
