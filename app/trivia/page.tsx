'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SVShell from '@/components/ui/SVShell';
import { supabase } from '@/lib/supabase';
import styles from './trivia.module.css';

export default function TriviaHome() {
  const router = useRouter();
  const [title, setTitle] = useState('Pub on the Bricks Music Trivia');
  const [games, setGames] = useState<{ id: string; title: string }[]>([]);
  const [access, setAccess] = useState<'loading' | 'enabled' | 'locked'>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function request(method: 'GET' | 'POST', body?: string) {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw Error('Sign in with your StageVotes host account.');
    const response = await fetch('/api/trivia', {
      method, body, cache: 'no-store',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    });
    const result = await response.json();
    if (response.status === 402) { setAccess('locked'); throw Error(result.error); }
    if (!response.ok) throw Error(result.error);
    return result;
  }
  useEffect(() => { void request('GET').then(result => { setGames(result.games); setAccess('enabled'); }).catch(e => setError(e.message)); }, []);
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
        const { id } = await request('POST', JSON.stringify({ title }));
        router.push(`/trivia/${id}/host`);
      } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
    }}>
      <h2>Start a new game</h2>
      <p>Four rounds of five questions plus a tiebreaker. Open the TV display and let teams join with one phone per table.</p>
      <label>Game name<input required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} /></label>
      <button disabled={busy} className="sv-btn sv-btn-primary" type="submit">{busy ? 'Creating…' : 'Create game'}</button>
    </form>}
    {access !== 'locked' && error && <p role="alert">{error} <Link href="/login">Host sign-in</Link></p>}
    {access === 'enabled' && !!games.length && <section className={styles.card}><h2>Recent games</h2>
      {games.map(game => <p key={game.id}><Link href={`/trivia/${game.id}/host`}>{game.title} →</Link></p>)}
    </section>}
  </div></SVShell>;
}
