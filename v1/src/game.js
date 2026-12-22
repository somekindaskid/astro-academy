// Astro Academy v1. All positions use a 1440 by 810 playfield.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'),
    screen = $('screen'),
    tools = $('tools'),
    overlay = $('overlay');
  const sound = makeSound();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    stage.style.setProperty('--fit', Math.min(innerWidth / 1440, innerHeight / 810));
  }
  resize();
  window.addEventListener('resize', resize);

  function read(key) {
    try {
      return localStorage.getItem('astro.v1.' + key);
    } catch {
      return null;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem('astro.v1.' + key, String(value));
    } catch {
      /* Use session state. */
    }
  }
  let best = Math.max(0, Math.min(18, Number(read('best')) || 0));
  let muted = read('mute') === 'true';
  if (muted) sound.mute(true);
  let mode = 'menu',
    popup = '',
    questions = [],
    index = 0,
    selected = 0;
  let missed = false,
    stars = 0,
    rewards = [],
    hasPlayed = false,
    record = false;
  let flightTime = 0,
    shipX = 0,
    clock = 0;
  const current = () => questions[index];
  const lanes = () => (current().choices.length === 2 ? [416, 1024] : [303, 720, 1137]);
  const say = (text) => {
    $('announce').textContent = text;
  };
  const pic = (name, size = 54, css = '') =>
    `<img class="${css}" alt="" src="${ART[name]}" width="${size}" height="${size}" draggable="false">`;
  const button = (action, label, style = 'action', icon = '') =>
    `<button type="button" class="${style}" data-do="${action}">${icon ? pic(icon, 47) : ''}${label}</button>`;

  function toolbar() {
    const during = mode !== 'menu';
    const label = muted ? 'Turn sound on' : 'Mute sound';
    tools.innerHTML =
      (during
        ? `<div class="score" aria-label="${stars} of 18 stars">${pic('star', 55)}${stars}<small>/ 18</small></div>`
        : '') +
      `<button type="button" data-do="sound" class="circle" aria-label="${label}" title="${label} (M)">${pic(muted ? 'mute' : 'speaker', 46)}</button>` +
      (during
        ? `<button type="button" class="circle" data-do="pause" aria-label="Pause game" title="Pause game (Esc)">${pic('pause', 47)}</button>`
        : '');
  }

  function hidePanel() {
    popup = '';
    overlay.hidden = true;
    overlay.innerHTML = '';
    tools.inert = false;
    screen.inert = false;
    sound.music(mode !== 'menu');
  }
  function panel(name, content) {
    popup = name;
    screen.inert = true;
    tools.inert = true;
    overlay.innerHTML = `<div class="dialog">${content}</div>`;
    overlay.hidden = false;
    sound.music(false);
    const heading = $('heading');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.style.outline = 'none';
  }

  function menu() {
    mode = 'menu';
    hidePanel();
    toolbar();
    screen.className = '';
    screen.innerHTML = `
    <div class="personal">${pic('trophy', 68)}<div><span>Best score</span><b>${best} / 18</b></div></div>
    <div class="menu">
      <h1 class="logo"><span class="astro">Astro</span> <span class="academy">Academy</span></h1>
      ${button('start', 'Play', 'action start', 'play')}
      ${button('help', 'How to play', 'textBtn', 'controller')}
    </div>
    ${button('credits', 'Credits', 'creditsBtn textBtn')}`;
    say('Astro Academy. Press Enter to start a game. Press H for instructions.');
  }

  function help() {
    panel(
      'help',
      `<h2 id="heading">How to play</h2>
    <div class="steps">
      ${pic('earth', 78)}<p>Find the answer to the maths question.</p>
      ${pic('rocket', 78)}<p>Choose an answer with <kbd>←</kbd> <kbd>→</kbd> or tap it. Press <kbd>Space</kbd> to launch.</p>
      ${pic('bulb', 78)}<p>Press <kbd>H</kbd> for a free hint. You can always try again.</p>
      ${pic('star', 78)}<p>Earn two stars on your first try or one after a mistake.</p>
    </div>
    <p class="small">Nine missions. No timer. Can you collect all 18 stars?</p>
    <div class="buttons">${button('start', 'Play', 'action', 'play')}${button('home', 'Back', 'textBtn')}</div>`,
    );
  }

  function credits() {
    panel(
      'credits',
      `<h2 id="heading">Credits</h2>
    ${pic('astronaut', 135)}
    <p>Emoji artwork by OpenMoji contributors<br>openmoji.org · CC BY-SA 4.0</p>
    <p>Game engine by the KAPLAY team<br>Fredoka typeface by the Fredoka Project</p>
    <p class="small">The space background is AI-generated concept art.<br>Music and effects play through Web Audio.</p>
    ${button('home', 'Back to menu', 'action sea')}`,
    );
  }

  function start() {
    questions = Maths.missions(hasPlayed);
    index = 0;
    stars = 0;
    rewards = [];
    record = false;
    sound.effect('go');
    beginMission();
  }

  function beginMission() {
    mode = 'choose';
    selected = 0;
    missed = false;
    shipX = lanes()[0];
    flightTime = 0;
    hidePanel();
    toolbar();
    const q = current();
    screen.className = '';
    screen.innerHTML = `
    <div class="roundInfo">Mission ${index + 1} / 9<span>${Maths.sectors[q.sector]}</span></div>
    <h1 class="sum">${q.prompt}</h1>
    ${q.choices.map((n, i) => `<button class="choice" data-do="pick" data-index="${i}" aria-pressed="${i === selected}" style="left:${lanes()[i]}px"><span class="answerText">${n}</span></button>`).join('')}
    <div id="controls">
      ${button('hint', 'Hint', 'action sea', 'bulb')}
      <div class="keys"><kbd>←</kbd><kbd>→</kbd> Choose <kbd>Space</kbd> Launch</div>
      ${button('launch', 'Launch', 'action', 'rocket')}
    </div>`;
    say(
      `Mission ${index + 1}. ${q.prompt} Choices are ${q.choices.join(', ')}. ${q.choices[0]} selected.`,
    );
  }

  function select(i) {
    if (mode !== 'choose' || popup) return;
    const count = current().choices.length;
    selected = (i + count) % count;
    screen
      .querySelectorAll('.choice')
      .forEach((b, n) => b.setAttribute('aria-pressed', String(n === selected)));
    sound.effect('move');
    say(current().choices[selected] + ' selected. Press Space to launch.');
  }

  function lock(on) {
    screen.classList.toggle('flying', on);
    screen.querySelectorAll('button').forEach((b) => (b.disabled = on));
  }

  function launch() {
    if (mode !== 'choose' || popup) return;
    mode = 'outbound';
    flightTime = 0;
    shipX = lanes()[selected];
    lock(true);
    sound.effect('launch');
  }

  function diagram(q) {
    const d = q.diagram;
    const group = (n, size = 51, css = '') =>
      Array.from({ length: n }, () => pic('star', size, css)).join('');
    if (d.kind === 'array') {
      const row = `<div class="row">${group(d.columns, 45)}</div>`;
      return `<div class="matrix" role="img" aria-label="${d.rows} rows of ${d.columns} stars">${row.repeat(d.rows)}</div>`;
    }
    if (d.add) {
      const ten = group(q.a) + pic('star', 51, 'extra') + group(d.amount - 1);
      return `<div class="matrix" aria-hidden="true"><div class="row">${ten}</div><div class="row">${group(d.rest)}</div></div>`;
    }
    return `<div class="matrix" aria-hidden="true"><div class="row">${group(10)}</div><div class="row">${group(d.amount, 51, 'taken')}</div></div>`;
  }

  function hint(wrong) {
    const q = current();
    if (!wrong) sound.effect('hint');
    panel(
      'hint',
      `<div class="tip">${pic('bulb', 54)}${wrong ? 'Try another landing' : 'Free hint'}</div>
    <h2 id="heading">${q.prompt}</h2>
    ${diagram(q)}
    <p class="solution"><strong>${q.hint[0]}</strong></p>
    <p>${q.hint[1]}</p>
    <div class="buttons">${button('resume', wrong ? 'Try again' : 'Back to the rocket', 'action sea')}</div>
    <p class="small">Press Enter to continue</p>`,
    );
    say((wrong ? 'Try again. ' : 'Hint. ') + q.hint.join('. '));
  }

  function landed() {
    if (mode !== 'outbound') return;
    const q = current();
    if (q.choices[selected] !== q.answer) {
      missed = true;
      mode = 'returning';
      flightTime = 0;
      sound.effect('hint');
      return;
    }
    mode = 'won';
    const points = missed ? 1 : 2;
    stars += points;
    rewards.push(points);
    toolbar();
    sound.effect('land');
    const end = index === questions.length - 1;
    if (end) {
      record = stars > best;
      best = Math.max(stars, best);
      save('best', best);
      hasPlayed = true;
    }
    const equation = q.prompt.replace('?', String(q.answer));
    const nextLabel = end ? 'See results' : 'Next mission';
    const sectorEnd = !end && index % 3 === 2;
    panel(
      'won',
      `<div class="bonus">${pic('star', 113).repeat(points)}</div>
    <h2 id="heading">${missed ? 'You got it!' : 'Perfect landing!'}</h2>
    <p class="equation">${equation}</p>
    <p>${q.explanation}</p>
    <p class="small">${points === 2 ? '2 stars for getting it right first time' : '1 star for finding the right answer'}${sectorEnd ? ' · Up next, ' + Maths.sectors[q.sector + 1] : ''}</p>
    <div class="buttons">${button('next', nextLabel)}</div>
    <p class="small">Press Enter to continue</p>`,
    );
    say(
      `${equation}. ${points} ${points === 1 ? 'star' : 'stars'}. ${stars} in total. Press Enter to continue.`,
    );
  }

  function finish() {
    mode = 'end';
    sound.effect('end');
    const values = Maths.sectors
      .map((title, s) => {
        const sum = rewards.slice(s * 3, s * 3 + 3).reduce((a, b) => a + b, 0);
        return `<div>${title}<b>${sum} / 6</b></div>`;
      })
      .join('');
    panel(
      'end',
      `<h2 id="heading">All nine missions complete!</h2>
    <div class="result">${pic('trophy', 159)}<div class="total">${stars} / 18</div>${pic('star', 125)}</div>
    <p>${record ? 'New personal best!' : 'Your best score is ' + best + ' out of 18.'}</p>
    <div class="values">${values}</div>
    <div class="buttons">${button('start', 'Play again', 'action', 'retry')}${button('home', 'Main menu', 'textBtn', 'home')}</div>
    <p class="small">Play again for new questions. Press Enter to start.</p>`,
    );
    say('Game complete. You earned ' + stars + ' stars. Personal best ' + best + '.');
  }

  function pause() {
    if (popup || mode === 'menu') return;
    panel(
      'pause',
      `<h2 id="heading">Game paused</h2>
    <p>Mission ${index + 1} of 9 · ${stars} ${stars === 1 ? 'star' : 'stars'}</p>
    <div class="buttons">${button('resume', 'Continue', 'action', 'play')}${button('home', 'Main menu', 'textBtn', 'home')}</div>
    <p class="small">Returning to the menu ends this flight.</p>`,
    );
  }

  function act(action, n) {
    sound.unlock();
    if (action === 'sound') {
      muted = !muted;
      save('mute', muted);
      sound.mute(muted);
      toolbar();
      say(muted ? 'Sound off' : 'Sound on');
      return;
    }
    switch (action) {
      case 'start':
        start();
        break;
      case 'help':
        help();
        break;
      case 'credits':
        credits();
        break;
      case 'home':
        menu();
        break;
      case 'resume':
        hidePanel();
        break;
      case 'pick':
        select(n);
        break;
      case 'launch':
        launch();
        break;
      case 'pause':
        pause();
        break;
      case 'hint':
        if (mode === 'choose' && !popup) hint(false);
        break;
      case 'next':
        if (popup !== 'won') return;
        if (index === questions.length - 1) finish();
        else {
          index++;
          beginMission();
        }
        break;
    }
  }
  stage.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (e.detail > 0) b.blur();
    act(b.dataset.do, Number(b.dataset.index));
  });

  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (!['m', 'h', 'enter', ' ', 'escape', 'arrowleft', 'arrowright'].includes(key)) return;
    const focused = document.activeElement;
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (key === 'enter' && focused?.tagName === 'BUTTON') {
      e.preventDefault();
      focused.click();
      return;
    }
    if (key === ' ' && focused?.tagName === 'BUTTON' && focused.dataset.do !== 'pick') {
      e.preventDefault();
      focused.click();
      return;
    }
    e.preventDefault();
    if (key === 'm') return act('sound');
    if (popup) {
      if (key === 'escape') {
        if (popup === 'pause' || popup === 'hint') act('resume');
        if (['help', 'credits', 'end'].includes(popup)) act('home');
        return;
      }
      if (key === 'enter') {
        const next = {
          pause: 'resume',
          hint: 'resume',
          help: 'start',
          credits: 'home',
          won: 'next',
          end: 'start',
        };
        act(next[popup]);
      }
      return;
    }
    if (mode === 'menu') {
      if (key === 'enter' || key === ' ') act('start');
      if (key === 'h') act('help');
      return;
    }
    if (key === 'escape') return act('pause');
    if (mode !== 'choose') return;
    if (key === 'arrowleft' || key === 'arrowright') {
      if (focused?.tagName === 'BUTTON') focused.blur();
      act('pick', selected + (key === 'arrowleft' ? -1 : 1));
    }
    if (key === ' ') act('launch');
    if (key === 'h') act('hint');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  // KAPLAY controls the clock, animation and sprite rendering. Menu buttons
  // and equations use native text so that keyboard focus remains available.
  const smooth = (t) => t * t * (3 - 2 * t);
  const duration = () => (reduced ? 0.12 : mode === 'returning' ? 0.49 : 0.68);
  function update(dt) {
    if (popup) return;
    clock += dt;
    if (mode === 'choose') {
      shipX += (lanes()[selected] - shipX) * (reduced ? 1 : 1 - Math.exp(-17 * dt));
    }
    if (mode === 'outbound' || mode === 'returning') {
      flightTime += dt;
      if (flightTime >= duration()) {
        if (mode === 'outbound') landed();
        else {
          mode = 'choose';
          lock(false);
          hint(true);
        }
      }
    }
  }

  function paint(sprite) {
    const t = reduced ? 0 : clock;
    if (mode === 'menu') {
      // All foreground artwork, including the little glints, is OpenMoji.
      sprite('saturn', 1234, 169 + Math.sin(t * 0.8) * 9, 192, 7 * Math.sin(t * 0.56));
      sprite('earth', 126, 566 + Math.cos(t * 0.8) * 11, 221, -16 + 4 * Math.sin(t * 0.39));
      sprite('sparkles', 244, 220, 78 + Math.sin(t * 1.35) * 7, 12);
      sprite('sparkles', 768, 151, 65 + Math.cos(t * 1.56) * 8, -8);
      sprite('sparkles', 1250, 481, 82 + Math.cos(t * 1.6) * 6, -7);
      sprite('sparkles', 934, 253, 51 + Math.sin(t * 2) * 6, 0);
      sprite(
        'rocket',
        1037 + Math.sin(t * 0.85) * 10,
        419 + Math.sin(t * 1.65) * 14,
        427,
        -8 + Math.sin(t * 0.9) * 3,
      );
      sprite('astronaut', 1131, 697 + Math.sin(t * 1.45) * 3, 147, 6);
      return;
    }
    const targets = lanes();
    const flying = ['outbound', 'returning', 'won', 'end'].includes(mode);
    for (let i = 0; i < targets.length; i++) {
      const x = targets[i];
      const picked = i === selected;
      const size = picked ? 242 : 212;
      sprite(
        ['earth', 'moon', 'saturn'][i],
        x,
        308 + 5 * Math.sin(t * 1.7 + i),
        size,
        (i === 2 ? 6 : 2) * Math.sin(t * 0.78 + i),
      );
      if (picked && !flying) sprite('sparkles', x + 106, 230 + Math.sin(t * 2) * 4, 56, 9);
    }
    let progress = 0;
    if (mode === 'outbound') progress = Math.min(1, flightTime / duration());
    if (mode === 'returning') progress = 1 - Math.min(1, flightTime / duration());
    if (mode === 'won' || mode === 'end') progress = 1;
    const p = smooth(progress);
    const y = 606 - 285 * p + Math.sin(t * 2.4) * 5 * (1 - p);
    const lean = Math.max(-21, Math.min(21, (targets[selected] - shipX) * 0.06));
    const angle = mode === 'returning' ? 135 : -45 + lean;
    sprite('rocket', shipX, y, 154 - p * 60, angle);
    if (flying && !reduced && progress > 0.18)
      sprite('sparkles', shipX, y + 84, 44 + Math.sin(t * 8) * 6, 10);
  }

  const canvas = $('space');
  function useKaplay() {
    const k = window.kaplay({
      canvas,
      width: 1440,
      height: 810,
      pixelDensity: 1,
      global: false,
      debug: false,
      focus: false,
      loadingScreen: false,
      background: [0, 0, 0, 0],
      texFilter: 'linear',
      touchToMouse: false,
    });
    const names = ['earth', 'moon', 'saturn', 'rocket', 'astronaut', 'sparkles'];
    for (const name of names) k.loadSprite(name, ART[name]);
    k.onUpdate(() => update(Math.min(0.1, k.dt())));
    k.onDraw(() =>
      paint((name, x, y, w, angle) => {
        if (k.getSprite(name))
          k.drawSprite({ sprite: name, pos: k.vec2(x, y), width: w, anchor: 'center', angle });
      }),
    );
  }

  // Some school computers have WebGL disabled. The same rules, controls and
  // flight paths then run on the 2D canvas using the same OpenMoji assets.
  function useCanvas() {
    const ctx = canvas.getContext('2d');
    const images = {};
    for (const [name, src] of Object.entries(ART)) {
      images[name] = new Image();
      images[name].src = src;
    }
    let previous = performance.now();
    function frame(now) {
      update(Math.min(0.1, (now - previous) / 1000));
      previous = now;
      ctx.clearRect(0, 0, 1440, 810);
      paint((name, x, y, size, degrees) => {
        const img = images[name];
        if (!img.naturalWidth) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((degrees * Math.PI) / 180);
        ctx.drawImage(img, -size / 2, -size / 2, size, size);
        ctx.restore();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  menu();
  if (
    window.kaplay &&
    canvas.getContext('webgl', {
      antialias: true,
      depth: true,
      stencil: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
  ) {
    useKaplay();
  } else {
    useCanvas();
  }
})();
