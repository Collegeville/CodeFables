# CodeFables

A daily puzzle for reading and judging code. The player never writes code: they read a few lines of Python, predict what it prints, spot the planted bug, or pick the one correct version among three AI suggestions. It is the entry-level game in the Fables family, aimed at first-semester (CS1) content, and is built on [FablesCore](https://github.com/Collegeville/FablesCore).

> **Spoiler notice:** the puzzles and their answers are open content, and you're welcome to browse them. Reading ahead will spoil your own fun, so play first: [play CodeFables](https://collegeville.github.io/CodeFables/).

## Puzzle types

| Type | What the player does |
| --- | --- |
| Trace it | Reads the code and chooses what it prints, from four outputs. The wrong choices are what the code would print under a common misconception. |
| Spot the bug | Taps the line with the planted bug. Afterwards the fix and the real outputs are shown. A tap one line away shows as yellow in the shared grid. |
| Judge the AI | Reads three implementations of one small task and taps the correct one. Afterwards the explanation says what is wrong with each of the others. |

Every puzzle covers one of eight concepts (variables, conditionals, loops, functions, lists and strings, dictionaries, files and errors, judge the AI) and ends with a one-line moral. Players get two tries.

## Preview

In GitHub Desktop, choose **Repository > Show in Finder** and double-click `index.html`. Add `?date=2026-11-25` to the end of the address to play another day; the bank covers 2026-11-23 through 2027-05-23.

## How the puzzles are made and checked

Puzzles come from templates in `tools/templates.js`, each a small piece of Python with chosen values. `node tools/build-bank.js` (or ask Claude to) makes the bank, `puzzles/bank.js`:

- **Every answer comes from running the code**, in Python, by `tools/runner.py`. Nothing in the bank is typed by hand. A trace puzzle is kept only if it has four different printed outputs; a bug puzzle only if the bug really changes what is printed and the fix runs cleanly; a judge puzzle only if exactly the marked candidate behaves like a reference implementation on its tests. A draw that fails is retried with new values.
- **Difficulty** is scored from the code's structure: lines, concepts combined, nesting depth, the distance between the bug and where its symptom shows, the puzzle type and the template's level. Sunday capstones add the number of concepts they combine.
- **Weeks** follow themes (variables and conditionals; loops and lists; functions and lists; functions, conditionals and loops). Each week climbs from Monday to Saturday and ends with a Sunday capstone where several concepts interact and the bug hides in the seams. No template repeats in the daily track.
- **The bank** now has 26 weeks of daily puzzles (182, through 2027-05-23) and 155 Unlimited ones, built in six editions. Editions 1 and 2 hold the first twelve weeks (84, through 2027-02-14) and 90 Unlimited ones across all concepts and three levels. The first four weeks and first 60 unlimited (edition 1) are pinned by `test/fixtures/bank-v1.json`: extending the bank must leave every published puzzle, its ID and its number exactly as they were. Edition 2 added 19 templates; in the daily track a template returns only after four weeks, with new values, and no two daily puzzles are alike.

- **Edition 3** (`tools/followups.js`) adds two weeks of Judge the AI with a follow-up, and 12 Unlimited ones. Each task has one correct version, two wrong ones and four calls; every version is run on every call, and each wrong one must differ on exactly one. `test/fixtures/bank-v2.json` pins everything before it.
- **Edition 4** (`WEEKS_4` in `tools/build-bank.js`) adds 19 templates (11 themed, four judge tasks, four capstones) and four weeks after the follow-up weeks, through 2027-03-28, plus 11 Unlimited puzzles. The new weeks use the new templates first. `test/fixtures/bank-v3.json` pins everything before it.
- **Edition 5** (`WEEKS_5`) adds 19 templates (11 themed, four judge tasks, four capstones) and four weeks after edition 4's, through 2027-04-25, plus 11 Unlimited puzzles. Themes: decimal sums and ==, rounding halves to even, one-line if, "not both" against "neither", enumerate counting from 0, continue, changing a for loop's variable, defaults fixed at def, a function changing a list it is passed, pop, and repeated rows sharing one list. `test/fixtures/bank-v4.json` pins everything before it.
- **Edition 6, "Beyond lists"** (`WEEKS_6`) adds the CS1 topics the first five editions missed, found by mapping a typical CS1 course onto the bank: 31 templates and four weeks after edition 5's, through 2027-05-23, plus 31 Unlimited puzzles. Two new concepts, **dictionaries** (`get` with a default, overwriting a key, looping over keys, `in` checks keys, changing a dict while looping) and **files and errors** (`try`/`except` paths, `finally`, returning a real-looking value on failure, the `\n` on each line read, splitting a file's text, converting what you read), plus **typed input** under variables (`input()` returns text, `int()` cuts off fractions) and **string methods** under lists and strings (methods return a new string, `find` against `in`, `replace` with a count, `join` needs text, `split` keeps spaces). A puzzle can give what the user types (`stdin`) and small files (`files`); `tools/runner.py` feeds and writes them, and the code's comments show them to the player, so these answers are run like every other. `test/fixtures/bank-v5.json` pins everything before it.

To add puzzles: add templates with the next `edition` number, add a new block of weeks after the last one (like `WEEKS_4`), and Unlimited slots to a new block appended after the last, rebuild, and pin the old bank in a new fixture. Earlier weeks draw only on their own edition's templates, so they stay identical.

## Publishing

`.github/workflows/publish.yml` runs just after midnight US Central every day, on every push to `main`, and on demand. It runs the tests, builds `dist/` with `tools/build-site.js`, and deploys to GitHub Pages. Only daily puzzles through today are published, so tomorrow's answers cannot be read from the site. One-time setup: in **Settings > Pages**, set the source to **GitHub Actions**.

## FablesCore

The `fables-core` folder is a copy of FablesCore (see `fables-core/VERSION`). The **Update FablesCore** workflow checks weekly for a newer release and opens a pull request with it. One-time setup: **Settings > Actions > General > Workflow permissions**, tick **Allow GitHub Actions to create and approve pull requests**.

## Decisions

- Python, because it is the most common CS1 language and what students see when AI hands them code.
- Expected outputs are stored, not computed in the browser (no Pyodide): fast, works offline, and every stored output is verified by running the code when the bank is built.
- Two tries per puzzle.
- Judge-the-AI puzzles explain what is wrong with each wrong suggestion after the player answers, rather than asking the player to name it. Edition 3 adds a second step for some: given a wrong version, which call shows that it is wrong?

## Tests

`npm test` (Node 20 or later and python3). It rebuilds the bank from the templates and checks it matches the committed file, so every answer is re-verified by running the code; checks the bank against the core's rules; and checks the published-site build.

## License

Code is under the [MIT License](LICENSE). Documents, written content, images, audio, and video are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see [LICENSE-CONTENT](LICENSE-CONTENT). © 2026 Michael A. Heroux.

## Image policy

No photos or likenesses of any real person, living or dead, appear in this repo or on anything built from it. All images are created together with Claude, so Michael A. Heroux owns them and they are licensed CC BY 4.0. The only exception is Michael himself: his standard professional portrait and an occasional informal photo. Any other exception needs Michael's explicit approval for that specific case. Future contributors, including AI coding sessions, must follow this policy.
