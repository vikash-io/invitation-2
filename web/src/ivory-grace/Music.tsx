import { useEffect, useRef, useState } from "react";
import { Music2, Pause } from "lucide-react";

// A quiet, original broken-chord accompaniment. Only play on guest request.
function startMusic() {
  const audio = new AudioContext();
  const master = audio.createGain();
  master.gain.value = 0.14;
  master.connect(audio.destination);
  const chords = [
    [50, 57, 62, 66, 69, 66, 64, 57],
    [47, 54, 62, 66, 71, 69, 66, 62],
    [43, 50, 59, 62, 69, 67, 62, 59],
    [45, 52, 57, 64, 66, 64, 61, 57],
    [50, 57, 62, 66, 73, 74, 69, 66],
    [42, 49, 57, 61, 69, 66, 64, 61],
    [43, 50, 59, 62, 67, 66, 62, 59],
    [45, 52, 61, 64, 69, 64, 61, 57],
  ];
  // A pair of soft bells, with shorter decays for the higher partials.
  [293.66, 440].forEach((root, i) => {
    const strike = audio.currentTime + i * 1.44;
    [1, 2, 2.99, 4.17, 5.43].forEach((ratio, n) => {
      const tone = audio.createOscillator();
      const level = audio.createGain();
      const end = strike + 5.5 / (1 + n * 0.43);
      tone.frequency.value = root * ratio;
      level.gain.setValueAtTime(0, strike);
      level.gain.linearRampToValueAtTime(0.32 / (1 + n * n), strike + 0.015);
      level.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(level).connect(master);
      tone.start(strike);
      tone.stop(end);
    });
  });
  let bar = 0;
  let next = audio.currentTime + 2.88;
  function schedule() {
    if (next > audio.currentTime + 1) return;
    next = Math.max(next, audio.currentTime);
    chords[bar].forEach((note, index) => {
      const at = next + index * 0.48;
      const voice = audio.createOscillator();
      const volume = audio.createGain();
      voice.frequency.value = 440 * 2 ** ((note - 69) / 12);
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(index % 4 ? 0.48 : 0.72, at + 0.04);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 3.8);
      voice.connect(volume).connect(master);
      voice.start(at);
      voice.stop(at + 4);
    });
    next += 8 * 0.48;
    bar = (bar + 1) % chords.length;
  }
  schedule();
  const timer = window.setInterval(schedule, 500);
  return () => {
    clearInterval(timer);
    master.gain.setTargetAtTime(0, audio.currentTime, 0.04);
    window.setTimeout(() => void audio.close(), 220);
  };
}

export function Music({ tamil }: { tamil: boolean }) {
  const stop = useRef<ReturnType<typeof startMusic> | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stop.current?.(), []);
  const label = playing
    ? tamil
      ? "இசையை நிறுத்து"
      : "Pause music"
    : tamil
      ? "இசையை இயக்கு"
      : "Play music";
  return (
    <button
      aria-label={label}
      aria-pressed={playing}
      title={label}
      onClick={() => {
        if (stop.current) {
          stop.current();
          stop.current = null;
        } else {
          stop.current = startMusic();
        }
        setPlaying(!!stop.current);
      }}
    >
      {playing ? <Pause size={17} /> : <Music2 size={18} />}
    </button>
  );
}
