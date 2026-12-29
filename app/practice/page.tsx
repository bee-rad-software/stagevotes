'use client';

import { useState } from 'react';
import Link from 'next/link';
import SVShell from '@/components/ui/SVShell';
import styles from './practice.module.css';

export default function PracticePage() {
  const [format, setFormat] = useState<'karaoke' | 'contest'>('karaoke');
  const [player, setPlayer] = useState('KaraFun');
  const [step, setStep] = useState(0);
  const [singer, setSinger] = useState('Sam');
  const [song, setSong] = useState("Don't Stop Believin’");

  const steps = ['Show type', 'Player', 'Signup', 'First song'];

  function reset() {
    setStep(0);
    setSinger('Sam');
    setSong("Don't Stop Believin’");
  }

  return (
    <SVShell title="Practice show" subtitle="Learn the basics before your first karaoke night." showLive={false}>
      <section className={styles.card} aria-labelledby="practice-heading">
        <p className={styles.badge}>Practice only · No live show is created</p>
        <h2 id="practice-heading">{step === 4 ? 'Ready for your first show' : 'Run a five-minute rehearsal'}</h2>
        {step === 0 && <p>Choose a show type to practice player setup, singer signup, and starting a song.</p>}
        <ol className={styles.steps} aria-label="Practice progress">
          {steps.map((title, index) => <li key={title} aria-current={step === index ? 'step' : undefined} data-done={step > index}>
            <span aria-hidden="true">{step > index ? '✓' : index + 1}</span> {title}
          </li>)}
        </ol>
        {step < 4 && <p role="status" className={styles.srOnly}>Step {step + 1} of 4 · {steps[step]}</p>}
        {step === 0 && <>
          <fieldset className={styles.choices}>
            <legend>What are you hosting?</legend>
            <label>
              <input type="radio" name="format" checked={format === 'karaoke'} onChange={() => setFormat('karaoke')} />
              <span><strong>Karaoke Night</strong><small>Practice running a regular singer rotation.</small></span>
            </label>
            <label>
              <input type="radio" name="format" checked={format === 'contest'} onChange={() => setFormat('contest')} />
              <span><strong>Karaoke Contest</strong><small>Rehearse the basics before setting up scoring and voting.</small></span>
            </label>
          </fieldset>
          <button type="button" className="sv-btn sv-btn-primary" onClick={() => setStep(1)}>Start practice</button>
        </>}
        {step === 1 && <>
          <h3>Connect your player</h3>
          <label htmlFor="practice-player">Karaoke player</label>
          <select id="practice-player" value={player} onChange={e => setPlayer(e.target.value)}>
            <option>KaraFun</option><option>Singa</option><option>Manual playback</option>
          </select>
          <p>For a real show, choose your player in Venue settings and connect it from the host screen.</p>
          <button type="button" className="sv-btn sv-btn-primary" onClick={() => setStep(2)}>{player === 'Manual playback' ? 'Continue with manual playback' : `Simulate connecting ${player}`}</button>
        </>}
        {step === 2 && <form onSubmit={e => {
          e.preventDefault();
          if (singer.trim() && song.trim()) setStep(3);
        }}>
          <h3>Try singer signup</h3>
          <p>At a real show, singers scan the signup QR on their phones. Submit a sample request here to see it reach the host queue.</p>
          <label htmlFor="practice-singer">Singer name</label>
          <input id="practice-singer" required maxLength={60} value={singer} onChange={e => setSinger(e.target.value)} />
          <label htmlFor="practice-song">Song</label>
          <input id="practice-song" required maxLength={120} value={song} onChange={e => setSong(e.target.value)} />
          <button type="submit" className="sv-btn sv-btn-primary" disabled={!singer.trim() || !song.trim()}>Add to practice queue</button>
        </form>}
        {step === 3 && <>
          <h3>Start the first song</h3>
          <div className={styles.queue}><span>Up Next</span><strong>{singer.trim()}</strong><span>{song.trim()}</span></div>
          <p>Start with the first singer in the queue. In a live show, confirm the song is loaded in your player before pressing Play.</p>
          <button type="button" className="sv-btn sv-btn-primary" onClick={() => setStep(4)}>Start sample song</button>
        </>}
        {step === 4 && <>
          <div className={styles.queue}><span>Now Singing · Simulated</span><strong>{singer.trim()}</strong><span>{song.trim()}</span></div>
          <p>Before going live, verify your real player connection and scan the signup QR with your phone.</p>
          {format === 'contest' && <p>For a contest, choose judge scoring, audience voting, or both when creating your show. Test a ballot before the first scored performance.</p>}
          <div className={styles.actions}>
            <Link className="sv-btn sv-btn-primary" href={`/create?format=${format}`}>Create a real show →</Link>
            <Link className="sv-btn sv-btn-secondary" href="/account/venues">Venue settings</Link>
            <button type="button" className="sv-btn sv-btn-secondary" onClick={reset}>Practice again</button>
          </div>
        </>}
        {step > 0 && step < 4 && <button type="button" className={`sv-btn sv-btn-secondary ${styles.back}`} onClick={() => setStep(step - 1)}>Back</button>}
      </section>
    </SVShell>
  );
}
