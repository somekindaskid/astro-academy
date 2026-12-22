// Astro Academy v3. All positions use a 1440 by 810 playfield.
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
      return (
        localStorage.getItem('astro.v2.' + key) ??
        (key === 'pilot' ? null : localStorage.getItem('astro.v1.' + key))
      );
    } catch {
      return null;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem('astro.v2.' + key, String(value));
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

  // One profile per browser. Selecting a skin never changes a hit box or the maths.
  let pilot;
  try {
    pilot = Arcade.profile(JSON.parse(read('pilot')));
  } catch {
    pilot = Arcade.profile(null);
  }
  let bonus,
    startXP = 0,
    beforeAnswer = 0;
  function storePilot() {
    save('pilot', JSON.stringify(pilot));
  }
  function grant(amount) {
    const oldLevel = Arcade.level(pilot.xp);
    pilot.xp += amount;
    storePilot();
    if (Arcade.level(pilot.xp) > oldLevel) sound.effect('level');
  }

  function gauge() {
    const level = Arcade.level(pilot.xp);
    const at = Arcade.threshold(level),
      next = Arcade.threshold(level + 1);
    const pct = ((pilot.xp - at) / (next - at)) * 100;
    return `<div class="xpGauge" aria-label="Level ${level}, ${pilot.xp} XP. ${next - pilot.xp} XP until the next level">
      <div><strong>Level ${level}</strong><b>${pilot.xp} XP</b></div>
      <div class="xpBar"><i style="width:${pct}%"></i></div>
    </div>`;
  }

  function hangar() {
    if (mode !== 'menu' && !(mode === 'bonus' && ['done', 'ready'].includes(bonus.phase))) return;
    const level = Arcade.level(pilot.xp);
    const next = Arcade.prize(level + 1);
    const toGo = Arcade.threshold(level + 1) - pilot.xp;
    const rows = Arcade.slots
      .map((slot, s) => {
        const tiles = Arcade.items
          .map((item, i) => {
            if (item.slot !== slot) return '';
            const equipped = pilot[slot] === item.id;
            const locked = level < item.level;
            const status = equipped ? 'Equipped' : locked ? 'Level ' + item.level : 'Equip';
            return `<button type="button" data-do="equip" data-index="${i}" class="swatch"
         aria-pressed="${equipped}" ${locked ? 'disabled' : ''}>
          ${pic(item.id, 81)}<strong>${item.name}</strong>
          <span>${locked ? pic('lock', 20) : ''}${status}</span></button>`;
          })
          .join('');
        return `<div class="rack"><b>${['Ships', 'Trails', 'Co-pilots'][s]}</b>${tiles}</div>`;
      })
      .join('');
    panel(
      'hangar',
      `<div class="hangar">
      <div class="hangarTop"><h2 id="heading">Hangar</h2>${gauge()}</div>
      <div class="fitout">
        <div class="showcase">
           <div class="preview">${pic(pilot.trail, 50, 'tail far')}${pic(pilot.trail, 72, 'tail near')}
             ${pic(pilot.ship, 264, 'hangarShip')}${pic(pilot.pilot, 94, 'hangarPilot')}</div>
           <p class="small">${next ? toGo + ' XP to unlock ' + next.name : 'All cosmetics unlocked'}</p>
        </div>
        <div class="collection">${rows}</div>
      </div>
      <div class="hangarBottom"><p class="small">Pick a look. Your choices save automatically.</p>
      ${button('closeHangar', 'Done', 'action sea', 'tick')}</div>
    </div>`,
    );
  }
  function closeHangar() {
    if (mode === 'menu') menu();
    else {
      hidePanel();
      showReward();
    }
  }
  function putOn(i, keepOpen) {
    const item = Arcade.items[i];
    if (!item || !Arcade.equip(pilot, item.id)) return;
    storePilot();
    sound.effect('move');
    if (keepOpen) {
      hangar();
      overlay.querySelector(`[data-index="${i}"]`)?.focus({ preventScroll: true });
    } else showReward();
    say(item.name + ' equipped.');
  }

  function craft(sprite, x, y, w, tilt, trail, pilotOn = true) {
    // The jet and rocket already point north-east in the original art.
    const facing = ['jet', 'rocket'].includes(pilot.ship) ? -45 : 0;
    if (trail) {
      const a = (tilt * Math.PI) / 180;
      for (let i = 3; i >= 1; i--) {
        const dist = (0.34 + i * 0.14) * w;
        const sway = reduced ? 0 : Math.sin(clock * 7 + i) * 0.035 * w;
        sprite(
          pilot.trail,
          x - Math.sin(a) * dist + sway,
          y + Math.cos(a) * dist,
          w * (0.33 - i * 0.055),
          i * 8,
        );
      }
    }
    sprite(pilot.ship, x, y, w, tilt + facing);
    if (pilotOn)
      sprite(pilot.pilot, x + 0.54 * w, y - 0.02 * w, w * 0.43, reduced ? 0 : Math.sin(clock * 3) * 6);
  }

  function showReward() {
    const g = bonus;
    const q = current();
    const done = g.phase === 'done';
    const level = Arcade.level(pilot.xp);
    const unlocked = level > Arcade.level(beforeAnswer) ? Arcade.prize(level) : null;
    const end = index === questions.length - 1;
    const label = end ? 'See results' : 'Next mission';
    const mathStars = rewards[index];
    const equation = q.prompt.replace('?', String(q.answer));
    let award = '';
    if (unlocked) {
      const isOn = pilot[unlocked.slot] === unlocked.id;
      award = `<div class="unlocked">${pic(unlocked.id, 77)}
        <div><b>${unlocked.name} unlocked!</b><small>Level ${level} · ${{ pilot: 'Co-pilot', ship: 'Ship', trail: 'Trail' }[unlocked.slot]}</small></div>
        <button type="button" data-do="quickEquip" data-index="${Arcade.items.indexOf(unlocked)}" ${isOn ? 'disabled' : ''}>${isOn ? 'Equipped' : 'Equip'}</button>
      </div>`;
    } else {
      const next = Arcade.prize(level + 1);
      award = `<p class="towards">${next ? Arcade.threshold(level + 1) - pilot.xp + ' XP to unlock ' + next.name : 'Level ' + level + ' · All cosmetics unlocked'}</p>`;
    }
    screen.className = 'rewardView';
    screen.innerHTML = `<div class="rewardTop">
      <div class="roundInfo">Mission ${index + 1} / 9<span>${Maths.sectors[q.sector]}</span></div>
      ${gauge()}</div>
      <div class="resultLeft">
        <div class="bonus">${pic('star', 94).repeat(mathStars)}</div>
        <h1>${missed ? 'You got it!' : 'Perfect landing!'}</h1>
        <p class="equation">${equation}</p>
        <p class="worked">${q.explanation}</p>
        <p class="pay">${pic('bolt', 39)} +20 XP for solving it${done ? ' · +' + g.hits * Arcade.pickupXP + ' bonus XP' : ''}</p>
        ${award}
        ${button('hangar', 'Hangar', 'textBtn', 'palette')}
      </div>
      <div class="resultRight">
        <strong class="overline">${done ? 'Bonus complete' : 'Bonus game'}</strong>
        <h2>${g.info.name}</h2>
        <div class="gameArt" aria-hidden="true">${pic(done ? 'medal' : g.info.icon, 149)}
         ${pic('sparkles', 60, 'glintA')}${pic('sparkles', 47, 'glintB')}</div>
        <p>${done ? g.hits + ' out of ' + g.count + ' · ' + g.hits * Arcade.pickupXP + ' bonus XP' : g.info.text}</p>
        <div class="rewardButtons">
        ${done ? button('next', label, 'action', 'play') : button('playBonus', 'Play bonus <kbd>Space</kbd>', 'action', 'controller')}
        ${done ? '<span class="small">Press Enter to continue</span>' : button('next', (end ? 'Skip to results' : 'Skip to next mission') + ' <kbd>Enter</kbd>', 'textBtn nextLink')}
        </div>
      </div>`;
    toolbar();
    say(
      `${equation}. ${stars} stars in total. ${pilot.xp} XP. ${done ? 'Bonus complete. Press Enter.' : g.info.name + '. Press Space to play or Enter to skip.'}`,
    );
  }

  function playBonus() {
    if (mode !== 'bonus' || popup || bonus.phase !== 'ready') return;
    Arcade.begin(bonus);
    sound.effect('go');
    const g = bonus;
    const lanes = Arcade.lanes
      .map(
        (x, i) =>
          `<button type="button" class="lane" data-do="lane" data-index="${i}" style="left:${x}px">
       <span>${g.type === 0 ? ['Left', 'Middle', 'Right'][i] : ['Earth', 'Moon', 'Saturn'][i]}</span></button>`,
      )
      .join('');
    screen.className = 'arcade';
    screen.innerHTML = `<div class="roundInfo">${g.info.name}<span>Bonus game · Mission ${index + 1}</span></div>
     <div class="gameStats"><b id="arcadeCount"></b><span id="bonusXP"></span></div>
     <div id="goal"></div>
     <div class="arcadeField">${g.type === 2 ? '<button class="shootZone" data-do="fire" aria-label="Launch at the star"></button>' : lanes}</div>
     <div id="reaction"></div>
     <div class="arcadeFoot">
       <span id="extras"></span>
       <div id="guide"></div>
       ${button('next', 'Skip', 'textBtn nextLink')}
     </div>`;
    updateHUD();
  }

  function updateHUD() {
    const g = bonus;
    const echo = g.type === 1;
    const watching = g.phase === 'watch';
    $('arcadeCount').textContent =
      (echo ? 'Match ' : g.type === 0 ? 'Gem ' : 'Launch ') +
      Math.min(g.count, g.turn + 1) +
      ' / ' +
      g.count;
    $('bonusXP').textContent = '+' + g.hits * Arcade.pickupXP + ' XP';
    const instructions =
      g.type === 0
        ? 'Catch the gems. Use the arrow keys or tap a lane.'
        : echo
          ? watching
            ? 'Watch the order…'
            : 'Your turn! Tap a planet or choose with the arrows and press Space.'
          : 'Launch when the star is between the sparkles.';
    $('goal').textContent = instructions;
    screen.querySelectorAll('.lane').forEach((el, i) => {
      el.disabled = watching || g.phase === 'settle';
      el.setAttribute('aria-pressed', String((watching ? g.flash : g.selected) === i));
    });
    const help = echo && g.phase === 'repeat';
    if ($('extras').dataset.replay !== String(help)) {
      $('extras').dataset.replay = String(help);
      $('extras').innerHTML = help ? button('pattern', 'Show again', 'textBtn', 'retry') : '';
    }
    const guideKey = String(g.type) + g.phase;
    if ($('guide').dataset.guide !== guideKey) {
      const guide =
        g.type === 0
          ? '<kbd>←</kbd> <kbd>→</kbd> Move'
          : echo
            ? watching
              ? 'Remember the order'
              : g.phase === 'settle'
                ? 'Sequence complete'
                : '<kbd>←</kbd> <kbd>→</kbd> Choose &nbsp; <kbd>Space</kbd> Select'
            : button('fire', 'Launch <kbd>Space</kbd>', 'action', pilot.ship);

      $('guide').innerHTML = guide;
      $('guide').dataset.guide = guideKey;
    }
    if (g.type === 2) $('guide').querySelector('button').disabled = g.phase !== 'aim';
    if (watching && g.flash >= 0) say(['Earth', 'Moon', 'Saturn'][g.flash]);
    else if (!watching)
      say(instructions + ' ' + $('arcadeCount').textContent + '. ' + $('bonusXP').textContent);
  }
  function onArcadeChange(command) {
    const g = bonus;
    const { phase, flash, turn, hits, selected } = g;
    command(g);
    if (g.hits > hits) {
      grant(Arcade.pickupXP);
      sound.effect('collect');
    } else if (g.turn > turn) sound.effect('soft');
    if (g.phase === 'done') {
      sound.effect('land');
      showReward();
      return;
    }
    if (g.turn !== turn) {
      const reaction = $('reaction');
      reaction.textContent = g.lastHit ? '+2 XP' : 'Keep going!';
      reaction.hidden = false;
    } else if (!g.showFor && !$('reaction').hidden) $('reaction').hidden = true;
    if (g.flash !== flash && g.flash >= 0) sound.effect('cue' + g.flash);
    if (g.phase !== phase || g.turn !== turn || g.flash !== flash || g.selected !== selected)
      updateHUD();
  }
  function lanePress(n, direct) {
    onArcadeChange((g) => {
      if (!['dash', 'repeat'].includes(g.phase)) return;
      Arcade.choose(g, n);
      if (direct && g.phase === 'repeat') Arcade.trigger(g);
      else sound.effect('move');
    });
  }
  function fire() {
    onArcadeChange((g) => {
      if (g.phase === 'aim') sound.effect('launch');
      Arcade.trigger(g);
    });
  }

  function paintArcade(sprite, t) {
    const g = bonus;
    if (['ready', 'done'].includes(g.phase)) return;
    const bob = 4 * Math.sin(t * 3);
    if (g.type === 0) {
      for (let i = g.turn; i < g.count; i++) {
        const amount = Arcade.drop(g, i);
        if (amount < 0 || amount > 1) continue;
        const x = Arcade.lanes[g.pattern[i]],
          y = 244 + amount * 292;
        sprite('gem', x, y, Math.min(94, 35 + amount * 270), reduced ? 0 : Math.sin(amount * 9) * 12);
        if (!reduced && amount > 0.2) sprite('sparkles', x + 45, y - 25, 27, 10);
      }
      craft(sprite, g.x, 560 + bob, 120, (Arcade.lanes[g.selected] - g.x) * 0.04, false);
    } else if (g.type === 1) {
      for (let i = 0; i < 3; i++) {
        const x = Arcade.lanes[i];
        const lit = (g.phase === 'watch' ? g.flash : g.selected) === i;
        if (lit) {
          sprite('sparkles', x - 119, 320, 72, 8);
          sprite('sparkles', x + 120, 458, 55, -13);
        }
        sprite(Arcade.worlds[i], x, 399 + (lit ? -8 : 0) + bob, lit ? 270 : 199, 0);
      }
    } else {
      const shooting = g.phase === 'shoot';
      const active = shooting || g.phase === 'aim';
      const x = shooting ? g.launchX : Arcade.starX(g);
      const rise = shooting ? Math.min(1, g.elapsed / 0.35) : 0;
      const aligned = Math.abs(x - 720) <= Arcade.radius;
      sprite('sparkles', 561, 346, 73, -16);
      sprite('sparkles', 879, 346, 73, 16);
      if (active) sprite('star', x, 346, aligned ? 130 : 98, reduced ? 0 : Math.sin(t * 6) * 9);
      if (!reduced && active) sprite('sparkles', x, 278, 30, 0);
      craft(sprite, 720, 558 - 212 * rise + bob, 134, 0, shooting, !shooting);
    }
    if (!reduced)
      for (const b of g.bursts) {
        const p = b.time / 0.52;
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          sprite(
            pilot.trail,
            b.x + Math.cos(a) * 115 * p,
            b.y + Math.sin(a) * 96 * p - 23 * p,
            47 * (1 - p),
            i * 47 + p * 35,
          );
        }
      }
  }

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
    <div class="menuXP">${gauge()}</div>
    <div class="menu">
      <h1 class="logo"><span class="astro">Astro</span> <span class="academy">Academy</span></h1>
      ${button('start', 'Play', 'action start', 'play')}
      <div class="subMenu">${button('help', 'How to play', 'textBtn', 'controller')}${button('hangar', 'Hangar', 'textBtn', 'palette')}</div>
    </div>
    ${button('credits', 'Credits', 'creditsBtn textBtn')}<button class="action sea" style="position:absolute;right:45px;bottom:85px;font-size:28px" onclick="window.spaceArcade.open()">Space Arcade</button>`;
    say(
      'Astro Academy. Press Enter to start a game. Press H for instructions or C to open the hangar.',
    );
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
    <p class="small">Earn 20 XP for each question you solve and 2 XP per bonus hit.<br>Pick your ship, trail and co-pilot in the Hangar.</p>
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
    startXP = pilot.xp;
    // Vary the questions and answer positions on every flight.
    questions = Maths.missions(true);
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
    <div class="flightXP">${gauge()}</div>
    <h1 class="sum"><span class="sr">${q.prompt}</span><canvas class="questionCanvas" width="1100" height="150" aria-hidden="true"></canvas></h1>
    ${q.choices.map((n, i) => `<button class="choice" data-do="pick" data-index="${i}" aria-label="${n}" aria-pressed="${i === selected}" style="left:${lanes()[i]}px"><span class="answerText"><canvas class="answerCanvas" width="280" height="140" data-answer-index="${i}" aria-hidden="true"></canvas></span></button>`).join('')}
    <div id="controls">
      ${button('hint', 'Hint', 'action sea', 'bulb')}
      <div class="keys"><kbd>←</kbd><kbd>→</kbd> Choose <kbd>Space</kbd> Launch</div>
      ${button('launch', 'Launch', 'action', pilot.ship)}
    </div>`;
    drawQuestionArt(q);
    say(
      `Mission ${index + 1}. ${q.prompt} Choices are ${q.choices.join(', ')}. ${q.choices[0]} selected.`,
    );
  }

  function drawQuestionArt(q) {
    const canvas = screen.querySelector('.questionCanvas');
    const ctx = canvas.getContext('2d');
    const sizes = [100, 104, 108];
    const colors = ['#ffffff', '#f2f7ff', '#fff9da'];
    const fontSize = sizes[Math.floor(Math.random() * sizes.length)];
    const fill = colors[Math.floor(Math.random() * colors.length)];
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '600 ' + fontSize + 'px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = fill;
      ctx.shadowColor = '#394590';
      ctx.shadowOffsetY = 7;
      ctx.fillText(q.prompt, canvas.width / 2, 70, 1050);
      screen.querySelectorAll('.answerCanvas').forEach((answerCanvas) => {
        const a = answerCanvas.getContext('2d');
        a.clearRect(0, 0, answerCanvas.width, answerCanvas.height);
        a.textAlign = 'center';
        a.textBaseline = 'middle';
        a.font = '600 ' + (112 + Math.floor(Math.random() * 12)) + 'px Fredoka, sans-serif';
        a.fillStyle = '#ffffff';
        a.fillText(String(q.choices[Number(answerCanvas.dataset.answerIndex)]), 140, 70, 260);
      });
    }
    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      if (canvas.isConnected) draw();
    });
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
    mode = 'bonus';
    beforeAnswer = pilot.xp;
    grant(Arcade.baseXP);
    bonus = Arcade.prepare(index);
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
    showReward();
  }

  function finish() {
    window.spaceArcade.unlock();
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
      `<h2 id="heading">All nine missions complete!</h2><button class="action sea" onclick="window.spaceArcade.open()">🛸 Open Space Arcade</button>
    <div class="result">${pic('trophy', 159)}<div class="total">${stars} / 18</div>${pic('star', 125)}</div>
    <p>${record ? 'New personal best!' : 'Your best score is ' + best + ' out of 18.'}</p>
    <div class="values">${values}</div>
    <div class="buttons">${button('start', 'Play again', 'action', 'retry')}${button('home', 'Main menu', 'textBtn', 'home')}</div>
    <p class="small">Flight total · +${pilot.xp - startXP} XP · Level ${Arcade.level(pilot.xp)} · ${pilot.xp} XP overall</p>`,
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
      case 'hangar':
        hangar();
        break;
      case 'closeHangar':
        closeHangar();
        break;
      case 'equip':
        putOn(n, true);
        break;
      case 'quickEquip':
        putOn(n, false);
        break;
      case 'playBonus':
        playBonus();
        break;
      case 'pattern':
        onArcadeChange(Arcade.replayPattern);
        break;
      case 'lane':
        lanePress(n, true);
        break;
      case 'fire':
        fire();
        break;
      case 'next':
        if (mode !== 'bonus' || popup) return;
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
    if (['pick', 'launch'].includes(b.dataset.do) && !EAC.accepts(e)) return;
    if (e.detail > 0) b.blur();
    act(b.dataset.do, Number(b.dataset.index));
  });

  window.addEventListener('keydown', (e) => {
    if (mode === 'choose' && [' ', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase()) && !EAC.accepts(e)) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    if (!['m', 'h', 'c', 'enter', ' ', 'escape', 'arrowleft', 'arrowright'].includes(key)) return;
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
        if (popup === 'hangar') return act('closeHangar');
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
          hangar: 'closeHangar',
          end: 'start',
        };
        act(next[popup]);
      }
      return;
    }
    if (mode === 'menu') {
      if (key === 'enter' || key === ' ') act('start');
      if (key === 'h') act('help');
      if (key === 'c') act('hangar');
      return;
    }
    if (key === 'escape') return act('pause');
    if (mode === 'bonus') {
      if (key === 'enter') return act('next');
      if (key === 'c') return act('hangar');
      if (bonus.phase === 'ready' && key === ' ') return act('playBonus');
      if (bonus.phase === 'done' && key === ' ') return act('next');
      if (['ready', 'done'].includes(bonus.phase)) return;
      if (key === 'arrowleft' || key === 'arrowright') {
        if (focused?.tagName === 'BUTTON') focused.blur();
        lanePress((bonus.selected + (key === 'arrowleft' ? 2 : 1)) % 3, false);
      }
      if (key === ' ') act('fire');
      if (key === 'h' && bonus.phase === 'repeat') act('pattern');
      return;
    }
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
    if (mode === 'bonus') {
      if (!['ready', 'done'].includes(bonus.phase)) onArcadeChange((g) => Arcade.tick(g, dt, reduced));
      return;
    }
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
    if (mode === 'bonus') {
      paintArcade(sprite, t);
      return;
    }
    if (mode === 'end') return;
    if (mode === 'menu') {
      // All foreground artwork, including the little glints, is OpenMoji.
      sprite('saturn', 1234, 169 + Math.sin(t * 0.8) * 9, 192, 7 * Math.sin(t * 0.56));
      sprite('earth', 126, 566 + Math.cos(t * 0.8) * 11, 221, -16 + 4 * Math.sin(t * 0.39));
      sprite('sparkles', 244, 220, 78 + Math.sin(t * 1.35) * 7, 12);
      sprite('sparkles', 768, 151, 65 + Math.cos(t * 1.56) * 8, -8);
      sprite('sparkles', 1250, 481, 82 + Math.cos(t * 1.6) * 6, -7);
      sprite('sparkles', 934, 253, 51 + Math.sin(t * 2) * 6, 0);
      craft(
        sprite,
        1037 + Math.sin(t * 0.85) * 10,
        419 + Math.sin(t * 1.65) * 14,
        406,
        37 + Math.sin(t * 0.9) * 3,
        true,
        false,
      );
      sprite(pilot.pilot, 1131, 697 + Math.sin(t * 1.45) * 3, 147, 6);
      return;
    }
    const targets = lanes();
    const flying = ['outbound', 'returning'].includes(mode);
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

    const p = smooth(progress);
    const y = 606 - 285 * p + Math.sin(t * 2.4) * 5 * (1 - p);
    const lean = Math.max(-21, Math.min(21, (targets[selected] - shipX) * 0.06));
    const angle = mode === 'returning' ? 180 : lean;
    craft(sprite, shipX, y, 151 - p * 60, angle, flying, !flying);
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
    const names = ['earth', 'moon', 'saturn', 'star', 'gem', ...Arcade.items.map((i) => i.id)];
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
