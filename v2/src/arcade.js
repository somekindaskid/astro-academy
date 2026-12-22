// The arcade only awards XP. The maths score is calculated in game.js.
const Arcade = (() => {
  const baseXP = 20,
    pickupXP = 2,
    radius = 123;
  const items = [
    ['rocket', 'Rocket', 'ship', 1],
    ['saucer', 'Saucer', 'ship', 2],
    ['jet', 'Jet', 'ship', 5],
    ['satellite', 'Satellite', 'ship', 8],
    ['sparkles', 'Stardust', 'trail', 1],
    ['fire', 'Flames', 'trail', 4],
    ['bubbles', 'Bubbles', 'trail', 7],
    ['heart', 'Hearts', 'trail', 9],
    ['astronaut', 'Astro', 'pilot', 1],
    ['robot', 'Robot', 'pilot', 3],
    ['cat', 'Cosmo', 'pilot', 6],
    ['alien', 'Nova', 'pilot', 10],
  ].map(([id, name, slot, level]) => ({ id, name, slot, level }));
  const slots = ['ship', 'trail', 'pilot'];
  const level = (xp) => (xp < 20 ? 1 : 2 + Math.floor((xp - 20) / 30));
  const threshold = (n) => (n <= 1 ? 0 : 20 + (n - 2) * 30);
  const prize = (n) => items.find((item) => item.level === n && n > 1);
  function profile(input) {
    const xp = Number.isSafeInteger(input?.xp) && input.xp >= 0 && input.xp < 1e10 ? input.xp : 0;
    const result = { xp };
    for (const slot of slots) {
      const available = items.filter((i) => i.slot === slot && i.level <= level(xp));
      result[slot] = (available.find((i) => i.id === input?.[slot]) || available[0]).id;
    }
    return result;
  }
  function equip(data, id) {
    const item = items.find((i) => i.id === id);
    if (!item || level(data.xp) < item.level) return false;
    data[item.slot] = item.id;
    return true;
  }
  const games = [
    { name: 'Gem Dash', icon: 'gem', text: 'Steer your ship under the falling gems.' },
    { name: 'Planet Echo', icon: 'earth', text: 'Watch the planets light up, then repeat the order.' },
    { name: 'Star Launch', icon: 'star', text: 'Launch when the moving star is above your ship.' },
  ];
  const worlds = ['earth', 'moon', 'saturn'];
  const lanes = [385, 720, 1055];
  // Start on a different lane each time. No two consecutive cues are alike.
  function prepare(mission, random = Math.random) {
    const type = mission % 3;
    const stage = Math.floor(mission / 3);
    const count = type === 1 ? 3 + stage : 5;
    const pattern = [Math.floor(random() * 3)];
    while (pattern.length < count) pattern.push((pattern.at(-1) + 1 + Math.floor(random() * 2)) % 3);
    return {
      type,
      stage,
      count,
      pattern,
      info: games[type],
      phase: 'ready',
      elapsed: 0,
      selected: 1,
      turn: 0,
      hits: 0,
      flash: -1,
      launchX: 720,
      lastHit: false,
      showFor: 0,
      bursts: [],
      x: 720,
    };
  }
  function begin(g) {
    if (g.phase !== 'ready') return;
    g.phase = ['dash', 'watch', 'aim'][g.type];
    g.elapsed = 0;
  }
  function cue(g) {
    if (g.phase !== 'watch') return -1;
    const i = Math.floor(g.elapsed / 0.85);
    return g.elapsed % 0.85 < 0.66 && i < g.count ? g.pattern[i] : -1;
  }
  function drop(g, i) {
    const spacing = 1.14 - g.stage * 0.08;
    const duration = 1.66 - g.stage * 0.1;
    return (g.elapsed - i * spacing) / duration;
  }
  function starX(g) {
    // Reflected movement. Players can wait for the next pass without a time limit.
    const interval = 1.9 - 0.12 * g.stage;
    const ratio = 1 - Math.abs(((g.elapsed / interval) % 2) - 1);
    return 720 + (ratio - 0.5) * 852 * (g.turn % 2 ? -1 : 1);
  }
  function attempt(g, correct, x, y) {
    g.turn++;
    g.lastHit = correct;
    g.showFor = 0.4;
    if (correct) {
      g.hits++;
      g.bursts.push({ x, y, time: 0 });
    }
    if (g.turn === g.count) {
      g.phase = 'settle';
      g.elapsed = 0;
    }
  }
  function choose(g, lane) {
    if (!['dash', 'repeat'].includes(g.phase) || ![0, 1, 2].includes(lane)) return;
    g.selected = lane;
  }
  function trigger(g) {
    if (g.phase === 'repeat') {
      const right = g.selected === g.pattern[g.turn];
      attempt(g, right, lanes[g.selected], 413);
    } else if (g.phase === 'aim') {
      g.launchX = starX(g);
      g.phase = 'shoot';
      g.elapsed = 0;
    }
  }
  function replayPattern(g) {
    if (g.phase === 'repeat') {
      g.phase = 'watch';
      g.elapsed = 0;
      g.flash = -1;
    }
  }
  function tick(g, dt, reduced = false) {
    if (g.phase === 'ready' || g.phase === 'done') return;
    g.elapsed += dt;
    g.showFor = Math.max(0, g.showFor - dt);
    g.bursts = g.bursts.filter((b) => (b.time += dt) < 0.52);
    g.x += (lanes[g.selected] - g.x) * (reduced ? 1 : 1 - Math.exp(-20 * dt));
    switch (g.phase) {
      case 'dash':
        if (drop(g, g.turn) >= 1) {
          const target = g.pattern[g.turn];
          attempt(g, target === g.selected, lanes[target], 538);
        }
        break;
      case 'watch':
        g.flash = cue(g);
        if (g.elapsed >= g.count * 0.85 + 0.1) g.phase = 'repeat';
        break;
      case 'shoot':
        if (g.elapsed >= 0.35) {
          const hit = Math.abs(g.launchX - 720) <= radius;
          g.phase = 'aim';
          g.elapsed = 0;
          attempt(g, hit, g.launchX, 346);
        }
        break;
      case 'settle':
        if (g.elapsed >= 0.55) g.phase = 'done';
        break;
    }
  }
  return {
    baseXP,
    pickupXP,
    radius,
    slots,
    items,
    level,
    threshold,
    prize,
    profile,
    equip,
    prepare,
    begin,
    choose,
    trigger,
    replayPattern,
    tick,
    drop,
    starX,
    lanes,
    worlds,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Arcade;
