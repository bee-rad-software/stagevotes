'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import styles from './TriviaBackgroundMusic.module.css';

type Track = { name: string; url: string };

export const triviaAudioAccept = 'audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.flac,.webm,.aiff';

export function isTriviaAudioFile(file: File) {
  return file.size > 0 && (file.type.startsWith('audio/') || /\.(mp3|wav|m4a|aac|ogg|opus|flac|webm|aiff?)$/i.test(file.name));
}

export function TriviaVolume({ label, value, onChange }: {
  label: string; value: number; onChange: (value: number) => void;
}) {
  return <label className={styles.volume}>
    <span>{label}</span>
    <input type="range" min="0" max="100" value={value} aria-label={label}
      aria-valuetext={`${value}%`} onChange={event => onChange(Number(event.currentTarget.value))} />
    <output aria-hidden="true">{value}%</output>
  </label>;
}

export default function TriviaBackgroundMusic({ audio, blocked }: {
  audio: RefObject<HTMLAudioElement | null>;
  blocked: boolean;
}) {
  const playlist = useRef<Track[]>([]);
  const index = useRef(0);
  const shuffleRemaining = useRef<number[]>([]);
  const [shuffle, setShuffle] = useState(false);
  const attempt = useRef(0);
  const [track, setTrack] = useState<Track>();
  const [count, setCount] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [error, setError] = useState('');
  const [volume, setVolume] = useState(25);

  const play = useCallback(async (element: HTMLAudioElement) => {
    const request = ++attempt.current;
    setError('');
    try {
      await element.play();
    } catch (cause) {
      if (request !== attempt.current || (cause instanceof DOMException && cause.name === 'AbortError')) return;
      setEnabled(false);
      setError('Could not play background music. Press Play to try again or choose another file.');
    }
  }, []);

  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    if (blocked || !enabled) {
      attempt.current++;
      element.pause();
    } else if (element.paused) {
      void play(element);
    }
  }, [audio, blocked, enabled, play]);

  useEffect(() => {
    const element = audio.current;
    if (element) element.volume = .25;
    return () => {
      attempt.current++;
      element?.pause();
      element?.removeAttribute('src');
      element?.load();
      playlist.current.forEach(item => URL.revokeObjectURL(item.url));
      playlist.current = [];
    };
  }, [audio]);

  function selectFiles(files: File[]) {
    const accepted = files.filter(isTriviaAudioFile);
    if (!accepted.length) {
      setError('Choose a non-empty audio file such as MP3 or WAV.');
      return;
    }
    const element = audio.current;
    if (!element) return;
    attempt.current++;
    element.pause();
    setEnabled(false);
    const previous = playlist.current;
    playlist.current = accepted.map(file => ({ name: file.name, url: URL.createObjectURL(file) }));
    index.current = shuffle ? Math.floor(Math.random() * accepted.length) : 0;
    shuffleRemaining.current = accepted.map((_, position) => position).filter(position => position !== index.current);
    element.src = playlist.current[index.current].url;
    previous.forEach(item => URL.revokeObjectURL(item.url));
    setTrack(playlist.current[index.current]);
    setCount(accepted.length);
    setError(accepted.length < files.length ? 'Some files were skipped because they aren’t supported audio files.' : '');
  }

  function toggle() {
    const element = audio.current;
    if (!element || !playlist.current.length) return;
    if (enabled) {
      attempt.current++;
      element.pause();
      setEnabled(false);
    } else {
      setEnabled(true);
      if (!blocked) void play(element);
    }
  }

  function advanceTrack() {
    const element = audio.current;
    if (!element || !playlist.current.length) return;
    attempt.current++;
    if (shuffle && playlist.current.length > 1) {
      const remaining = shuffleRemaining.current;
      if (!remaining.length) {
        shuffleRemaining.current = playlist.current.map((_, position) => position);
        const offset = Math.floor(Math.random() * (playlist.current.length - 1));
        const next = offset >= index.current ? offset + 1 : offset;
        index.current = shuffleRemaining.current.splice(next, 1)[0];
      } else {
        index.current = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
      }
    } else {
      index.current = (index.current + 1) % playlist.current.length;
    }
    const next = playlist.current[index.current];
    element.src = next.url;
    setTrack(next);
    setError('');
    if (enabled && !blocked) void play(element);
  }

  return <section className={styles.music} aria-label="Background music">
    <audio ref={audio} preload="metadata" onEnded={advanceTrack} />
    <div className={styles.heading}>
      <h3>Background music</h3>
      {track && <span title={track.name}>{index.current + 1}/{count} · {track.name}</span>}
    </div>
    <div className={styles.controls}>
      <label className={`sv-btn sv-btn-secondary ${styles.fileButton}`}>
        {track ? 'Replace music files' : 'Choose music files'}
        <input type="file" accept={triviaAudioAccept} multiple onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (files.length) selectFiles(files);
        }} />
      </label>
      <label className={`sv-btn sv-btn-secondary ${styles.fileButton}`}>
        Choose music folder
        <input type="file" ref={input => { input?.setAttribute('webkitdirectory', ''); }} multiple onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (files.length) selectFiles(files.sort((a, b) => a.webkitRelativePath.localeCompare(b.webkitRelativePath, undefined, { numeric: true })));
        }} />
      </label>
      <button type="button" className={`sv-btn ${shuffle ? 'sv-btn-primary' : 'sv-btn-secondary'}`}
        aria-pressed={shuffle} onClick={() => {
          shuffleRemaining.current = playlist.current.map((_, position) => position).filter(position => position !== index.current);
          setShuffle(!shuffle);
        }}>
        Shuffle
      </button>
      {track && <button type="button" className={`sv-btn ${enabled ? 'sv-btn-secondary' : 'sv-btn-primary'}`} onClick={toggle}>
        {enabled ? 'Pause background music' : 'Play background music'}
      </button>}
      {count > 1 && <button type="button" className="sv-btn sv-btn-secondary" onClick={advanceTrack}>
        Skip song
      </button>}
      <TriviaVolume label="Background volume" value={volume} onChange={level => {
        setVolume(level);
        if (audio.current) audio.current.volume = level / 100;
      }} />
    </div>
    <p role="status">{error || (enabled && blocked ? 'Background music will resume automatically.' : '')}</p>
  </section>;
}
