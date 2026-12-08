#!/usr/bin/env node
// Builds the CodeFables puzzle bank: node tools/build-bank.js
//
// 1. Makes puzzles from tools/templates.js with seeded random values.
// 2. Runs every snippet, mutant, fix and candidate in Python (tools/runner.py).
// 3. Keeps a puzzle only if it checks out: a trace puzzle has four distinct printed outputs, a
//    bug really changes what is printed and its fix runs cleanly, and in a pick puzzle exactly
//    the marked candidate behaves like the reference. Failed draws are retried with new values.
// 4. Scores difficulty from the code's structure, lays out four weeks (themes, a Monday-to-
//    Saturday climb, a Sunday capstone) and 60 unlimited puzzles, and numbers everything.
//
// The bank is reproducible: the same seed gives the same file. Writes puzzles/bank.js.

'use strict';
const { execFileSync } = require('node:child_process');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const Fables = require('../fables-core/fables.js');
const { TEMPLATES } = require('./templates.js');
const FOLLOWUPS = require('./followups.js');

const SEED = 'codefables-v1';
const FIRST_MONDAY = '2026-11-23';
const ROOT = join(__dirname, '..');

// ---------- seeded random numbers
function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const shuffle = (arr) => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, shuffle, pick: (arr) => arr[int(0, arr.length - 1)] };
}

// ---------- running Python
function runAll(jobs) {
  const out = execFileSync('python3', ['-I', join(__dirname, 'runner.py')], { input: JSON.stringify(jobs), maxBuffer: 1 << 26 });
  return JSON.parse(out);
}
const shown = (res) => [res.out, res.error && `Error: ${res.error}`].filter(Boolean).join('\n') || '(nothing)';

// ---------- the plan: what each week and the unlimited track draw on
// The first four weeks (edition 1) are published and must never change: they draw only on the
// first set of templates. Weeks 5 to 12 (edition 2, added November 2026) draw on both sets, and
// a template may come back after four weeks, with new values.
const WEEKS = [
  { theme: ['variables', 'conditionals'], judge: 'judge-vowels', capstone: 'cap-count-passing' },
  { theme: ['loops', 'lists'], judge: 'judge-max', capstone: 'cap-running-total' },
  { theme: ['functions', 'lists'], judge: 'judge-palindrome', capstone: 'cap-word-lengths' },
  { theme: ['functions', 'conditionals', 'loops'], judge: 'judge-fizzbuzz', capstone: 'cap-first-negative' },
  { edition: 2, theme: ['variables', 'loops'], judge: 'judge-count-words', capstone: 'cap-grade-letters' },
  { edition: 2, theme: ['conditionals', 'lists'], judge: 'judge-reverse', capstone: 'cap-average-positive' },
  { edition: 2, theme: ['functions', 'loops'], judge: 'judge-average', capstone: 'cap-judge-median' },
  { edition: 2, theme: ['variables', 'conditionals'], judge: 'judge-second-largest', capstone: 'cap-count-passing' },
  { edition: 2, theme: ['loops', 'lists'], judge: 'judge-is-prime', capstone: 'cap-running-total' },
  { edition: 2, theme: ['functions', 'lists'], judge: 'judge-unique', capstone: 'cap-word-lengths' },
  { edition: 2, theme: ['functions', 'conditionals', 'loops'], judge: 'judge-find-index', capstone: 'cap-first-negative' },
  { edition: 2, theme: ['variables', 'lists'], judge: 'judge-digit-sum', capstone: 'cap-grade-letters' },
];
// Edition 4 (2026-11-30): four more weeks, placed after the follow-up weeks (edition 3) so that
// nothing already planned moves. They draw on every template, the new ones first.
const WEEKS_4 = [
  { edition: 4, theme: ['loops', 'conditionals'], judge: 'judge-count-above', capstone: 'cap-longest-word' },
  { edition: 4, theme: ['functions', 'variables'], judge: 'judge-clamp', capstone: 'cap-order-total' },
  { edition: 4, theme: ['lists', 'loops'], judge: 'judge-flatten', capstone: 'cap-longest-streak' },
  { edition: 4, theme: ['conditionals', 'functions', 'lists'], judge: 'judge-leap-year', capstone: 'cap-best-scores' },
];
// Edition 5 (2026-12-01): four more weeks after edition 4's, new templates first.
const WEEKS_5 = [
  { edition: 5, theme: ['variables', 'conditionals'], judge: 'judge-title-case', capstone: 'cap-count-vowels' },
  { edition: 5, theme: ['loops', 'functions'], judge: 'judge-safe-divide', capstone: 'cap-warmest' },
  { edition: 5, theme: ['lists', 'conditionals'], judge: 'judge-min-index', capstone: 'cap-word-counts' },
  { edition: 5, theme: ['functions', 'loops', 'lists'], judge: 'judge-is-sorted', capstone: 'cap-checkout' },
];
// Edition 6, "Beyond lists" (2026-12-08): the CS1 topics the first five editions missed, found
// by mapping a typical CS1 course onto the bank. Two new concepts (dicts; files and errors), plus
// typed input under variables and string methods under lists. Four weeks after edition 5's.
const WEEKS_6 = [
  { edition: 6, theme: ['dicts', 'lists'], judge: 'judge-word-freq', capstone: 'cap-dict-top' },
  { edition: 6, theme: ['files', 'variables'], judge: 'judge-to-int', capstone: 'cap-ask-number' },
  { edition: 6, theme: ['dicts', 'files'], judge: 'judge-merge-scores', capstone: 'cap-file-average' },
  { edition: 6, theme: ['lists', 'dicts', 'files'], judge: 'judge-invert', capstone: 'cap-parse-scores' },
];
const REPEAT_AFTER_WEEKS = 4;
const UNLIMITED = { variables: 11, conditionals: 11, loops: 12, functions: 11, lists: 12 };
const UNLIMITED_EXTRA = ['judge-average', 'judge-second-largest', 'cap-judge-median'];
// Edition 2 Unlimited puzzles are appended after U-60, so no existing number moves.
const UNLIMITED_2 = { variables: 5, conditionals: 5, loops: 6, functions: 6, lists: 8 };
// Edition 4 Unlimited puzzles, appended after edition 3's.
const UNLIMITED_4 = { variables: 2, conditionals: 2, loops: 3, functions: 2, lists: 2 };
// Edition 5 Unlimited puzzles, appended after edition 4's.
const UNLIMITED_5 = { variables: 2, conditionals: 2, loops: 3, functions: 2, lists: 2 };
// Edition 6 Unlimited puzzles, appended after edition 5's: generous, so a course set can draw on
// them whatever the daily date. The four new judge tasks are added too.
const UNLIMITED_6 = { variables: 4, lists: 5, dicts: 8, files: 10 };
const UNLIMITED_6_EXTRA = ['judge-word-freq', 'judge-to-int', 'judge-merge-scores', 'judge-invert'];

const byKey = Object.fromEntries(TEMPLATES.map((t) => [t.key, t]));
const ofConcept = (c, edition = 1) => TEMPLATES.filter((t) => t.concept === c && (t.edition ?? 1) <= edition);
const onlyEdition = (c, edition) => TEMPLATES.filter((t) => t.concept === c && (t.edition ?? 1) === edition);

// Draw one spec from a template. Each draw gets its own random stream, so a retry changes only
// that puzzle and the rest of the bank stays the same.
function draw(template, label, attempt) {
  const r = rng(`${SEED}:${label}:${attempt}`);
  return { template, label, attempt, r, spec: template.make(r) };
}

function jobsFor(d) {
  const { spec, label } = d;
  const t = d.template.type;
  // Edition 6: typed input and small files, shown to the player in the code's comments.
  const env = { ...(spec.stdin != null && { stdin: spec.stdin }), ...(spec.files && { files: spec.files }) };
  if (t === 'trace') return [{ key: `${label}:code`, code: spec.code, ...env }, ...spec.mutants.map((m, i) => ({ key: `${label}:m${i}`, code: m, ...env }))];
  if (t === 'bug') {
    const fixed = spec.fixedLines ?? spec.lines.map((l, i) => (i === spec.bugLine ? spec.fix : l));
    d.fixed = fixed;
    return [{ key: `${label}:buggy`, code: spec.lines.join('\n'), ...env }, { key: `${label}:fixed`, code: fixed.join('\n'), ...env }];
  }
  const tests = spec.tests.join('\n');
  return [{ key: `${label}:ref`, code: `${spec.ref}\n${tests}`, ...env }, ...spec.candidates.map((c, i) => ({ key: `${label}:c${i}`, code: `${c}\n${tests}`, ...env }))];
}

// Turn a spec plus its run results into a bank puzzle, or return the reason it fails.
function assemble(d, res) {
  const { spec, label, r } = d;
  const t = d.template;
  const base = { template: t.key, type: t.type, concept: t.concept, title: spec.title, moral: spec.moral, level: t.level };
  if (t.type === 'trace') {
    const answer = shown(res[`${label}:code`]);
    const wrong = [...new Set(spec.mutants.map((_, i) => shown(res[`${label}:m${i}`])))].filter((o) => o !== answer);
    if (wrong.length < 3) return { fail: `only ${wrong.length} distinct wrong outputs` };
    const options = r.shuffle([answer, ...wrong.slice(0, 3)]);
    return { ...base, code: spec.code, choices: options, answer: options.indexOf(answer), explanation: spec.explain(answer), measure: res[`${label}:code`] };
  }
  if (t.type === 'bug') {
    const buggy = res[`${label}:buggy`];
    const fixed = res[`${label}:fixed`];
    if (fixed.error) return { fail: `the fixed version raises ${fixed.error}` };
    if (shown(buggy) === shown(fixed)) return { fail: 'the bug does not change the output' };
    return {
      ...base, lines: spec.lines, answer: spec.bugLine, fix: spec.fix.trim(), fixNote: spec.fixNote,
      explanation: spec.explain({ buggy: shown(buggy), fixed: shown(fixed) }),
      distance: Math.abs((spec.symptomLine ?? spec.lines.length - 1) - spec.bugLine), measure: buggy,
    };
  }
  const ref = shown(res[`${label}:ref`]);
  const passes = spec.candidates.map((_, i) => shown(res[`${label}:c${i}`]) === ref);
  if (!passes[spec.correct] || passes.filter(Boolean).length !== 1) {
    throw new Error(`${t.key}: candidates passing the tests: ${passes.map((p, i) => (p ? i : null)).filter((x) => x != null)}; expected only ${spec.correct}`);
  }
  const order = r.shuffle(spec.candidates.map((_, i) => i));
  const letters = ['A', 'B', 'C', 'D'];
  const answer = order.indexOf(spec.correct);
  const notes = order.map((i, pos) => (spec.whyWrong[i] ? `${letters[pos]}: ${spec.whyWrong[i]}` : null)).filter(Boolean);
  return {
    ...base, choices: order.map((i) => spec.candidates[i]), answer,
    explanation: `${letters[answer]} is correct. ${notes.join(' ')}`,
    measure: res[`${label}:c${spec.correct}`],
  };
}

// Draw, run and check every slot, retrying failed draws until all pass.
function realize(slots, seen = new Set()) {
  const done = new Map();
  let pending = slots.map((s) => ({ ...s, attempt: 0 }));
  for (let round = 0; pending.length && round < 40; round++) {
    const draws = pending.map((s) => draw(byKey[s.template], s.label, s.attempt));
    const results = runAll(draws.flatMap(jobsFor));
    const retry = [];
    for (const [i, d] of draws.entries()) {
      const p = assemble(d, results);
      const fingerprint = p.fail ? null : JSON.stringify([p.code, p.lines, p.choices]);
      if (p.fail || seen.has(fingerprint)) retry.push({ ...pending[i], attempt: pending[i].attempt + 1 });
      else {
        seen.add(fingerprint);
        done.set(d.label, { ...p, ...pending[i].extra });
      }
    }
    pending = retry;
  }
  if (pending.length) throw new Error(`Could not make: ${pending.map((s) => s.template).join(', ')}`);
  return slots.map((s) => done.get(s.label));
}

// ---------- difficulty: structure of the code the player reads
const TYPE_BASE = { trace: 0, bug: 0.5, pick: 1 };
const WEIGHTS = { lines: 0.25, concepts: 0.6, nesting: 0.5, distance: 0.15, type: 1, level: 1 };

function score(p, capstone) {
  const m = p.measure;
  const declared = capstone ? (byKey[p.template].concepts?.length ?? 1) : 1;
  const inputs = {
    lines: m.lines,
    concepts: Math.max(declared, m.constructs.length),
    nesting: m.nesting,
    distance: p.distance ?? 0,
    type: TYPE_BASE[p.type],
    level: p.level,
  };
  // Sunday capstones also count the distinct concepts combined, on top of the structure.
  const difficulty = Fables.difficultyScore(inputs, WEIGHTS) + (capstone ? declared : 0);
  return { difficultyInputs: inputs, difficulty: Math.round(difficulty * 100) / 100 };
}

function clean(p, capstone) {
  const { measure, ...rest } = p;
  return { ...rest, ...score(p, capstone) };
}

// ---------- judge the AI with a follow-up (tools/followups.js): edition 3
const LETTERS = ['A', 'B', 'C'];

function followups(firstWeek) {
  const jobs = FOLLOWUPS.TASKS.flatMap((t) => [t.right, ...t.wrongs.map(([c]) => c)].flatMap((c, i) => t.calls.map((call, k) => ({ key: `${t.key}:${i}:${k}`, code: `${c}\nprint(repr(${call}))` }))));
  const res = runAll(jobs);
  const made = FOLLOWUPS.TASKS.map((t) => {
    const out = (i, k) => shown(res[`${t.key}:${i}:${k}`]);
    if (t.calls.some((_, k) => res[`${t.key}:0:${k}`].error)) throw new Error(`${t.key}: the correct version fails`);
    const bad = t.wrongs.map((_, w) => t.calls.map((__, k) => k).filter((k) => out(w + 1, k) !== out(0, k)));
    bad.forEach((list, w) => { if (list.length !== 1) throw new Error(`${t.key}: wrong version ${w + 1} differs on ${list.length} calls`); });
    const r = rng(`${SEED}:${t.key}`);
    const versions = [t.right, ...t.wrongs.map(([c]) => c)];
    const order = r.shuffle([0, 1, 2]);
    const letter = (v) => LETTERS[order.indexOf(v)];
    const base = { template: t.key, concept: 'judge', level: t.level, moral: t.moral };
    const pick = {
      ...base, type: 'pick', title: `${t.title} Tap the version that is correct.`, choices: order.map((v) => versions[v]), answer: order.indexOf(0),
      explanation: `${letter(0)} is correct. ${order.filter((v) => v).map((v) => `${letter(v)} ${t.wrongs[v - 1][1]}.`).join(' ')}`,
    };
    const probe = (w) => {
      const k = bad[w][0];
      const calls = rng(`${SEED}:${t.key}:${w}`).shuffle(t.calls.map((_, i) => i));
      return {
        ...base, type: 'probe', title: `${t.title} This version is wrong. Which call shows it?`, code: versions[w + 1], choices: calls.map((i) => t.calls[i]), answer: calls.indexOf(k),
        explanation: `It ${t.wrongs[w][1]}. ${t.calls[k]} gives ${out(w + 1, k)} and should give ${out(0, k)}. The other calls come out right.`,
      };
    };
    const m = res[`${t.key}:0:0`];
    return { t, pick, probes: [probe(0), probe(1)], lines: m.lines };
  });
  const daily = [];
  const unlimited = [];
  for (let w = 0; w < FOLLOWUPS.weeks; w++) {
    // Seven tasks, two weeks: easiest first, the hardest two kept for the Sundays.
    const sorted = [...made].sort((a, b) => a.t.level - b.t.level || a.lines - b.lines);
    const sundays = sorted.slice(-FOLLOWUPS.weeks);
    const rest = sorted.slice(0, -FOLLOWUPS.weeks).filter((_, i) => i % FOLLOWUPS.weeks === w);
    const days = [...rest.map((x) => ({ x, capstone: false })), { x: sundays[w], capstone: true }].map(({ x, capstone }, i) => {
      const parts = capstone ? [x.pick, ...x.probes] : [x.pick, x.probes[(w + i) % 2]];
      if (!capstone) unlimited.push({ ...x.probes[(w + i + 1) % 2], difficultyInputs: { level: x.t.level }, difficulty: x.t.level });
      const difficultyInputs = { lines: x.lines, level: x.t.level, questions: parts.length };
      // Harder than any single puzzle of the same level, so a week of these still climbs by level.
      const difficulty = capstone ? 12 : Fables.difficultyScore(difficultyInputs, { lines: 0.1, level: 2, questions: 0.5 });
      return { concept: 'judge', template: x.t.key, capstone, difficulty, difficultyInputs, parts: parts.map((p, k) => ({ ...p, label: k === 0 ? 'Pick' : 'Show it' })) };
    });
    daily.push(...Fables.planWeek(days, Fables.addDays(FIRST_MONDAY, 7 * (firstWeek + w))));
  }
  return { daily, unlimited };
}

// ---------- the bank
function build() {
  const plan = rng(`${SEED}:plan`);
  const daily = [];
  const lastUsed = new Map(); // template -> week; a template returns only after REPEAT_AFTER_WEEKS
  const dailySeen = new Set(); // no two daily puzzles alike, across all weeks
  const addWeek = (week, w) => {
    // Five themed puzzles spread over the week's concepts and levels, plus one judge-the-AI.
    // Edition 4 and later weeks put that edition's templates first, so the new ones are used.
    let pool = plan.shuffle(week.theme.flatMap((c) => ofConcept(c, week.edition ?? 1)));
    if (week.edition >= 4) pool = [...pool.filter((t) => t.edition === week.edition), ...pool.filter((t) => t.edition !== week.edition)];
    const picked = [];
    for (const level of [1, 1, 2, 2, 3]) {
      const fresh = (x) => !picked.includes(x) && !(lastUsed.has(x.key) && w - lastUsed.get(x.key) <= REPEAT_AFTER_WEEKS);
      const t = pool.find((x) => fresh(x) && x.level === level) ?? pool.find(fresh);
      if (!t) throw new Error(`Week ${w + 1} ran out of unused ${week.theme.join('/')} templates`);
      picked.push(t);
      lastUsed.set(t.key, w);
    }
    const slots = [...picked.map((t) => t.key), week.judge].map((key, i) => ({ template: key, label: `w${w}-${i}` }));
    const regular = realize(slots, dailySeen).map((p) => clean(p, false));
    const [capstone] = realize([{ template: week.capstone, label: `w${w}-cap` }], dailySeen).map((p) => ({ ...clean(p, true), capstone: true }));
    daily.push(...Fables.planWeek([...regular, capstone], Fables.addDays(FIRST_MONDAY, 7 * w)));
  };
  WEEKS.forEach(addWeek);

  const unlimitedSlots = [];
  for (const [concept, count] of Object.entries(UNLIMITED)) {
    const templates = ofConcept(concept);
    for (let k = 0; k < count; k++) unlimitedSlots.push({ template: templates[k % templates.length].key, label: `u-${concept}-${k}` });
  }
  UNLIMITED_EXTRA.forEach((key) => unlimitedSlots.push({ template: key, label: `u-${key}` }));
  const unlimited = realize(unlimitedSlots).map((p) => {
    const c = clean(p, false);
    return { ...c, concept: c.concept === 'capstone' ? 'mixed' : c.concept };
  });
  // Unlimited order: by concept, then easiest first, so "next" climbs gently.
  const conceptOrder = ['variables', 'conditionals', 'loops', 'functions', 'lists', 'dicts', 'files', 'judge', 'mixed'];
  const byConcept = (a, b) => conceptOrder.indexOf(a.concept) - conceptOrder.indexOf(b.concept) || a.level - b.level || a.difficulty - b.difficulty;
  unlimited.sort(byConcept);
  // Edition 2, sorted the same way among themselves and appended after the first edition.
  const slots2 = [];
  for (const [concept, count] of Object.entries(UNLIMITED_2)) {
    const templates = onlyEdition(concept, 2);
    for (let k = 0; k < count; k++) slots2.push({ template: templates[k % templates.length].key, label: `u2-${concept}-${k}` });
  }
  unlimited.push(...realize(slots2).map((p) => clean(p, false)).sort(byConcept));

  // Edition 3: judge the AI with a follow-up. Appended, so nothing before it changes.
  const more = followups(WEEKS.length);
  daily.push(...more.daily);
  unlimited.push(...more.unlimited);

  // Edition 4: four more weeks after the follow-up weeks, and Unlimited puzzles after edition 3's.
  WEEKS_4.forEach((week, i) => addWeek(week, WEEKS.length + FOLLOWUPS.weeks + i));
  const slots4 = [];
  for (const [concept, count] of Object.entries(UNLIMITED_4)) {
    const templates = onlyEdition(concept, 4);
    for (let k = 0; k < count; k++) slots4.push({ template: templates[k % templates.length].key, label: `u4-${concept}-${k}` });
  }
  unlimited.push(...realize(slots4).map((p) => clean(p, false)).sort(byConcept));

  // Edition 5: four more weeks after edition 4's, and Unlimited puzzles after edition 4's.
  WEEKS_5.forEach((week, i) => addWeek(week, WEEKS.length + FOLLOWUPS.weeks + WEEKS_4.length + i));
  const slots5 = [];
  for (const [concept, count] of Object.entries(UNLIMITED_5)) {
    const templates = onlyEdition(concept, 5);
    for (let k = 0; k < count; k++) slots5.push({ template: templates[k % templates.length].key, label: `u5-${concept}-${k}` });
  }
  unlimited.push(...realize(slots5).map((p) => clean(p, false)).sort(byConcept));

  // Edition 6: four more weeks after edition 5's, and Unlimited puzzles after edition 5's.
  WEEKS_6.forEach((week, i) => addWeek(week, WEEKS.length + FOLLOWUPS.weeks + WEEKS_4.length + WEEKS_5.length + i));
  const slots6 = [];
  for (const [concept, count] of Object.entries(UNLIMITED_6)) {
    const templates = onlyEdition(concept, 6);
    for (let k = 0; k < count; k++) slots6.push({ template: templates[k % templates.length].key, label: `u6-${concept}-${k}` });
  }
  UNLIMITED_6_EXTRA.forEach((key) => slots6.push({ template: key, label: `u6-${key}` }));
  unlimited.push(...realize(slots6).map((p) => clean(p, false)).sort(byConcept));

  const number = (list, prefix) => Fables.assignSerials(list).map((p) => {
    const id = `${prefix}-${String(p.serial).padStart(4, '0')}`;
    return { id, ...p, ...(p.parts && { parts: p.parts.map((q, k) => ({ id: `${id}${'abc'[k]}`, ...q })) }) };
  });
  const bank = {
    game: 'CodeFables', seed: SEED, generator: 'build-bank.js v6', firstDay: FIRST_MONDAY,
    daily: number(daily, 'cf-d'), unlimited: number(unlimited, 'cf-u'),
  };
  // Puzzle versions: compared with the bank being replaced, a puzzle whose content changed goes up one.
  const versioned = Fables.versionPuzzles(bank, committedBank());
  Fables.assertBank(versioned);
  return versioned;
}

// The bank in puzzles/bank.js now, or null before the first build.
function committedBank() {
  try {
    const sandbox = {};
    new Function('window', require('node:fs').readFileSync(join(ROOT, 'puzzles', 'bank.js'), 'utf8'))(sandbox);
    return sandbox.CODEFABLES_BANK ?? null;
  } catch {
    return null;
  }
}

module.exports = { build, runAll, shown };

if (require.main === module) {
  const bank = build();
  writeFileSync(join(ROOT, 'puzzles', 'bank.js'), `// Generated by tools/build-bank.js. Do not edit by hand.\nwindow.CODEFABLES_BANK = ${JSON.stringify(bank, null, 1)};\n`);
  const types = (list) => list.flatMap((p) => p.parts ?? [p]).reduce((m, p) => ({ ...m, [p.type]: (m[p.type] ?? 0) + 1 }), {});
  console.log(`Wrote ${bank.daily.length} daily ${JSON.stringify(types(bank.daily))} and ${bank.unlimited.length} unlimited ${JSON.stringify(types(bank.unlimited))} puzzles.`);
}
