'use strict';
// Every puzzle is checked by running its code. These tests rebuild the bank from the templates
// (needs python3) and confirm the committed file matches, then check the published-site build.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const Fables = require('../fables-core/fables.js');
const { build } = require('../tools/build-bank.js');
const { buildSite, loadBank } = require('../tools/build-site.js');

// A version is metadata, not content: pins of published puzzles leave it out.
const unversioned = (list) => list.map(({ puzzleVersion, ...p }) => p);
const committed = loadBank();

test('the committed bank is exactly what the builder makes', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(build())));
});

test('the bank passes the core checks: IDs, serials, Sunday capstones, the weekly climb', () => {
  assert.deepEqual(Fables.validateBank(committed), { ok: true, errors: [] });
  assert.equal(committed.daily.length, 182); // 26 weeks, 2026-11-23 to 2027-05-23
  assert.equal(committed.unlimited.length, 155);
});

// The first edition is published: players have records, streaks and links against it. Extending
// the bank must leave every one of those puzzles exactly as it was, IDs and serials included.
test('extending the bank never changes a puzzle that already exists', () => {
  const v1 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v1.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v1.daily.length)), v1.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v1.unlimited.length)), v1.unlimited);
  const v2 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v2.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v2.daily.length)), v2.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v2.unlimited.length)), v2.unlimited);
  const v3 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v3.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v3.daily.length)), v3.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v3.unlimited.length)), v3.unlimited);
  const v4 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v4.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v4.daily.length)), v4.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v4.unlimited.length)), v4.unlimited);
  const v5 = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'bank-v5.json'), 'utf8'));
  assert.deepEqual(unversioned(committed.daily.slice(0, v5.daily.length)), v5.daily);
  assert.deepEqual(unversioned(committed.unlimited.slice(0, v5.unlimited.length)), v5.unlimited);
});

// Edition 6 ("Beyond lists") adds typed input and files. Their answers are run for real: the runner
// feeds the typed lines and writes the files, and the code's comments show both to the player.
test('edition 6 covers dictionaries, files and errors, and shows any input or file it uses', () => {
  const all = [...committed.daily.flatMap((d) => d.parts ?? [d]), ...committed.unlimited];
  const concepts = new Set(all.map((p) => p.concept));
  for (const c of ['dicts', 'files']) assert.ok(concepts.has(c), c);
  for (const p of all) {
    const text = p.code ?? (p.lines ?? []).join('\n');
    if (/\binput\(/.test(text)) assert.match(text, /^# The user types: /m, `${p.id} reads input but doesn't show it`);
    const opened = [...text.matchAll(/open\("([^"]+)"\)/g)].map((m) => m[1]);
    for (const name of opened) assert.ok(text.includes(`# ${name} contains:`), `${p.id} opens ${name} but doesn't show it`);
  }
});

test('a follow-up day judges three versions, then shows what is wrong with one', () => {
  const days = committed.daily.filter((d) => d.parts);
  assert.equal(days.length, 14);
  for (const d of days) assert.deepEqual(d.parts.map((p) => p.type), d.capstone ? ['pick', 'probe', 'probe'] : ['pick', 'probe'], d.id);
  for (const p of [...days.flatMap((d) => d.parts), ...committed.unlimited].filter((q) => q.type === 'probe')) assert.equal(new Set(p.choices).size, 4, p.id);
});

test('every puzzle has a well-formed answer, explanation and moral', () => {
  for (const p of [...committed.daily.flatMap((d) => d.parts ?? [d]), ...committed.unlimited]) {
    const where = p.id;
    assert.ok(p.explanation && p.moral && p.title, `${where} is missing text`);
    if (p.type === 'trace') {
      assert.equal(p.choices.length, 4, where);
      assert.equal(new Set(p.choices).size, 4, `${where} has duplicate choices`);
    }
    if (p.type === 'pick') assert.equal(p.choices.length, 3, where);
    if (p.type === 'bug') assert.ok(p.lines[p.answer].trim() && p.fix, `${where} points at a blank line`);
    const options = p.type === 'bug' ? p.lines : p.choices;
    assert.ok(Number.isInteger(p.answer) && p.answer >= 0 && p.answer < options.length, `${where} answer out of range`);
  }
});

test('a template comes back in the daily track only after four weeks, and every concept and type appears', () => {
  const lastWeek = new Map();
  committed.daily.forEach((p, i) => {
    const week = Math.floor(i / 7);
    if (!p.capstone && lastWeek.has(p.template)) assert.ok(week - lastWeek.get(p.template) > 4, `${p.id}: ${p.template} repeats too soon`);
    lastWeek.set(p.template, week);
  });
  const fingerprints = committed.daily.flatMap((d) => d.parts ?? [d]).map((p) => JSON.stringify([p.code, p.lines, p.choices]));
  assert.equal(new Set(fingerprints).size, fingerprints.length, 'two daily puzzles are identical');
  const concepts = new Set(committed.daily.map((p) => p.concept));
  for (const c of ['variables', 'conditionals', 'loops', 'functions', 'lists', 'judge']) assert.ok(concepts.has(c), c);
  assert.deepEqual(new Set(committed.daily.flatMap((d) => d.parts ?? [d]).map((p) => p.type)), new Set(['trace', 'bug', 'pick', 'probe']));
});

test('the published site holds only daily puzzles through today', () => {
  const out = mkdtempSync(join(tmpdir(), 'codefables-'));
  try {
    const tenth = Fables.addDays(committed.firstDay, 9);
    const r = buildSite(tenth, out);
    assert.equal(r.daily, 10);
    const sandbox = {};
    new Function('window', readFileSync(join(out, 'puzzles', 'bank.js'), 'utf8'))(sandbox);
    assert.equal(sandbox.CODEFABLES_BANK.daily.at(-1).date, tenth);
    assert.equal(sandbox.CODEFABLES_BANK.unlimited.length, committed.unlimited.length);
    assert.ok(readFileSync(join(out, 'index.html'), 'utf8').includes('CodeFables'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(__dirname, '..', 'fables-core', 'VERSION'), 'utf8').trim());
});
