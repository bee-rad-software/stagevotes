'use client';

import { useEffect, useRef, useState } from 'react';

type Cue = { id: string; label: string; title: string };

const audioExtensions = /\.(mp3|wav|m4a|aac|ogg|opus|flac|webm|aiff?)$/i;

function ClipPlayer({ file }: { file: File }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const request = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = audio.current!;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => {
      request.current++;
      element.pause();
      element.removeAttribute('src');
      element.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  async function play() {
    const element = audio.current;
    if (!element) return;
    const attempt = ++request.current;
    setError('');
    try {
      element.currentTime = 0;
      await element.play();
    } catch {
      if (attempt === request.current) {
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
  }

  return <>
    <audio ref={audio} preload="metadata" onPlaying={() => setPlaying(true)}
      onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
      onError={() => { if (audio.current?.hasAttribute('src')) setError('Could not load this audio file. Try an MP3 or WAV.'); }} />
    <p>Selected file: {file.name}</p>
    <button type="button" className="sv-btn sv-btn-primary" onClick={() => void play()}>
      {playing ? 'Restart clip' : 'Play clip'}
    </button>{' '}
    <button type="button" className="sv-btn sv-btn-secondary" onClick={stop}>Stop clip</button>
    <p role="status">{error || (playing ? 'Playing on this computer.' : '')}</p>
  </>;
}

export default function TriviaAudio({ cues, currentId, lobby }: {
  cues: Cue[]; currentId: string | null; lobby: boolean;
}) {
  const [files, setFiles] = useState<Record<string, { file: File; version: number }>>({});
  const [error, setError] = useState('');
  const active = currentId ? files[currentId] : undefined;

  return <>
    {currentId && (active
      ? <ClipPlayer key={`${currentId}:${active.version}`} file={active.file} />
      : <p>No file selected for this question. Add it in Audio setup or play it from your own player.</p>)}
    {!!cues.length && <details open={lobby || undefined}>
      <summary>Audio setup · {cues.filter(cue => files[cue.id]).length}/{cues.length} clips ready</summary>
      <p>Choose one audio file for each question. Files play from this computer and are never uploaded. Keep this host tab open; refreshing or leaving the page clears your selections.</p>
      {error && <p role="alert">{error}</p>}
      <ol>
        {cues.map(cue => <li key={cue.id}>
          <label>{cue.label}: {cue.title}
            <input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.flac,.webm,.aiff"
              onChange={event => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                if (!file.size || (!file.type.startsWith('audio/') && !audioExtensions.test(file.name))) {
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
            <button type="button" className="sv-btn sv-btn-secondary"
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
