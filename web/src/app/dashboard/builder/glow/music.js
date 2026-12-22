export function soundtrack() {
  let timer;
  function ring() {
    if (sound?.state === "running") chime();
  }
  let sound, master;
  function tone(m, at, volume, length) {
    const wave = sound.createOscillator(),
      g = sound.createGain();
    wave.frequency.value = 440 * 2 ** ((m - 69) / 12);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(volume, at + 0.042);
    g.gain.exponentialRampToValueAtTime(0.00001, at + length);
    wave.connect(g).connect(master);
    wave.start(at);
    wave.stop(at + length + 0.01);
  }
  function chime() {
    [76, 81, 85, 88, 92].forEach((n, j) =>
      tone(n, sound.currentTime + j * 0.16, 0.16, 3),
    );
  }
  function play() {
    sound = new AudioContext();
    master = sound.createGain();
    master.gain.value = 0.24;
    master.connect(sound.destination);
    const delay = sound.createDelay();
    delay.delayTime.value = 0.455;
    const echo = sound.createGain();
    echo.gain.value = 0.31;
    master.connect(delay).connect(echo);
    echo.connect(delay);
    echo.connect(sound.destination);
    const waves = sound.createBuffer(1, sound.sampleRate * 9, sound.sampleRate),
      buf = waves.getChannelData(0);
    for (let i = 0; i < buf.length; i++)
      buf[i] =
        (Math.random() - 0.5) *
        (0.38 + 0.31 * Math.sin((i / buf.length) * 2 * Math.PI));
    const ocean = sound.createBufferSource();
    ocean.buffer = waves;
    ocean.loop = true;
    const lp = sound.createBiquadFilter();
    lp.frequency.value = 580;
    ocean.connect(lp).connect(master);
    ocean.start();
    const bars = [
      [50, 57, 66, 69, 76, 73, 69, 66],
      [45, 52, 61, 64, 71, 69, 64, 61],
      [47, 54, 62, 66, 73, 78, 76, 69],
      [43, 50, 59, 62, 71, 69, 66, 64],
    ];
    let next = sound.currentTime + 0.03,
      i = 0;
    const tick = () => {
      while (next < sound.currentTime + 0.55) {
        const note = bars[Math.floor(i / 8) % 4][i % 8];
        tone(note, next, i % 4 === 0 ? 0.3 : 0.18, 3.6);
        tone(note + 12, next, 0.032, 1.25);
        if (i % 8 === 0) tone(note - 12, next, 0.16, 5.6);
        next += 0.455;
        i++;
      }
    };
    tick();
    timer = setInterval(tick, 300);
  }

  return {
    ring,
    toggle() {
      if (!sound) play();
      else if (sound.state === "running") sound.suspend();
      else sound.resume();
    },
    dispose() {
      clearInterval(timer);
      sound?.close();
    },
  };
}
