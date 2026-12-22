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
