// Run with node tests.cjs. Uses only Node's built-in test tools.
const assert = require('node:assert/strict');
const { missions } = require('./src/maths.js');
const first = missions();
assert.deepEqual(first[0].choices, [11, 12]);
assert.deepEqual(
  first.map((x) => x.answer),
  [12, 9, 12, 12, 12, 15, 4, 5, 3],
);
assert(first[3].choices.includes(7));
assert.equal(first[0].hint[0], '7 + 3 = 10');
assert.equal(first[0].hint[1], 'Now add 2 more.');
// A repeatable random sequence lets another tester reproduce these checks.
let seed = 4321;
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let round = 0; round <= 1000; round++) {
  const game = missions(round > 0, random);
  assert.equal(game.length, 9);
  assert.equal(new Set(game.map((x) => x.prompt)).size, 9);
  if (round)
    for (let s = 0; s < 3; s++) {
      assert(game.filter((q) => q.sector === s).some((q) => !first.some((x) => x.prompt === q.prompt)));
    }
  for (const [i, q] of game.entries()) {
    const { a, b, choices, answer, diagram, op } = q;
    assert.equal(q.sector, Math.floor(i / 3));
    assert.equal(choices.length, i < 3 ? 2 : 3);
    assert.equal(new Set(choices).size, choices.length);
    assert.equal(choices.filter((n) => n === answer).length, 1);
    assert(choices.every((n) => Number.isInteger(n) && n > 0));
    if (i < 3) {
      assert.equal(op === '+' ? a + b : a - b, answer);
      assert(answer <= 20 && a <= 20);
      assert.equal(answer, op === '+' ? 10 + diagram.rest : 10 - diagram.rest);
      assert.equal(diagram.amount + diagram.rest, b);
    } else {
      assert.equal(diagram.rows * diagram.columns, a * b);
      if (op === '×') assert.equal(answer, a * b);
      if (op === 'right') assert.equal(a * answer, a * b);
      if (op === 'left') assert.equal(answer * b, a * b);
      assert(q.prompt.includes('?'));
    }
  }
}
console.log('Passed 1,001 rounds including 9,009 missions.');

// Bonus game checks use the same state transitions as the renderer.
const A = require('./src/arcade.js');
const pilot = A.profile(null);
assert.deepEqual(pilot, { xp: 0, ship: 'rocket', pilot: 'astronaut', trail: 'sparkles' });
assert(!A.equip(pilot, 'saucer'));
assert(!A.equip(pilot, 'pretend'));
assert.deepEqual(A.profile({ xp: -10, ship: 'saucer', trail: 'alien' }), pilot);
for (let lvl = 2; lvl <= 10; lvl++) {
  const min = A.threshold(lvl);
  const prize = A.prize(lvl);
  assert.equal(A.level(min - 1), lvl - 1);
  assert.equal(A.level(min), lvl);
  pilot.xp = min - 1;
  assert(!A.equip(pilot, prize.id));
  pilot.xp++;
  assert(A.equip(pilot, prize.id));
  assert.equal(A.profile(JSON.parse(JSON.stringify(pilot)))[prize.slot], prize.id);
}
assert.equal(new Set(A.items.map((i) => i.id)).size, 12);
assert.equal(A.level(180), 7);
assert.equal(A.level(264), 10);

for (const win of [true, false]) {
  let xp = 0;
  for (let i = 0; i < 9; i++) {
    const g = A.prepare(i, random);
    assert.equal(g.type, i % 3);
    assert.equal(g.count, g.type === 1 ? 3 + Math.floor(i / 3) : 5);
    assert(g.pattern.every((n, j) => n >= 0 && n < 3 && n !== g.pattern[j - 1]));
    xp += A.baseXP;
    A.begin(g);
    let replayed = false;
    for (let j = 0; g.phase !== 'done' && j < 3000; j++) {
      const target = g.pattern[g.turn];
      if (g.phase === 'dash' || g.phase === 'repeat') {
        A.choose(g, win ? target : (target + 1) % 3);
        if (g.phase === 'repeat') {
          if (g.turn === 1 && !replayed) {
            A.replayPattern(g);
            replayed = true;
            assert.equal(g.turn, 1);
            assert.equal(g.phase, 'watch');
          } else A.trigger(g);
        }
      } else if (g.phase === 'aim' && (!win || Math.abs(A.starX(g) - 720) < 35)) {
        A.trigger(g);
        assert.equal(g.phase, 'shoot');
        const locked = g.launchX;
        A.trigger(g);
        assert.equal(g.launchX, locked);
      }
      A.tick(g, 1 / 60);
    }
    assert.equal(g.phase, 'done');
    assert.equal(g.turn, g.count);
    assert.equal(g.hits, win ? g.count : 0);
    const before = JSON.stringify(g);
    A.begin(g);
    A.tick(g, 1);
    A.trigger(g);
    A.replayPattern(g);
    assert.equal(JSON.stringify(g), before);
    xp += A.pickupXP * g.hits;
  }
  assert.equal(xp, win ? 264 : 180);
}
console.log('Passed 18 bonus rounds, all 9 unlock thresholds and save checks.');
