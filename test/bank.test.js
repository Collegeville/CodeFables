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

const committed = loadBank();

test('the committed bank is exactly what the builder makes', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(build())));
});

test('the bank passes the core checks: IDs, serials, Sunday capstones, the weekly climb', () => {
  assert.deepEqual(Fables.validateBank(committed), { ok: true, errors: [] });
  assert.equal(committed.daily.length, 28);
  assert.equal(committed.unlimited.length, 60);
});

test('every puzzle has a well-formed answer, explanation and moral', () => {
  for (const p of [...committed.daily, ...committed.unlimited]) {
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

test('the daily track uses each template at most once and covers every concept and type', () => {
  const templates = committed.daily.map((p) => p.template);
  assert.equal(new Set(templates).size, templates.length);
  const concepts = new Set(committed.daily.map((p) => p.concept));
  for (const c of ['variables', 'conditionals', 'loops', 'functions', 'lists', 'judge']) assert.ok(concepts.has(c), c);
  assert.deepEqual(new Set(committed.daily.map((p) => p.type)), new Set(['trace', 'bug', 'pick']));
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
    assert.equal(sandbox.CODEFABLES_BANK.unlimited.length, 60);
    assert.ok(readFileSync(join(out, 'index.html'), 'utf8').includes('CodeFables'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the vendored core matches its VERSION', () => {
  assert.equal(Fables.VERSION, readFileSync(join(__dirname, '..', 'fables-core', 'VERSION'), 'utf8').trim());
});
