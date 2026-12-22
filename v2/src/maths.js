// The first flight follows the storyboard. Replay draws other questions
// from the same three skill groups and changes the order of the answers.
const Maths = (() => {
  const sectors = ['Sums within 20', 'Equal groups', 'Missing numbers'];
  const introductions = [
    [
      [7, 5, '+'],
      [15, 6, '−'],
      [8, 4, '+'],
    ],
    [
      [3, 4, '×'],
      [2, 6, '×'],
      [5, 3, '×'],
    ],
    [
      [3, 4, 'right'],
      [4, 5, 'right'],
      [3, 5, 'left'],
    ],
  ];
  const extras = [
    [
      [9, 7, '+'],
      [13, 7, '−'],
      [6, 8, '+'],
      [14, 8, '−'],
      [8, 9, '+'],
      [17, 9, '−'],
      [6, 5, '+'],
      [16, 8, '−'],
    ],
    [
      [2, 4, '×'],
      [3, 3, '×'],
      [4, 4, '×'],
      [5, 4, '×'],
      [3, 6, '×'],
      [2, 5, '×'],
      [4, 3, '×'],
    ],
    [
      [2, 5, 'left'],
      [3, 6, 'right'],
      [4, 3, 'left'],
      [2, 6, 'right'],
      [5, 4, 'left'],
      [4, 4, 'right'],
      [3, 3, 'left'],
    ],
  ];

  function mix(list, random) {
    const result = list.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function question([a, b, op], fixed, random) {
    let prompt, answer, alternatives, hint, diagram, explanation;
    if (op === '+' || op === '−') {
      const add = op === '+';
      const step = Math.abs(10 - a);
      const rest = b - step;
      answer = add ? a + b : a - b;
      prompt = a + ' ' + op + ' ' + b + ' = ?';
      alternatives = [answer - 1, answer + 1];
      diagram = { kind: 'ten', amount: step, rest, add };
      hint = [
        a + ' ' + op + ' ' + step + ' = 10',
        add ? 'Now add ' + rest + ' more.' : 'Now take away ' + rest + '.',
      ];
      explanation =
        'Start at 10, then ' + (add ? 'add ' : 'take away ') + rest + ' to reach ' + answer + '.';
    } else {
      const product = a * b;
      const rows = Array(a).fill(b).join(' + ');
      diagram = { kind: 'array', rows: a, columns: b };
      if (op === '×') {
        answer = product;
        prompt = a + ' × ' + b + ' = ?';
        // Adding instead of multiplying is a useful distractor.
        alternatives = [a + b, product - b, product + 1, product - 1];
        hint = [a + ' rows of ' + b + ' stars', 'Count the rows together. Try ' + rows + '.'];
        explanation = rows + ' = ' + answer;
      } else {
        const left = op === 'left';
        answer = left ? a : b;
        prompt = (left ? '?' : a) + ' × ' + (left ? b : '?') + ' = ' + product;
        alternatives = [left ? b : a, answer - 1, answer + 1, answer + 2];
        hint = left
          ? [product + ' stars, ' + b + ' in each row', 'How many rows can you see?']
          : [product + ' stars in ' + a + ' equal rows', 'How many stars are in one row?'];
        explanation = a + ' rows of ' + b + ' make ' + product + ' stars.';
      }
    }
    const possible = [...new Set(alternatives)].filter((x) => x > 0 && x !== answer);
    const numberWrong = diagram.kind === 'ten' ? 1 : 2;
    const incorrect = (fixed ? possible : mix(possible, random)).slice(0, numberWrong);
    const choices = fixed ? [11, 12] : mix([answer, ...incorrect], random);
    return { a, b, op, answer, choices, prompt, hint, diagram, explanation };
  }

  function missions(replay = false, random = Math.random) {
    const tasks = [];
    for (let s = 0; s < 3; s++) {
      let round = introductions[s];
      if (replay) {
        const pool = mix([...extras[s], ...introductions[s]], random);
        if (s === 0)
          round = [
            pool.find((x) => x[2] === '+'),
            pool.find((x) => x[2] === '−'),
            pool.filter((x) => x[2] === '+')[1],
          ];
        else if (s === 2)
          round = [
            pool.find((x) => x[2] === 'right'),
            pool.find((x) => x[2] === 'left'),
            pool.filter((x) => x[2] === 'right')[1],
          ];
        else round = pool.slice(0, 3);
        // A replay always includes at least one new question in each sector.
        if (round.every((x) => introductions[s].includes(x))) {
          round[0] = pool.find((x) => extras[s].includes(x) && x[2] === round[0][2]);
        }
      }
      for (const item of round) {
        const q = question(item, !replay && tasks.length === 0, random);
        if (!replay && tasks.length === 3 && !q.choices.includes(7)) {
          q.choices[q.choices.findIndex((n) => n !== q.answer)] = 7;
        }
        tasks.push({ ...q, sector: s });
      }
    }
    return tasks;
  }
  return { missions, sectors };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Maths;
