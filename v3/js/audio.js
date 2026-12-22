// Original two-part tune and short effects, synthesised in the browser.
// Audio starts only after the player has used a control.
function makeSound() {
  let ctx,
    bus,
    music,
    beat = 0,
    playing = false,
    muted = false;
  const melody = [
    76, 0, 79, 0, 83, 0, 0, 79, 81, 0, 76, 0, 74, 0, 0, 0, 72, 0, 76, 0, 79, 0, 81, 0, 74, 0, 71, 0, 67,
    0, 0, 0,
  ];
  function note(key, delay = 0, length = 0.25, vol = 0.07, wave = 'sine', endKey = null, output = bus) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const time = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    const hz = (k) => 440 * 2 ** ((k - 69) / 12);
    osc.frequency.setValueAtTime(hz(key), time);
    if (endKey !== null) osc.frequency.exponentialRampToValueAtTime(hz(endKey), time + length * 0.85);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(vol, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(gain).connect(output);
    osc.start(time);
    osc.stop(time + length + 0.03);
  }
  function tick() {
    if (!playing || muted || document.hidden) return;
    if (beat % 8 === 0) note([48, 53, 45, 43][beat / 8], 0, 2.25, 0.09, 'sine', null, music);
    if (melody[beat]) note(melody[beat], 0, 1, 0.036, 'sine', null, music);
    beat = (beat + 1) % melody.length;
  }
  function levels() {
    if (!ctx) return;
    bus.gain.setTargetAtTime(muted || document.hidden ? 0 : 0.8, ctx.currentTime, 0.012);
    music.gain.setTargetAtTime(playing ? 1 : 0, ctx.currentTime, 0.035);
  }
  function unlock() {
    if (muted) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bus = ctx.createGain();
        bus.connect(ctx.destination);
        music = ctx.createGain();
        music.connect(bus);
        levels();
        setInterval(tick, 330);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch {
      /* The game can also run silently. */
    }
  }
  document.addEventListener('visibilitychange', levels);
  function effect(name) {
    if (name === 'collect') {
      note(84, 0, 0.18, 0.078);
      note(91, 0.08, 0.24, 0.062);
    }
    if (name === 'soft') note(65, 0, 0.21, 0.033, 'sine', 60);
    if (name === 'level') [72, 76, 79, 84, 88].forEach((p, i) => note(p, 0.38 + i * 0.09, 0.32, 0.056));
    if (name.startsWith('cue')) note([60, 65, 69][Number(name.slice(3))], 0, 0.44, 0.15);
    if (name === 'move') note(79, 0, 0.14, 0.055, 'sine', 83);
    if (name === 'go') [67, 72, 76].forEach((p, i) => note(p, i * 0.085, 0.34));
    if (name === 'launch') {
      note(36, 0, 0.63, 0.13, 'triangle', 72);
      note(48, 0.06, 0.5, 0.045, 'sine', 88);
    }
    if (name === 'hint') {
      note(74);
      note(69, 0.13, 0.4);
    }
    if (name === 'land') [76, 79, 84].forEach((p, i) => note(p, 0.115 * i, 0.42, 0.08));
    if (name === 'end') [60, 64, 67, 72, 76, 79, 84].forEach((p, i) => note(p, i * 0.12, 0.72, 0.11));
  }
  return {
    unlock,
    effect,
    music(on) {
      playing = on;
      levels();
    },
    mute(on) {
      muted = on;
      levels();
      if (!on) unlock();
    },
  };
}
