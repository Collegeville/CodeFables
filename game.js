// CodeFables: read code, predict what it does, spot what is wrong, and judge AI suggestions.
// Built on FablesCore: this file supplies the settings, the puzzle renderer and the checker.

(function () {
  const LETTERS = ['A', 'B', 'C', 'D'];

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'onclick') node.addEventListener('click', v);
      else if (k === 'disabled') node.disabled = true;
      else node.setAttribute(k, v);
    }
    for (const c of children.flat()) if (c != null && c !== false) node.append(c);
    return node;
  }

  // The state of one option after the player's answers so far.
  function status(i, puzzle, play) {
    const tried = play.answers.includes(i);
    const reveal = play.done && i === puzzle.answer;
    return {
      tried,
      reveal,
      className: [reveal && 'is-answer', tried && !reveal && 'tried'].filter(Boolean).join(' '),
      disabled: play.done || tried,
      suffix: reveal ? ', the answer' : tried ? ', already tried' : '',
    };
  }

  function renderTrace(puzzle, area, play) {
    area.append(
      el('pre', { class: 'cf-code', 'aria-label': 'The code' }, puzzle.code),
      el('ul', { class: 'cf-options trace', 'aria-label': 'Possible outputs' }, puzzle.choices.map((text, i) => {
        const s = status(i, puzzle, play);
        return el('li', {}, el('button', {
          type: 'button', class: `cf-option ${s.className}`, disabled: s.disabled,
          'aria-label': `Option ${LETTERS[i]}: ${text.replace(/\n/g, ', then ')}${s.suffix}`,
          onclick: () => play.submit(i),
        }, el('span', { class: 'cf-letter', 'aria-hidden': 'true' }, LETTERS[i]), el('pre', {}, text)));
      })));
  }

  function renderBug(puzzle, area, play) {
    area.append(el('ol', { class: 'cf-lines', 'aria-label': 'The code, one button per line' }, puzzle.lines.map((text, i) => {
      if (!text.trim()) return el('li', { 'aria-hidden': 'true' }, el('span', { class: 'cf-line blank' }, ' '));
      const s = status(i, puzzle, play);
      return el('li', {}, el('button', {
        type: 'button', class: `cf-line ${s.className}`, disabled: s.disabled,
        'aria-label': `Line ${i + 1}: ${text.trim()}${s.suffix}`,
        onclick: () => play.submit(i),
      }, text));
    })));
    if (play.done) area.append(el('p', { class: 'cf-fix' }, 'Fix: ', puzzle.fixNote || el('code', {}, puzzle.fix)));
  }

  function renderPick(puzzle, area, play) {
    area.append(el('ul', { class: 'cf-options', 'aria-label': 'Three suggestions' }, puzzle.choices.map((code, i) => {
      const s = status(i, puzzle, play);
      return el('li', {}, el('button', {
        type: 'button', class: `cf-option ${s.className}`, disabled: s.disabled,
        'aria-label': `Suggestion ${LETTERS[i]}${s.suffix}`,
        onclick: () => play.submit(i),
      }, el('span', { class: 'cf-letter', 'aria-hidden': 'true' }, LETTERS[i]), el('pre', {}, code)));
    })));
  }

  // A wrong version, and four calls: which one shows that it is wrong?
  function renderProbe(puzzle, area, play) {
    area.append(
      el('pre', { class: 'cf-code', 'aria-label': 'The wrong version' }, puzzle.code),
      el('ul', { class: 'cf-options', 'aria-label': 'Four calls' }, puzzle.choices.map((text, i) => {
        const s = status(i, puzzle, play);
        return el('li', {}, el('button', {
          type: 'button', class: `cf-option ${s.className}`, disabled: s.disabled,
          'aria-label': `Call ${LETTERS[i]}: ${text}${s.suffix}`,
          onclick: () => play.submit(i),
        }, el('span', { class: 'cf-letter', 'aria-hidden': 'true' }, LETTERS[i]), el('pre', {}, text)));
      })));
  }

  const RENDER = { trace: renderTrace, bug: renderBug, pick: renderPick, probe: renderProbe };

  Fables.start({
    game: {
      id: 'codefables',
      name: 'CodeFables',
      tagline: 'A daily puzzle for reading and judging code',
      icon: 'icons/icon.svg',
      color: '#1d4ed8',
      colorDark: '#93b4ff',
      year: 2026,
      maxAttempts: 2,
      url: 'https://collegeville.github.io/CodeFables/',
      feedbackUrl: 'https://github.com/Collegeville/CodeFables/issues/new?title=Puzzle%20{id}%20({serial})', // problem reports, from every puzzle
      version: window.CODEFABLES_BANK.version, // stamped by the publish; none when opened from disk
      conceptLabels: {
        variables: 'Variables',
        conditionals: 'Conditionals',
        loops: 'Loops',
        functions: 'Functions',
        lists: 'Lists and strings',
        dicts: 'Dictionaries',
        files: 'Files and errors',
        judge: 'Judge the AI',
        mixed: 'Mixed',
      },
      help: `
        <h2>How to play</h2>
        <p>Each day brings one short piece of Python. You never write code; you read it and judge it. There are three kinds of puzzle:</p>
        <ul>
          <li><strong>Trace it:</strong> predict exactly what the code prints.</li>
          <li><strong>Spot the bug:</strong> the code is meant to do something and doesn't. Tap the line that's wrong.</li>
          <li><strong>Judge the AI:</strong> three suggestions for the same small task. Tap the one that's correct. Some days follow up with a wrong one: which call shows that it is wrong?</li>
        </ul>
        <p>You get two tries. Every answer was checked by running the code, and every puzzle ends with a one-line moral.</p>
        <p>CodeFables is part of the Fables family of games, which keep people sharp at the skills AI now does quickly, so they can still judge its work.</p>`,
      about: `
        <h2>Why these puzzles</h2>
        <p>CodeFables is a daily puzzle for reading and judging code. You never write code: you predict what a short piece of Python prints, find the line with a bug, or pick the one correct version among three AI suggestions.</p>
        <h2>Why now</h2>
        <p>AI writes code faster than anyone can type. It cannot decide for you whether its code does what you need. That judgment rests on reading code carefully, a skill that fades without practice just as it becomes most important.</p>
        <p>Code you can read is code you can check; code you can't read is code you hope works.</p>
        <h2>What you'll learn</h2>
        <ol>
          <li><strong>Tracing:</strong> following what code actually does, line by line, rather than what it seems to say.</li>
          <li><strong>The common traps:</strong> loops that run one time too many or too few, boundaries in conditions, values that are overwritten, and text that only looks like a number.</li>
          <li><strong>Functions and data:</strong> what goes in, what comes out, and what changes along the way.</li>
          <li><strong>Judging suggestions:</strong> comparing plausible versions, finding the one that is right, and the input that shows the others are wrong.</li>
          <li><strong>A habit of checking:</strong> the fastest way to trust code is to try to break it.</li>
        </ol>`,
    },

    bank: window.CODEFABLES_BANK,

    render(puzzle, area, play) {
      RENDER[puzzle.type](puzzle, area, play);
    },

    // A tap one line away from the bug counts as near (yellow in the shared grid).
    check(puzzle, answer) {
      if (answer === puzzle.answer) return { correct: true, mark: 'hit' };
      return { correct: false, mark: puzzle.type === 'bug' && Math.abs(answer - puzzle.answer) === 1 ? 'near' : 'miss' };
    },
  });
})();
