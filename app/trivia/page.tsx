'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SVShell from '@/components/ui/SVShell';
import { supabase } from '@/lib/supabase';
import { TRIVIA_GAME_CHOICES, type TriviaPackId } from '@/lib/triviaGameChoices';
import styles from './trivia.module.css';

type HistoryGame = {
  id: string; title: string; venue_id: string | null; created_at: string; revision: number;
  phase: string; teamCount: number;
};

export default function TriviaHome() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [pack, setPack] = useState<TriviaPackId>('music-mix');
  const defaultTitle = TRIVIA_GAME_CHOICES.find(choice => choice.id === pack)?.name ?? 'Music Trivia';
  const [venues, setVenues] = useState<{ id: string; name: string }[]>([]);
  const [venueId, setVenueId] = useState('');
  const [games, setGames] = useState<HistoryGame[]>([]);
  const [access, setAccess] = useState<'loading' | 'enabled' | 'locked'>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState('');
  async function request(method: 'GET' | 'POST', body?: string, path = '/api/trivia') {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw Error('Sign in with your StageVotes host account.');
    const response = await fetch(path, {
      method, body, cache: 'no-store',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    });
    const result = await response.json();
    if (response.status === 402) { setAccess('locked'); throw Error(result.error); }
    if (!response.ok) throw Error(result.error);
    return result;
  }
  useEffect(() => {
    void request('GET').then(result => {
      const availableVenues = result.venues ?? [];
      setGames(result.games);
      setVenues(availableVenues);
      if (availableVenues.length === 1) setVenueId(availableVenues[0].id);
      setAccess('enabled');
    }).catch(e => setError(e.message));
  }, []);
  async function manageGame(game: HistoryGame, action: 'restart' | 'delete') {
    const detail = action === 'restart'
      ? 'This clears teams, answers, and scores and returns the same game to the lobby.'
      : 'This removes the game from history and closes its join link.';
    if (!window.confirm(`${action === 'restart' ? 'Restart' : 'Delete'} “${game.title}”? ${detail}`)) return;
    setHistoryBusy(true);
    setHistoryError('');
    try {
      await request('POST', JSON.stringify({ type: action, revision: game.revision }), `/api/trivia/${game.id}?host=1`);
      if (action === 'delete') setGames(current => current.filter(item => item.id !== game.id));
      else router.push(`/trivia/${game.id}/host`);
    } catch (e) {
      setHistoryError((e as Error).message);
      try {
        const result = await request('GET');
        setGames(result.games);
      } catch { /* Keep the original action error visible. */ }
    } finally { setHistoryBusy(false); }
  }
  return <SVShell title="Music trivia"><div className={styles.wrap}>
    <h1>Music trivia</h1>
    {access === 'locked' && <section className={styles.card}>
      <h2>Music Trivia add-on</h2>
      <p>Add trivia nights to your StageVotes subscription. Host rounds, collect team answers by QR code, and reveal scores on the TV. Teams join for free.</p>
      <Link href="/contact">Contact StageVotes to add Music Trivia →</Link>
    </section>}
    {access === 'enabled' && <form className={styles.card} onSubmit={async e => {
      e.preventDefault(); setBusy(true); setError('');
      try {
        const { id } = await request('POST', JSON.stringify({ title: title.trim() || defaultTitle, pack, venueId: venueId || null }));
        router.push(`/trivia/${id}/host`);
      } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    }}>
      <h2>Start a new game</h2>
      <p className={styles.packFormat}>Four rounds of 10 questions, plus a tiebreaker. Questions rotate based on recent games at the venue.</p>
      {venues.length > 0 && <label>Venue
        <select className={styles.venueSelect} required value={venueId} onChange={event => setVenueId(event.target.value)} disabled={busy}>
          <option value="" disabled>Choose a venue</option>
          {venues.map(venue => <option key={venue.id} value={venue.id}>{venue.name}</option>)}
        </select>
      </label>}
      <fieldset className={styles.packPicker} disabled={busy}>
        <legend>Choose a game</legend>
        <div className={styles.packGrid}>{TRIVIA_GAME_CHOICES.map(choice => <label key={choice.id} className={styles.packChoice}>
          <span className={styles.packArtwork} data-pack={choice.id} aria-hidden="true" />
          <span className={styles.packCopy}><strong>{choice.name}</strong><small>{choice.description}</small></span>
          <input type="radio" name="trivia-game" value={choice.id} checked={pack === choice.id} onChange={() => setPack(choice.id)} />
        </label>)}</div>
      </fieldset>
      <label>Game name <span className={styles.optional}>(optional)</span>
        <input maxLength={100} value={title} placeholder={defaultTitle} onChange={e => setTitle(e.target.value)} />
      </label>
      <button disabled={busy || (venues.length > 0 && !venueId)} className="sv-btn sv-btn-primary" type="submit">{busy ? 'Creating…' : 'Create game'}</button>
    </form>}
    {access !== 'locked' && error && <p role="alert">{error} <Link href="/login">Host sign-in</Link></p>}
    {access === 'enabled' && <section className={styles.card}>
      <h2>Game history</h2>
      {historyError && <p role="alert" className={styles.error}>{historyError}</p>}
      {games.length === 0 ? <p className={styles.packFormat}>No trivia games yet.</p> : <ul className={styles.history}>
        {games.map(game => {
          const status = game.phase === 'finished' ? 'Completed' : game.phase === 'lobby' ? 'In lobby' : 'In progress';
          const venue = venues.find(item => item.id === game.venue_id)?.name;
          return <li key={game.id} className={styles.historyGame}>
            <div className={styles.historyInfo}>
              <h3>{game.title}</h3>
              <div className={styles.historyMeta}>
                <span className={styles.historyStatus} data-phase={game.phase}>{status}</span>
                {venue && <span>{venue}</span>}
                <time dateTime={game.created_at}>{new Date(game.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</time>
                <span>{game.teamCount} {game.teamCount === 1 ? 'team' : 'teams'}</span>
              </div>
            </div>
            <div className={styles.historyActions}>
              <Link className="sv-btn sv-btn-secondary" href={`/trivia/${game.id}/host`}>{game.phase === 'finished' ? 'View results' : 'Open game'}</Link>
              <button type="button" className="sv-btn sv-btn-secondary" disabled={historyBusy} onClick={() => void manageGame(game, 'restart')}>Restart</button>
              <button type="button" className="sv-btn sv-btn-danger" disabled={historyBusy} onClick={() => void manageGame(game, 'delete')}>Delete</button>
            </div>
          </li>;
        })}
      </ul>}
    </section>}
  </div></SVShell>;
}
