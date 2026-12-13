'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import TriviaBackgroundMusic, { isTriviaAudioFile, triviaAudioAccept, TriviaVolume } from './TriviaBackgroundMusic';

type Cue = { id: string; label: string; title: string };

function ClipPlayer({ source, onActive, volume, setVolume }: {
  source: File | string; onActive: (active: boolean) => void; volume: number; setVolume: (value: number) => void;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const request = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = audio.current!;
    const url = typeof source === 'string' ? source : URL.createObjectURL(source);
    element.src = url;
    return () => {
      request.current++;
      element.pause();
      element.removeAttribute('src');
      element.load();
      onActive(false);
      if (typeof source !== 'string') URL.revokeObjectURL(url);
    };
  }, [source, onActive]);

  useEffect(() => {
    if (audio.current) audio.current.volume = volume / 100;
  }, [volume]);

  async function play() {
    const element = audio.current;
    if (!element) return;
    const attempt = ++request.current;
    setError('');
    onActive(true);
    try {
      element.currentTime = 0;
      await element.play();
    } catch {
      if (attempt === request.current) {
        onActive(false);
        setPlaying(false);
        setError('Could not play this file. Try a local MP3 or WAV.');
      }
    }
  }

  function stop() {
    request.current++;
    const element = audio.current;
    if (!element) return;
    element.pause();
    element.currentTime = 0;
    setPlaying(false);
    onActive(false);
  }

  return <>
    <audio ref={audio} preload="metadata" onPlaying={() => setPlaying(true)}
      onPause={() => { if (audio.current?.paused) { setPlaying(false); onActive(false); } }}
      onEnded={() => { setPlaying(false); onActive(false); }}
      onError={() => {
        if (!audio.current?.hasAttribute('src')) return;
        setPlaying(false);
        onActive(false);
        setError('Could not load this audio file. Try an MP3 or WAV.');
      }} />
    <p>{typeof source === 'string' ? 'Playing from the venue library' : `Selected file: ${source.name}`}</p>
    <div className="sv-trivia-clip-controls">
      <button type="button" className="sv-btn sv-btn-primary" onClick={() => void play()}>
        {playing ? 'Restart clip' : 'Play clip'}
      </button>
      <button type="button" className="sv-btn sv-btn-secondary" onClick={stop}>Stop clip</button>
      <TriviaVolume label="Clip volume" value={volume} onChange={setVolume} />
    </div>
    <p role="status">{error || (playing ? 'Playing on this computer.' : '')}</p>
  </>;
}

type Library = { venues: { id: string; name: string }[]; venueId: string | null; venueLocked?: boolean; clips: Record<string, string> };

async function libraryRequest(gameId: string, method = 'GET', body?: FormData | string, signal?: AbortSignal) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in to manage saved clips.');
  const response = await fetch(`/api/trivia/${gameId}/audio`, {
    method, body, signal, cache: 'no-store',
    headers: { Authorization: `Bearer ${session.access_token}`, ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}) },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

export default function TriviaAudio({ gameId, cues, currentId, lobby, backgroundBlocked, finished, children }: {
  gameId: string; cues: Cue[]; currentId: string | null; lobby: boolean; backgroundBlocked: boolean; finished: boolean; children: ReactNode;
}) {
  const background = useRef<HTMLAudioElement>(null);
  const [clipActive, setClipActive] = useState(false);
  const [clipVolume, setClipVolume] = useState(100);
  const onClipActive = useCallback((active: boolean) => {
    if (active) background.current?.pause();
    setClipActive(active);
  }, []);
  const [files, setFiles] = useState<Record<string, { file: File; version: number }>>({});
  const [error, setError] = useState('');
  const [library, setLibrary] = useState<Library | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [libraryError, setLibraryError] = useState('');
  useEffect(() => {
    const request = new AbortController();
    void libraryRequest(gameId, 'GET', undefined, request.signal).then(result => {
      if (!request.signal.aborted) setLibrary(result);
    }).catch(error => {
      if (!request.signal.aborted) setLibraryError(error.message);
    });
    return () => request.abort();
  }, [gameId]);

  async function changeVenue(venueId: string) {
    if (!venueId) return;
    setBusy(true); setLibraryError(''); setMessage('');
    try {
      setLibrary(await libraryRequest(gameId, 'PATCH', JSON.stringify({ venueId })));
      setFiles({});
    } catch (error) { setLibraryError((error as Error).message); }
    finally { setBusy(false); }
  }

  async function saveClip(cue: Cue, file: File) {
    if (!library?.venueId) return;
    const form = new FormData();
    form.set('venueId', library.venueId);
    form.set('cue', cue.id);
    form.set('file', file);
    setBusy(true); setLibraryError(''); setMessage('');
    try {
      const { url } = await libraryRequest(gameId, 'POST', form);
      setLibrary({ ...library, clips: { ...library.clips, [cue.id]: url } });
      setFiles(previous => { const next = { ...previous }; delete next[cue.id]; return next; });
      setMessage(`Saved ${cue.label} for this venue’s future games.`);
    } catch (error) { setLibraryError((error as Error).message); }
    finally { setBusy(false); }
  }

  const local = currentId ? files[currentId] : undefined;
  const active = local?.file ?? (currentId ? library?.clips[currentId] : undefined);

  return <>
    {!finished && <TriviaBackgroundMusic audio={background} blocked={clipActive || backgroundBlocked} />}
    {currentId && (active
      ? <ClipPlayer key={`${currentId}:${local?.version ?? 'saved'}`} source={active} onActive={onClipActive} volume={clipVolume} setVolume={setClipVolume} />
      : <p>No file selected for this question. Add it in Audio setup or play it from your own player.</p>)}
    {children}
    {!!cues.length && <details open={lobby || undefined}>
      <summary>Audio setup · {cues.filter(cue => files[cue.id] || library?.clips[cue.id]).length}/{cues.length} clips ready</summary>
      <p>Save short clips you’re authorized to use once per venue. Matching questions load them automatically in future games. Local selections play without uploading and reset on refresh.</p>
      {library && (library.venueLocked ? <p>{library.venues.find(venue => venue.id === library.venueId)?.name
        ?? 'No venue selected for this game. You can still play local clips.'}</p> : library.venues.length ? <label>Venue
        <select value={library.venueId ?? ''} disabled={busy} onChange={event => void changeVenue(event.target.value)}>
          <option value="" disabled>Select a venue</option>
          {library.venues.map(venue => <option key={venue.id} value={venue.id}>{venue.name}</option>)}
        </select>
      </label> : <p>Add a venue in StageVotes to save clips for future games.</p>)}
      {libraryError && <p role="alert">{libraryError}</p>}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <ol>
        {cues.map(cue => <li key={cue.id}>
          {library?.clips[cue.id] && <p><strong>Saved at this venue</strong></p>}
          <label>{cue.label}: {cue.title}
            <input type="file" disabled={busy} accept={triviaAudioAccept}
              onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                if (!isTriviaAudioFile(file)) {
                  setError('Choose a non-empty audio file such as MP3 or WAV.');
                  return;
                }
                setError('');
                setFiles(previous => ({
                  ...previous,
                  [cue.id]: { file, version: (previous[cue.id]?.version ?? 0) + 1 },
                }));
              }} />
          </label>
          {files[cue.id] && <p><strong>{files[cue.id].file.name}</strong>{' '}
            {library?.venueId && <button type="button" className="sv-btn sv-btn-primary"
              disabled={busy || files[cue.id].file.size > 4 * 1024 * 1024}
              onClick={() => void saveClip(cue, files[cue.id].file)}>
              {library.clips[cue.id] ? 'Replace saved clip' : 'Save to venue'}
            </button>}{' '}
            {library?.venueId && files[cue.id].file.size > 4 * 1024 * 1024 && <>Over 4 MB. Plays locally only. </>}
            <button type="button" disabled={busy} className="sv-btn sv-btn-secondary"
              aria-label={`Remove file for ${cue.label}`}
              onClick={() => setFiles(previous => {
                const next = { ...previous };
                delete next[cue.id];
                return next;
              })}>Remove</button></p>}
        </li>)}
      </ol>
    </details>}
  </>;
}
