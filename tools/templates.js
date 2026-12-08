// CodeFables puzzle templates. Each template makes one puzzle from a few chosen values.
//
// Three puzzle types:
//   trace: predict what the code prints. `mutants` are versions with a common misconception;
//          what they print becomes the wrong choices, so distractors are mistakes people make.
//   bug:   tap the line with the planted bug. `fix` is the corrected line; the builder runs both
//          versions and keeps the puzzle only if the bug really changes what is printed.
//   pick:  three implementations of one small task; tap the correct one. The builder runs each
//          against `tests` and keeps the puzzle only if exactly the marked one matches `ref`.
//
// Nothing here states an answer: every printed value comes from running the code
// (tools/runner.py). `explain` receives the real outputs.
//
// level: 1 = one idea, small values; 2 = a second idea or a subtler trap; 3 = a trap that hides.

'use strict';

const NAMES = ['score', 'count', 'total', 'points', 'level', 'stock', 'steps', 'coins'];
const ITEMS = ['apples', 'books', 'tickets', 'chairs', 'shirts', 'pens'];
const PEOPLE = ['Ana', 'Ben', 'Chen', 'Dara', 'Eli', 'Fay', 'Gus', 'Hana'];

const lines = (...ls) => ls.join('\n');
const show = (s) => (s === '' ? '(nothing)' : s);

const T = [];
const add = (t) => T.push(t);

// ---------------------------------------------------------------- variables and assignment

add({
  key: 'var-swap', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(11, 19)];
    return {
      title: 'What does this print?',
      code: lines(`a = ${a}`, `b = ${b}`, 'a = b', 'b = a', 'print(a, b)'),
      mutants: [lines(`a, b = ${b}, ${a}`, 'print(a, b)'), lines(`print(${a}, ${b})`), lines(`print(${a}, ${a})`)],
      explain: (out) => `After a = b, both names hold ${b}, so b = a changes nothing. It prints ${out}. A real swap needs a, b = b, a.`,
      moral: 'Once a value is overwritten, it is gone.',
    };
  },
});

add({
  key: 'var-no-update', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const [p, q, p2] = [r.int(2, 6), r.int(3, 5), r.int(7, 9)];
    return {
      title: 'What does this print?',
      code: lines(`price = ${p}`, `quantity = ${q}`, 'total = price * quantity', `price = ${p2}`, 'print(total)'),
      mutants: [`print(${p2} * ${q})`, `print(${p} + ${q})`, `print(${p2} * ${q} - ${p})`],
      explain: (out) => `total was worked out when price was ${p}. Changing price afterwards does not recompute it, so it prints ${out}.`,
      moral: 'A variable remembers a value, not a formula.',
    };
  },
});

add({
  key: 'var-augmented', concept: 'variables', type: 'trace', level: 2,
  make(r) {
    const [a, b, c] = [r.int(2, 5), r.int(2, 4), r.int(2, 3)];
    return {
      title: 'What does this print?',
      code: lines(`x = ${a}`, `x += ${b}`, `x *= ${c}`, 'x -= 1', 'print(x)'),
      mutants: [`print(${a} + ${b} * ${c} - 1)`, `print((${a} + ${b}) * (${c} - 1))`, `print(${a} * ${c} + ${b} - 1)`],
      explain: (out) => `Each line updates x in turn: ${a} + ${b} = ${a + b}, times ${c} is ${(a + b) * c}, minus 1 is ${out}.`,
      moral: 'Trace one line at a time; do not jump to the end.',
    };
  },
});

add({
  key: 'var-string-plus', concept: 'variables', type: 'trace', level: 2,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 9)];
    return {
      title: 'What does this print?',
      code: lines(`a = "${a}"`, `b = "${b}"`, 'c = a + b', 'print(c * 2)'),
      mutants: [`print(${(a + b) * 2})`, `print(${a + b})`, `print("${a}${b}")`],
      explain: (out) => `"${a}" and "${b}" are text, so + joins them into "${a}${b}", and * 2 repeats it: ${out}.`,
      moral: 'Quotes make text, even when the text looks like a number.',
    };
  },
});

add({
  key: 'var-average-precedence', concept: 'variables', type: 'bug', level: 2,
  make(r) {
    const [a, b, c] = [r.int(60, 99), r.int(60, 99), r.int(60, 99)];
    return {
      title: 'This should print the average of three scores. Tap the line with the bug.',
      lines: [`a = ${a}`, `b = ${b}`, `c = ${c}`, 'average = a + b + c / 3', 'print(average)'],
      bugLine: 3, fix: 'average = (a + b + c) / 3', symptomLine: 4,
      explain: ({ buggy, fixed }) => `Division happens before addition, so only c is divided by 3 and it prints ${buggy}. With parentheses, (a + b + c) / 3 gives ${fixed}.`,
      moral: 'When in doubt, add parentheses and say what you mean.',
    };
  },
});

add({
  key: 'var-int-division', concept: 'variables', type: 'trace', level: 3,
  make(r) {
    const [total, people] = [r.int(10, 30) * 2 + 1, r.pick([2, 4])];
    return {
      title: 'What does this print?',
      code: lines(`pizza_slices = ${total}`, `people = ${people}`, 'each = pizza_slices // people', 'left = pizza_slices % people', 'print(each, left)'),
      mutants: [`print(${total / people}, 0)`, `print(${Math.floor(total / people)}, 0)`, `print(${Math.ceil(total / people)}, ${total % people})`],
      explain: (out) => `// divides and drops the fraction, and % gives the remainder, so it prints ${out}.`,
      moral: 'Know which division you asked for.',
    };
  },
});

// ---------------------------------------------------------------- conditionals

add({
  key: 'cond-boundary', concept: 'conditionals', type: 'bug', level: 1,
  make(r) {
    const cut = r.pick([90, 80, 70]);
    const grade = { 90: 'A', 80: 'B', 70: 'C' }[cut];
    const lower = { A: 'B', B: 'C', C: 'D' }[grade];
    return {
      title: `A score of ${cut} or more earns ${grade}. Tap the line with the bug.`,
      lines: ['def grade(score):', `    if score > ${cut}:`, `        return "${grade}"`, `    return "${lower}"`, '', `print(grade(${cut}))`],
      bugLine: 1, fix: `    if score >= ${cut}:`, symptomLine: 5,
      explain: ({ buggy, fixed }) => `A score of exactly ${cut} is not greater than ${cut}, so it gets ${buggy}. Using >= gives ${fixed}.`,
      moral: 'Test the boundary; that is where the bugs live.',
    };
  },
});

add({
  key: 'cond-elif-order', concept: 'conditionals', type: 'trace', level: 1,
  make(r) {
    const t = r.int(12, 40);
    return {
      title: 'What does this print?',
      code: lines(`temp = ${t}`, 'if temp > 10:', '    print("mild")', 'elif temp > 25:', '    print("hot")', 'else:', '    print("cold")'),
      mutants: ['print("hot")', 'print("mild")\nprint("hot")', 'print("cold")'],
      explain: (out) => `The first true condition wins. ${t} > 10 is true, so it prints ${out} and never checks the rest${t > 25 ? ', even though the temperature is also over 25' : ''}.`,
      moral: 'In an if-elif chain, order is the logic.',
    };
  },
});

add({
  key: 'cond-and-or', concept: 'conditionals', type: 'bug', level: 2,
  make(r) {
    const age = r.pick([8, 25, 40, 70]);
    return {
      title: 'This should say whether someone is a teenager (13 to 19). Tap the line with the bug.',
      lines: ['def is_teen(age):', '    if age >= 13 or age <= 19:', '        return True', '    return False', '', `print(is_teen(${age}))`],
      bugLine: 1, fix: '    if age >= 13 and age <= 19:', symptomLine: 5,
      explain: ({ buggy }) => `With or, any age passes one of the two tests, so is_teen(${age}) prints ${buggy}. Both tests must hold, so it needs and.`,
      moral: 'Read "or" out loud and ask who it lets in.',
    };
  },
});

add({
  key: 'cond-nested', concept: 'conditionals', type: 'trace', level: 2,
  make(r) {
    const [x, y] = [r.int(-5, 5) || 3, r.int(-5, 5) || -2];
    return {
      title: 'What does this print?',
      code: lines(`x = ${x}`, `y = ${y}`, 'if x > 0:', '    if y > 0:', '        print("both")', '    else:', '        print("only x")', 'else:', '    print("x not positive")'),
      mutants: ['print("both")', 'print("only x")', 'print("x not positive")', 'print("only y")'],
      explain: (out) => `x is ${x}, so x > 0 is ${x > 0 ? 'true' : 'false'}${x > 0 ? `; then y is ${y}, so y > 0 is ${y > 0 ? 'true' : 'false'}` : ' and the inner test is never reached'}. It prints ${out}.`,
      moral: 'Indentation is the map; follow it.',
    };
  },
});

add({
  key: 'cond-equals-text', concept: 'conditionals', type: 'bug', level: 2,
  make(r) {
    const reply = r.pick(['Yes', 'YES', 'yes ']);
    return {
      title: 'This should treat "yes", "Yes" and "YES" (and stray spaces) the same. Tap the line with the bug.',
      lines: [`reply = "${reply}"`, 'if reply == "yes":', '    print("Saved")', 'else:', '    print("Cancelled")'],
      bugLine: 1, fix: 'if reply.strip().lower() == "yes":', symptomLine: 4,
      explain: ({ buggy, fixed }) => `"${reply}" is not exactly "yes", so it prints ${buggy}. Cleaning it with .strip().lower() first gives ${fixed}.`,
      moral: 'People do not type the way you expect.',
    };
  },
});

add({
  key: 'cond-missing-else', concept: 'conditionals', type: 'trace', level: 3,
  make(r) {
    const n = r.pick([0, -3, 7]);
    return {
      title: 'What does this print?',
      code: lines('def sign(n):', '    if n > 0:', '        return "positive"', '    if n < 0:', '        return "negative"', '', `print(sign(${n}))`),
      mutants: ['print("zero")', 'print("positive")', 'print("negative")', 'print("")'],
      explain: (out) => n === 0
        ? 'Neither if is true for 0, and the function reaches its end without a return, so it gives back None.'
        : `${n} matches one of the two tests, so it prints ${out}. (Try 0: it would print None, because no case covers it.)`,
      moral: 'Every path through a function should say what it returns.',
    };
  },
});

// ---------------------------------------------------------------- loops

add({
  key: 'loop-off-by-one-sum', concept: 'loops', type: 'bug', level: 1,
  make(r) {
    const n = r.pick([5, 10, 20]);
    return {
      title: `This should add up 1 through ${n}. Tap the line with the bug.`,
      lines: ['total = 0', `for i in range(1, ${n}):`, '    total += i', 'print(total)'],
      bugLine: 1, fix: `for i in range(1, ${n + 1}):`, symptomLine: 3,
      explain: ({ buggy, fixed }) => `range(1, ${n}) stops before ${n}, so ${n} is never added and it prints ${buggy}. range(1, ${n + 1}) gives ${fixed}.`,
      moral: 'Check the first and last trip through every loop.',
    };
  },
});

add({
  key: 'loop-count-runs', concept: 'loops', type: 'trace', level: 1,
  make(r) {
    const [a, b, s] = [r.int(0, 3), r.int(10, 16), r.pick([2, 3])];
    return {
      title: 'How many times does the loop body run? What does this print?',
      code: lines('count = 0', `for i in range(${a}, ${b}, ${s}):`, '    count += 1', 'print(count)'),
      mutants: [`print(${Math.floor((b - a) / s) + 1})`, `print(${b - a})`, `print(${Math.ceil((b - a) / s) - 1})`, `print(${Math.ceil((b - a) / s) + 1})`],
      explain: (out) => `i takes the values ${Array.from({ length: Math.ceil((b - a) / s) }, (_, k) => a + k * s).join(', ')}, stopping before ${b}: ${out} times.`,
      moral: 'Write out the first few values; do not guess the count.',
    };
  },
});

add({
  key: 'loop-while-halving', concept: 'loops', type: 'trace', level: 2,
  make(r) {
    const n = r.pick([20, 50, 100, 37]);
    return {
      title: 'What does this print?',
      code: lines(`n = ${n}`, 'steps = 0', 'while n > 1:', '    n = n // 2', '    steps += 1', 'print(steps, n)'),
      mutants: [`print(${Math.floor(Math.log2(n)) + 1}, 0)`, `print(${Math.floor(Math.log2(n)) - 1}, 2)`, `print(${n / 2}, 1)`],
      explain: (out) => {
        const path = [n];
        while (path[path.length - 1] > 1) path.push(Math.floor(path[path.length - 1] / 2));
        return `n goes ${path.join(' → ')}: ${path.length - 1} halvings, and the loop stops when n reaches 1. It prints ${out}.`;
      },
      moral: 'A while loop stops the moment its test turns false, not a step later.',
    };
  },
});

add({
  key: 'loop-reset-inside', concept: 'loops', type: 'bug', level: 2,
  make(r) {
    const nums = [r.int(2, 9), r.int(2, 9), r.int(2, 9), r.int(2, 9)];
    return {
      title: 'This should add up the list. Tap the line with the bug.',
      lines: [`numbers = [${nums.join(', ')}]`, 'for n in numbers:', '    total = 0', '    total += n', 'print(total)'],
      bugLine: 2, fix: 'total = 0', symptomLine: 4,
      fixNote: 'Set total = 0 once, before the loop.',
      fixedLines: [`numbers = [${nums.join(', ')}]`, 'total = 0', 'for n in numbers:', '    total += n', 'print(total)'],
      explain: ({ buggy, fixed }) => `total is set back to 0 on every trip, so only the last number survives: ${buggy}. Starting total before the loop gives ${fixed}.`,
      moral: 'Ask what each line does on the second trip, not just the first.',
    };
  },
});

add({
  key: 'loop-nested-count', concept: 'loops', type: 'trace', level: 3,
  make(r) {
    const [a, b] = [r.int(2, 4), r.int(2, 4)];
    return {
      title: 'What does this print?',
      code: lines('count = 0', `for i in range(${a}):`, `    for j in range(i, ${b}):`, '        count += 1', 'print(count)'),
      mutants: [`print(${a * b})`, `print(${a + b})`, `print(${a * b - 1})`],
      explain: (out) => `The inner loop starts at i, so it runs fewer times as i grows. Adding the trips up gives ${out}.`,
      moral: 'When one loop depends on another, count each row separately.',
    };
  },
});

add({
  key: 'loop-early-break', concept: 'loops', type: 'trace', level: 2,
  make(r) {
    const nums = [r.int(1, 4), r.int(5, 8), r.int(10, 14), r.int(1, 4), r.int(20, 25)];
    return {
      title: 'What does this print?',
      code: lines(`numbers = [${nums.join(', ')}]`, 'found = 0', 'for n in numbers:', '    if n > 9:', '        found = n', '        break', 'print(found)'),
      mutants: [`print(${nums[4]})`, `print(${nums.filter((n) => n > 9).length})`, 'print(0)'],
      explain: (out) => `break leaves the loop at the first number over 9, so later ones are never seen: ${out}.`,
      moral: 'break means first, not best.',
    };
  },
});

// ---------------------------------------------------------------- functions

add({
  key: 'fn-print-not-return', concept: 'functions', type: 'trace', level: 1,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 9)];
    return {
      title: 'What does this print?',
      code: lines('def add(a, b):', '    print(a + b)', '', `total = add(${a}, ${b})`, 'print(total)'),
      mutants: [`print(${a + b})\nprint(${a + b})`, `print(${a + b})`, 'print(None)'],
      explain: () => `add prints ${a + b} itself but returns nothing, so total is None and the second print shows None.`,
      moral: 'Showing a value is not the same as handing it back.',
    };
  },
});

add({
  key: 'fn-print-not-return-bug', concept: 'functions', type: 'bug', level: 2,
  make(r) {
    const n = r.int(3, 9);
    return {
      title: `This should print ${2 * n + 1}. Tap the line with the bug.`,
      lines: ['def double(n):', '    print(n * 2)', '', `result = double(${n})`, 'if result is not None:', '    print(result + 1)', 'else:', '    print("no result")'],
      bugLine: 1, fix: '    return n * 2', symptomLine: 7,
      explain: ({ buggy, fixed }) => `double prints its answer instead of returning it, so result is None and the output is ${buggy}. With return it prints ${fixed}.`,
      moral: 'A function that prints is talking to you; one that returns is talking to the program.',
    };
  },
});

add({
  key: 'fn-local-scope', concept: 'functions', type: 'trace', level: 2,
  make(r) {
    const [x, y] = [r.int(1, 9), r.int(10, 19)];
    return {
      title: 'What does this print?',
      code: lines(`x = ${x}`, '', 'def change():', `    x = ${y}`, '    return x', '', 'change()', 'print(x)'),
      mutants: [`print(${y})`, 'print(None)', `print(${x + y})`],
      explain: (out) => `The x inside change is a new local name; the outer x is untouched, so it prints ${out}.`,
      moral: 'A name inside a function is its own, unless you hand the value back.',
    };
  },
});

add({
  key: 'fn-return-in-loop', concept: 'functions', type: 'bug', level: 2,
  make(r) {
    const nums = [r.int(1, 9), r.int(11, 19), r.int(1, 9)];
    const target = nums[1];
    return {
      title: `contains should report whether ${target} is in the list. Tap the line with the bug.`,
      lines: ['def contains(items, target):', '    for item in items:', '        if item == target:', '            return True', '        else:', '            return False', '', `print(contains([${nums.join(', ')}], ${target}))`],
      bugLine: 5, fix: '            continue', symptomLine: 7,
      fixNote: 'Drop the else, and return False only after the loop.',
      fixedLines: ['def contains(items, target):', '    for item in items:', '        if item == target:', '            return True', '    return False', '', `print(contains([${nums.join(', ')}], ${target}))`],
      explain: ({ buggy }) => `The function returns False after checking only the first item, so it prints ${buggy}. It should return False only after the loop has seen every item.`,
      moral: 'Do not decide "not found" until you have looked everywhere.',
    };
  },
});

add({
  key: 'fn-argument-order', concept: 'functions', type: 'trace', level: 1,
  make(r) {
    const [w, h] = [r.int(2, 6), r.int(7, 12)];
    return {
      title: 'What does this print?',
      code: lines('def describe(width, height):', '    return f"{width} wide, {height} tall"', '', `print(describe(height=${h}, width=${w}))`),
      mutants: [`print("${h} wide, ${w} tall")`, `print("${w}, ${h}")`, `print("width wide, height tall")`],
      explain: (out) => `Named arguments go to the matching parameter wherever they appear, so it prints ${out}.`,
      moral: 'Names beat positions when you want to be sure.',
    };
  },
});

add({
  key: 'fn-call-twice', concept: 'functions', type: 'trace', level: 3,
  make(r) {
    const n = r.int(2, 5);
    return {
      title: 'What does this print?',
      code: lines('def bump(counts):', '    counts.append(len(counts))', '    return counts', '', `data = [${Array.from({ length: n }, (_, i) => i).join(', ')}]`, 'bump(data)', 'bump(data)', 'print(len(data))'),
      mutants: [`print(${n})`, `print(${n + 1})`, `print(${n * 2})`],
      explain: (out) => `A list passed to a function is the same list, not a copy, so both calls grow data: ${out}.`,
      moral: 'Passing a list lends it; the function can change it.',
    };
  },
});

// ---------------------------------------------------------------- lists and strings

add({
  key: 'list-alias', concept: 'lists', type: 'trace', level: 1,
  make(r) {
    const n = r.int(2, 4);
    return {
      title: 'What does this print?',
      code: lines(`a = [${Array.from({ length: n }, (_, i) => i + 1).join(', ')}]`, 'b = a', `b.append(${n + 1})`, 'print(len(a))'),
      mutants: [`print(${n})`, `print(${n + 2})`, 'print(1)'],
      explain: (out) => `b = a does not copy the list; both names point at the same one, so a has ${out} items.`,
      moral: 'Two names, one list.',
    };
  },
});

add({
  key: 'list-remove-while-looping', concept: 'lists', type: 'trace', level: 3,
  make(r) {
    const nums = r.pick([[2, 4, 5, 6, 8], [1, 2, 4, 7, 8, 10], [4, 6, 3, 8, 10]]);
    return {
      title: 'This tries to remove the even numbers. What does it print?',
      code: lines(`nums = [${nums.join(', ')}]`, 'for n in nums:', '    if n % 2 == 0:', '        nums.remove(n)', 'print(nums)'),
      mutants: [`print([${nums.filter((n) => n % 2).join(', ')}])`, 'print([])', `print([${nums.join(', ')}])`],
      explain: (out) => `Removing an item shifts the rest left, so the loop skips the number right after each removal. It prints ${out}, with evens left behind.`,
      moral: 'Do not change a list while you are walking through it.',
    };
  },
});

add({
  key: 'list-slice', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const word = r.pick(['PYTHON', 'MARKET', 'GARDEN', 'PLANET', 'SILVER']);
    const [a, b] = [1, r.int(3, 4)];
    return {
      title: 'What does this print?',
      code: lines(`word = "${word}"`, `print(word[${a}:${b}], word[-1])`),
      mutants: [`print("${word.slice(a, b + 1)}", "${word[0]}")`, `print("${word.slice(a - 1, b)}", "${word[word.length - 1]}")`, `print("${word.slice(a, b + 1)}", "${word[word.length - 1]}")`],
      explain: (out) => `word[${a}:${b}] starts at index ${a} and stops before ${b}, and word[-1] is the last letter: ${out}.`,
      moral: 'Slices include the start and exclude the end.',
    };
  },
});

add({
  key: 'list-average-empty', concept: 'lists', type: 'bug', level: 2,
  make(r) {
    return {
      title: 'average should return 0 for an empty list. Tap the line with the bug.',
      lines: ['def average(values):', '    if values == None:', '        return 0', '    return sum(values) / len(values)', '', `print(average([${r.int(1, 9)}, ${r.int(1, 9)}]))`, 'print(average([]))'],
      bugLine: 1, fix: '    if len(values) == 0:', symptomLine: 6,
      explain: ({ buggy }) => `The first call works, but an empty list is not None, so the guard never fires and dividing by len([]) = 0 raises ${buggy.split('Error: ')[1]}. The check should be len(values) == 0.`,
      moral: 'Ask about empty before you divide.',
      _r: r,
    };
  },
});

add({
  key: 'list-index-last', concept: 'lists', type: 'bug', level: 1,
  make(r) {
    const names = r.shuffle(PEOPLE).slice(0, r.int(3, 5));
    return {
      title: 'This should print the last name in the list. Tap the line with the bug.',
      lines: [`names = [${names.map((n) => `"${n}"`).join(', ')}]`, 'last = names[len(names)]', 'print(last)'],
      bugLine: 1, fix: 'last = names[len(names) - 1]', symptomLine: 2,
      explain: ({ buggy, fixed }) => `Indexes start at 0, so the last one is len(names) - 1. names[len(names)] raises ${buggy.split('Error: ')[1]}; the fix prints ${fixed}.`,
      moral: 'Counting starts at zero; the last index is one less than the length.',
    };
  },
});

add({
  key: 'str-immutable', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const w = r.pick(['hello', 'river', 'quiet', 'cabin']);
    return {
      title: 'What does this print?',
      code: lines(`word = "${w}"`, 'word.upper()', 'print(word)'),
      mutants: [`print("${w.toUpperCase()}")`, `print("${w[0].toUpperCase()}${w.slice(1)}")`, 'print(None)'],
      explain: (out) => `upper() makes a new string; it does not change word, and the new one was thrown away. It prints ${out}. Use word = word.upper().`,
      moral: 'Strings never change; you have to keep the new one.',
    };
  },
});

// ---------------------------------------------------------------- judge the AI (pick the correct one)

add({
  key: 'judge-max', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for largest(numbers), which returns the biggest number in a non-empty list. Which one is correct?',
      candidates: [
        lines('def largest(numbers):', '    best = 0', '    for n in numbers:', '        if n > best:', '            best = n', '    return best'),
        lines('def largest(numbers):', '    best = numbers[0]', '    for i in range(len(numbers) - 1):', '        if numbers[i] > best:', '            best = numbers[i]', '    return best'),
        lines('def largest(numbers):', '    best = numbers[0]', '    for n in numbers:', '        if n > best:', '            best = n', '    return best'),
      ],
      correct: 2,
      tests: ['print(largest([3, 9, 4]))', 'print(largest([-5, -2, -8]))', 'print(largest([1, 2, 7]))'],
      ref: 'def largest(numbers):\n    return max(numbers)',
      whyWrong: ['Starts at 0, so a list of negative numbers wrongly gives 0.', 'range(len(numbers) - 1) never looks at the last number.', null],
      moral: 'Try the cases the code did not expect: negatives, and the last item.',
      _r: r,
    };
  },
});

add({
  key: 'judge-vowels', concept: 'judge', type: 'pick', level: 1,
  make(r) {
    return {
      title: 'Three AI suggestions for count_vowels(text), counting a, e, i, o, u in any case. Which one is correct?',
      candidates: [
        lines('def count_vowels(text):', '    count = 0', '    for ch in text:', '        if ch in "aeiou":', '            count += 1', '    return count'),
        lines('def count_vowels(text):', '    count = 0', '    for ch in text.lower():', '        if ch in "aeiou":', '            count += 1', '    return count'),
        lines('def count_vowels(text):', '    count = 0', '    for ch in text.lower():', '        if ch in "aeiouy":', '            count += 1', '    return count'),
      ],
      correct: 1,
      tests: ['print(count_vowels("Apple"))', 'print(count_vowels("SKY"))', 'print(count_vowels("Education"))'],
      ref: 'def count_vowels(text):\n    return sum(1 for ch in text.lower() if ch in "aeiou")',
      whyWrong: ['Misses capital vowels, like the A in "Apple".', null, 'Counts y as a vowel, which the task did not ask for.'],
      moral: 'Check the task’s exact words against what the code does.',
      _r: r,
    };
  },
});

add({
  key: 'judge-palindrome', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for is_palindrome(word), which ignores case. Which one is correct?',
      candidates: [
        lines('def is_palindrome(word):', '    return word == word[::-1]'),
        lines('def is_palindrome(word):', '    w = word.lower()', '    return w == w[::-1]'),
        lines('def is_palindrome(word):', '    w = word.lower()', '    for i in range(len(w) // 2):', '        if w[i] == w[-1 - i]:', '            return True', '    return False'),
      ],
      correct: 1,
      tests: ['print(is_palindrome("Level"))', 'print(is_palindrome("rotor"))', 'print(is_palindrome("radio"))', 'print(is_palindrome("abca"))'],
      ref: 'def is_palindrome(word):\n    w = word.lower()\n    return w == "".join(reversed(w))',
      whyWrong: ['Does not ignore case, so "Level" fails.', null, 'Returns True as soon as one pair matches, so "abca" passes.'],
      moral: 'One matching pair proves nothing; every pair has to match.',
      _r: r,
    };
  },
});

add({
  key: 'judge-average', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for average(values), which returns 0 for an empty list. Which one is correct?',
      candidates: [
        lines('def average(values):', '    return sum(values) / len(values)'),
        lines('def average(values):', '    if not values:', '        return 0', '    return sum(values) / len(values)'),
        lines('def average(values):', '    if not values:', '        return 0', '    return sum(values) // len(values)'),
      ],
      correct: 1,
      tests: ['print(average([]))', 'print(average([1, 2]))', 'print(average([4, 4, 5]))'],
      ref: 'def average(values):\n    return sum(values) / len(values) if values else 0',
      whyWrong: ['Crashes with ZeroDivisionError on an empty list.', null, '// drops the fraction, so the average of 1 and 2 comes out as 1.'],
      moral: 'Check the empty case and the odd case, not just the happy one.',
      _r: r,
    };
  },
});

add({
  key: 'judge-fizzbuzz', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for label(n): "Fizz" for multiples of 3, "Buzz" for 5, "FizzBuzz" for both, otherwise the number as text. Which one is correct?',
      candidates: [
        lines('def label(n):', '    if n % 3 == 0:', '        return "Fizz"', '    if n % 5 == 0:', '        return "Buzz"', '    if n % 15 == 0:', '        return "FizzBuzz"', '    return str(n)'),
        lines('def label(n):', '    if n % 15 == 0:', '        return "FizzBuzz"', '    if n % 3 == 0:', '        return "Fizz"', '    if n % 5 == 0:', '        return "Buzz"', '    return str(n)'),
        lines('def label(n):', '    if n % 15 == 0:', '        return "FizzBuzz"', '    if n % 3 == 0:', '        return "Fizz"', '    if n % 5 == 0:', '        return "Buzz"', '    return n'),
      ],
      correct: 1,
      tests: ['print(repr(label(9)))', 'print(repr(label(10)))', 'print(repr(label(30)))', 'print(repr(label(7)))'],
      ref: 'def label(n):\n    return "FizzBuzz" if n % 15 == 0 else "Fizz" if n % 3 == 0 else "Buzz" if n % 5 == 0 else str(n)',
      whyWrong: ['Checks 3 first, so 30 returns "Fizz" and the FizzBuzz case is never reached.', null, 'Returns the number itself, not text, for ordinary numbers.'],
      moral: 'The most specific case has to come first.',
      _r: r,
    };
  },
});

add({
  key: 'judge-second-largest', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for second_largest(numbers), the second-biggest distinct value (lists have at least two distinct values). Which one is correct?',
      candidates: [
        lines('def second_largest(numbers):', '    ordered = sorted(numbers)', '    return ordered[-2]'),
        lines('def second_largest(numbers):', '    ordered = sorted(set(numbers))', '    return ordered[-2]'),
        lines('def second_largest(numbers):', '    ordered = sorted(set(numbers))', '    return ordered[1]'),
      ],
      correct: 1,
      tests: ['print(second_largest([4, 9, 9, 2]))', 'print(second_largest([1, 5, 3]))', 'print(second_largest([7, 7, 3, 1, 2]))'],
      ref: 'def second_largest(numbers):\n    return sorted(set(numbers), reverse=True)[1]',
      whyWrong: ['With a repeated top value, like 9, 9, it returns 9 again.', null, 'ordered[1] is the second smallest, not the second largest.'],
      moral: 'Duplicates are where "second" gets slippery.',
      _r: r,
    };
  },
});

// ---------------------------------------------------------------- Sunday capstones
// Several concepts interacting, with the bug in the seams between them.

add({
  key: 'cap-count-passing', concept: 'capstone', concepts: ['loops', 'conditionals', 'functions'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const pass = r.pick([60, 65, 70]);
    const scores = [pass, r.int(pass + 5, 99), r.int(30, pass - 5), pass, r.int(pass + 1, 99)];
    return {
      title: `count_passing should count scores of ${pass} or more. Tap the line with the bug.`,
      lines: ['def passed(score):', `    return score > ${pass}`, '', 'def count_passing(scores):', '    count = 0', '    for s in scores:', '        if passed(s):', '            count += 1', '    return count', '', `print(count_passing([${scores.join(', ')}]))`],
      bugLine: 1, fix: `    return score >= ${pass}`, symptomLine: 10,
      explain: ({ buggy, fixed }) => `The loop and the if are fine; the boundary hides in the helper. Scores of exactly ${pass} fail passed(), so it prints ${buggy} instead of ${fixed}.`,
      moral: 'Bugs hide where one piece hands work to another.',
    };
  },
});

add({
  key: 'cap-first-negative', concept: 'capstone', concepts: ['loops', 'conditionals', 'functions', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const nums = [r.int(1, 9), r.int(1, 9), -r.int(1, 9), r.int(1, 9)];
    return {
      title: 'first_negative should return the position of the first negative number, or -1 if there is none. Tap the line with the bug.',
      lines: ['def first_negative(numbers):', '    position = -1', '    for i in range(len(numbers)):', '        if numbers[i] < 0:', '            position = i', '    return position', '', `print(first_negative([${nums.join(', ')}, -${r.int(1, 9)}]))`],
      bugLine: 4, fix: '            return i', symptomLine: 7,
      explain: ({ buggy, fixed }) => `The loop keeps going after finding a negative and overwrites position with each later one, so it prints ${buggy}, the last negative. Returning at the first one gives ${fixed}.`,
      moral: '"First" means stop looking once you find it.',
    };
  },
});

add({
  key: 'cap-word-lengths', concept: 'capstone', concepts: ['loops', 'functions', 'lists'], type: 'trace', level: 3, capstone: true,
  make(r) {
    const words = r.shuffle(['tree', 'ox', 'garden', 'sky', 'planet', 'a', 'river']).slice(0, 4);
    return {
      title: 'What does this print?',
      code: lines('def long_words(words, size):', '    result = []', '    for w in words:', '        if len(w) > size:', '            result.append(w)', '        return result', '', `print(long_words([${words.map((w) => `"${w}"`).join(', ')}], 3))`),
      mutants: [`print([${words.filter((w) => w.length > 3).map((w) => `'${w}'`).join(', ')}])`, 'print([])', `print([${words.filter((w) => w.length >= 3).map((w) => `'${w}'`).join(', ')}])`],
      explain: (out) => `return result is indented inside the loop, so the function returns after the first word: ${out}.`,
      moral: 'One indent decides whether a line runs once or every time.',
    };
  },
});

add({
  key: 'cap-running-total', concept: 'capstone', concepts: ['loops', 'conditionals', 'lists'], type: 'trace', level: 3, capstone: true,
  make(r) {
    const nums = [r.int(1, 5), -r.int(1, 5), r.int(6, 9), -r.int(1, 5), r.int(1, 5)];
    return {
      title: 'What does this print?',
      code: lines(`changes = [${nums.join(', ')}]`, 'balance = 0', 'lowest = 0', 'for c in changes:', '    balance += c', '    if balance < lowest:', '        lowest = balance', 'print(balance, lowest)'),
      mutants: [`print(${nums.reduce((a, b) => a + b, 0)}, ${Math.min(...nums)})`, `print(${nums.reduce((a, b) => a + b, 0)}, 0)`, `print(${nums.filter((n) => n > 0).reduce((a, b) => a + b, 0)}, ${Math.min(...nums)})`],
      explain: (out) => 'lowest tracks the lowest running balance, not the lowest single change. Walking through the list gives ' + out + '.',
      moral: 'Know whether a variable tracks one item or everything so far.',
    };
  },
});

add({
  key: 'cap-judge-median', concept: 'capstone', concepts: ['functions', 'lists', 'conditionals'], type: 'pick', level: 3, capstone: true,
  make(r) {
    return {
      title: 'Three AI suggestions for median(values): the middle value, or the average of the two middle values for an even count. Which one is correct?',
      candidates: [
        lines('def median(values):', '    v = sorted(values)', '    return v[len(v) // 2]'),
        lines('def median(values):', '    mid = len(values) // 2', '    if len(values) % 2 == 1:', '        return values[mid]', '    return (values[mid - 1] + values[mid]) / 2'),
        lines('def median(values):', '    v = sorted(values)', '    mid = len(v) // 2', '    if len(v) % 2 == 1:', '        return v[mid]', '    return (v[mid - 1] + v[mid]) / 2'),
      ],
      correct: 2,
      tests: ['print(median([3, 1, 2]))', 'print(median([4, 1, 3, 2]))', 'print(median([9, 2, 5, 7]))'],
      ref: 'import statistics\ndef median(values):\n    return statistics.median(values)',
      whyWrong: ['Ignores the even case, so [4, 1, 3, 2] gives 3 instead of 2.5.', 'Never sorts, so the middle of [3, 1, 2] is 1.', null],
      moral: 'A plausible answer for one example is not a proof.',
      _r: r,
    };
  },
});


// ---------------------------------------------------------------- second set (bank extension, 2026-11)
// Added to extend the daily track past its first four weeks. Same rules as above: every printed
// value comes from running the code.

add({
  edition: 2,
  key: 'var-chain-update', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 6)];
    return {
      title: 'What does this print?',
      code: lines(`x = ${a}`, 'y = x', `x = x + ${b}`, 'print(x, y)'),
      mutants: [`print(${a + b}, ${a + b})`, `print(${a}, ${a + b})`, `print(${a}, ${a})`],
      explain: (out) => `y = x copies the value ${a} into y. Changing x afterwards leaves y alone, so it prints ${out}.`,
      moral: 'Assignment copies the value at that moment, not a link to the other name.',
    };
  },
});

add({
  edition: 2,
  key: 'var-tuple-step', concept: 'variables', type: 'trace', level: 3,
  make(r) {
    const [a, b] = [r.int(1, 3), r.int(2, 5)];
    return {
      title: 'What does this print?',
      code: lines(`a = ${a}`, `b = ${b}`, 'a, b = b, a + b', 'a, b = b, a + b', 'print(a, b)'),
      mutants: [lines(`a = ${a}`, `b = ${b}`, 'a = b', 'b = a + b', 'a = b', 'b = a + b', 'print(a, b)'), `print(${b}, ${a + b})`, `print(${a + 2 * b}, ${a + b})`],
      explain: (out) => 'Both values on the right are worked out before either name changes. After two steps the pair is ' + out + '.',
      moral: 'In a, b = ..., the right side is finished before anything is assigned.',
    };
  },
});

add({
  edition: 2,
  key: 'cond-two-ifs', concept: 'conditionals', type: 'trace', level: 2,
  make(r) {
    const score = r.int(81, 99);
    return {
      title: 'What does this print?',
      code: lines(`score = ${score}`, 'result = "fail"', 'if score > 50:', '    result = "pass"', 'if score > 80:', '    result = "great"', 'print(result)'),
      mutants: ['print("pass")', 'print("fail")', 'print("pass great")'],
      explain: (out) => `These are two separate ifs, not if-elif, so both run for ${score}: the second one overwrites the first. It prints ${out}.`,
      moral: 'Separate ifs all get their turn; only elif stops at the first match.',
    };
  },
});

add({
  edition: 2,
  key: 'cond-truthy-list', concept: 'conditionals', type: 'trace', level: 3,
  make(r) {
    const items = r.pick(['[0]', '[""]', '[False]', '[0, 0]']);
    return {
      title: 'What does this print?',
      code: lines(`items = ${items}`, 'if items:', '    print("has items")', 'else:', '    print("empty")'),
      mutants: ['print("empty")', 'print("has items")\nprint("empty")', 'print(False)'],
      explain: (out) => `A list counts as true whenever it has anything in it, even ${items}, whose contents look "empty". It prints ${out}.`,
      moral: 'Ask what is being tested: the list, or the things inside it.',
    };
  },
});

add({
  edition: 2,
  key: 'loop-range-down', concept: 'loops', type: 'trace', level: 2,
  make(r) {
    const n = r.int(7, 12);
    const step = r.pick([2, 3]);
    return {
      title: 'What does this print?',
      code: lines('total = 0', `for i in range(${n}, 0, -${step}):`, '    total += i', 'print(total)'),
      mutants: [`print(sum(range(0, ${n}, ${step})))`, `print(sum(range(1, ${n + 1})))`, `print(sum(range(${n} - ${step}, 0, -${step})))`, `print(sum(range(${n}, 0, -1)))`],
      explain: (out) => `range(${n}, 0, -${step}) counts down from ${n} by ${step} and stops before 0. Adding those up gives ${out}.`,
      moral: 'A range that counts down still stops before its end value.',
    };
  },
});

add({
  edition: 2,
  key: 'loop-index-not-value', concept: 'loops', type: 'bug', level: 2,
  make(r) {
    const prices = [r.int(3, 9), r.int(10, 19), r.int(20, 29)];
    return {
      title: 'This should add up the prices. Tap the line with the bug.',
      lines: [`prices = [${prices.join(', ')}]`, 'total = 0', 'for i in range(len(prices)):', '    total += i', 'print(total)'],
      bugLine: 3, fix: '    total += prices[i]', symptomLine: 4,
      explain: ({ buggy, fixed }) => `i is the position (0, 1, 2), not the price, so it adds up positions and prints ${buggy}. Adding prices[i] gives ${fixed}.`,
      moral: 'Know whether your loop variable is the position or the item.',
    };
  },
});

add({
  edition: 2,
  key: 'fn-no-return', concept: 'functions', type: 'bug', level: 1,
  make(r) {
    const [w, h] = [r.int(2, 9), r.int(2, 9)];
    return {
      title: `area should give ${w * h} for a ${w} by ${h} rectangle. Tap the line with the bug.`,
      lines: ['def area(width, height):', '    width * height', '', `print(area(${w}, ${h}))`],
      bugLine: 1, fix: '    return width * height', symptomLine: 3,
      explain: ({ buggy, fixed }) => `The function works out width * height and then throws it away, so it gives back ${buggy}. With return it prints ${fixed}.`,
      moral: 'Computing a value is not the same as returning it.',
    };
  },
});

add({
  edition: 2,
  key: 'fn-rebind-param', concept: 'functions', type: 'trace', level: 3,
  make(r) {
    const n = r.int(2, 5);
    return {
      title: 'What does this print?',
      code: lines('def reset(numbers):', '    numbers = []', '', `data = [${Array.from({ length: n }, (_, i) => i + 1).join(', ')}]`, 'reset(data)', 'print(len(data))'),
      mutants: ['print(0)', `print(${n - 1})`, 'print(None)'],
      explain: (out) => `numbers = [] points the function's own name at a new empty list; data is untouched, so it prints ${out}. (numbers.clear() would have emptied data.)`,
      moral: 'Changing what a parameter names is not the same as changing what it named.',
    };
  },
});

add({
  edition: 2,
  key: 'list-sort-none', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const nums = r.shuffle([r.int(1, 9), r.int(10, 19), r.int(20, 29)]);
    return {
      title: 'What does this print?',
      code: lines(`nums = [${nums.join(', ')}]`, 'result = nums.sort()', 'print(result)'),
      mutants: [`print([${[...nums].sort((a, b) => a - b).join(', ')}])`, `print([${nums.join(', ')}])`, `print([${[...nums].sort((a, b) => b - a).join(', ')}])`],
      explain: (out) => `sort() sorts the list in place and returns None, so result is ${out}. sorted(nums) would return a new sorted list.`,
      moral: 'Some methods change the list and hand back nothing.',
    };
  },
});

add({
  edition: 2,
  key: 'str-split-count', concept: 'lists', type: 'trace', level: 1,
  make(r) {
    const word = r.pick(['the', 'red', 'big']);
    const other = r.shuffle(['cat', 'dog', 'hat', 'box', 'sun']).slice(0, 3);
    const words = r.shuffle([word, word, ...other]);
    return {
      title: 'What does this print?',
      code: lines(`sentence = "${words.join(' ')}"`, 'words = sentence.split()', `print(words.count("${word}"), len(words))`),
      mutants: [`print(2, ${words.join(' ').length})`, 'print(1, 5)', 'print(2, 4)'],
      explain: (out) => `split() makes a list of the ${words.length} words; "${word}" appears in it twice. It prints ${out}.`,
      moral: 'Splitting turns a sentence into a list you can count.',
    };
  },
});

add({
  edition: 2,
  key: 'list-slice-copy', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const n = r.int(2, 4);
    return {
      title: 'What does this print?',
      code: lines(`a = [${Array.from({ length: n }, (_, i) => i + 1).join(', ')}]`, 'b = a[:]', `b.append(${n + 1})`, 'print(len(a), len(b))'),
      mutants: [`print(${n + 1}, ${n + 1})`, `print(${n}, ${n})`, `print(${n + 1}, ${n})`],
      explain: (out) => `a[:] makes a new copy of the list, so appending to b leaves a alone: ${out}. (Compare b = a, which shares one list.)`,
      moral: 'A slice is a copy; plain assignment is a second name.',
    };
  },
});

add({
  edition: 2,
  key: 'judge-count-words', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for count_words(text), the number of words separated by spaces (extra spaces don\'t make extra words). Which one is correct?',
      candidates: [
        lines('def count_words(text):', '    return len(text.split(" "))'),
        lines('def count_words(text):', '    return len(text.split())'),
        lines('def count_words(text):', '    return text.count(" ") + 1'),
      ],
      correct: 1,
      tests: ['print(count_words("one two three"))', 'print(count_words("one  two"))', 'print(count_words(""))'],
      ref: 'def count_words(text):\n    return sum(1 for w in text.split())',
      whyWrong: ['split(" ") makes an empty "word" between two spaces in a row.', null, 'Counts spaces, so double spaces and an empty string both come out wrong.'],
      moral: 'Try the messy input: double spaces, and nothing at all.',
      _r: r,
    };
  },
});

add({
  edition: 2,
  key: 'judge-reverse', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for reversed_copy(items), which returns a new list in reverse order and leaves items unchanged. Which one is correct?',
      candidates: [
        lines('def reversed_copy(items):', '    return items.reverse()'),
        lines('def reversed_copy(items):', '    items.reverse()', '    return items'),
        lines('def reversed_copy(items):', '    return items[::-1]'),
      ],
      correct: 2,
      tests: ['data = [1, 2, 3]', 'print(reversed_copy(data))', 'print(data)'],
      ref: 'def reversed_copy(items):\n    return list(reversed(items))',
      whyWrong: ['reverse() changes the list and returns None.', 'Returns the right order, but has reversed the caller\'s list too.', null],
      moral: 'Check what the function does to its input, not only what it returns.',
      _r: r,
    };
  },
});

add({
  edition: 2,
  key: 'cap-grade-letters', concept: 'capstone', concepts: ['functions', 'conditionals', 'loops'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const scores = [r.int(90, 99), r.int(60, 69), r.int(90, 99), r.int(75, 85), r.int(40, 55)];
    return {
      title: 'count_as should count the scores that earn an A (90 or more). Tap the line with the bug.',
      lines: ['def letter(score):', '    if score >= 60:', '        return "pass"', '    elif score >= 90:', '        return "A"', '    return "fail"', '', 'def count_as(scores):', '    count = 0', '    for s in scores:', '        if letter(s) == "A":', '            count += 1', '    return count', '', `print(count_as([${scores.join(', ')}]))`],
      bugLine: 1, fix: '    if score >= 90:', symptomLine: 14,
      fixNote: 'Test the higher bar first: if score >= 90 return "A", then elif score >= 60 return "pass".',
      fixedLines: ['def letter(score):', '    if score >= 90:', '        return "A"', '    elif score >= 60:', '        return "pass"', '    return "fail"', '', 'def count_as(scores):', '    count = 0', '    for s in scores:', '        if letter(s) == "A":', '            count += 1', '    return count', '', `print(count_as([${scores.join(', ')}]))`],
      explain: ({ buggy, fixed }) => `Every score of 90 or more is also 60 or more, so the first test catches it and "A" is never returned: it prints ${buggy} instead of ${fixed}. The loop and the count are fine.`,
      moral: 'When conditions overlap, the order of the checks is the logic.',
    };
  },
});

add({
  edition: 2,
  key: 'cap-average-positive', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const nums = [r.int(2, 9) * 2, -r.int(1, 9), r.int(2, 9) * 2, -r.int(1, 9)];
    return {
      title: 'average_positive should average only the positive numbers. Tap the line with the bug.',
      lines: ['def average_positive(numbers):', '    total = 0', '    count = 0', '    for n in numbers:', '        if n > 0:', '            total += n', '            count += 1', '    return total / len(numbers)', '', `print(average_positive([${nums.join(', ')}]))`],
      bugLine: 7, fix: '    return total / count', symptomLine: 9,
      explain: ({ buggy, fixed }) => `The loop counts the positive numbers but the last line ignores that count and divides by every number, negatives included: ${buggy} instead of ${fixed}.`,
      moral: 'If you count something, use the count.',
    };
  },
});


add({
  edition: 2,
  key: 'judge-is-prime', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for is_prime(n), true when n is a whole number above 1 with no divisors but 1 and itself. Which one is correct?',
      candidates: [
        lines('def is_prime(n):', '    for d in range(2, n):', '        if n % d == 0:', '            return False', '    return True'),
        lines('def is_prime(n):', '    if n < 2:', '        return False', '    for d in range(2, n):', '        if n % d == 0:', '            return False', '    return True'),
        lines('def is_prime(n):', '    if n < 2:', '        return False', '    for d in range(2, n):', '        if n % d == 0:', '            return False', '        return True'),
      ],
      correct: 1,
      tests: ['print(is_prime(1))', 'print(is_prime(7))', 'print(is_prime(9))', 'print(is_prime(2))'],
      ref: 'def is_prime(n):\n    return n > 1 and all(n % d for d in range(2, n))',
      whyWrong: ['Says 1 is prime: the loop never runs, so it falls through to True.', null, 'Returns True after checking only 2, so 9 counts as prime.'],
      moral: 'Check the smallest cases, and check that the loop really finishes.',
      _r: r,
    };
  },
});

add({
  edition: 2,
  key: 'judge-unique', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for unique(items), the items with repeats removed, keeping their first-seen order. Which one is correct?',
      candidates: [
        lines('def unique(items):', '    return list(set(items))'),
        lines('def unique(items):', '    result = []', '    for x in items:', '        if x not in result:', '            result.append(x)', '    return result'),
        lines('def unique(items):', '    result = []', '    for i in range(1, len(items)):', '        if items[i] != items[i - 1]:', '            result.append(items[i])', '    return result'),
      ],
      correct: 1,
      tests: ['print(unique([3, 1, 3, 2, 1]))', 'print(unique(["b", "a", "b"]))', 'print(unique([]))'],
      ref: 'def unique(items):\n    return list(dict.fromkeys(items))',
      whyWrong: ['A set forgets the order, so the result can come out shuffled.', null, 'Only removes repeats that sit next to each other, and drops the first item.'],
      moral: 'Read the whole requirement: "keeping their order" is part of it.',
      _r: r,
    };
  },
});

add({
  edition: 2,
  key: 'judge-find-index', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for find(items, target), the position of the first match, or -1 if there is none. Which one is correct?',
      candidates: [
        lines('def find(items, target):', '    for i in range(len(items)):', '        if items[i] == target:', '            return i', '    return -1'),
        lines('def find(items, target):', '    position = -1', '    for i in range(len(items)):', '        if items[i] == target:', '            position = i', '    return position'),
        lines('def find(items, target):', '    for i in range(len(items)):', '        if items[i] == target:', '            return i', '        return -1'),
      ],
      correct: 0,
      tests: ['print(find([5, 8, 5], 5))', 'print(find([5, 8, 2], 2))', 'print(find([], 4))'],
      ref: 'def find(items, target):\n    return items.index(target) if target in items else -1',
      whyWrong: [null, 'Keeps going after a match, so it returns the last match, not the first.', 'Gives up after the first item, so a match later on is missed.'],
      moral: '"First" and "any" both need care about when the loop stops.',
      _r: r,
    };
  },
});

add({
  edition: 2,
  key: 'judge-digit-sum', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for digit_sum(n), the sum of the digits of a whole number 0 or more. Which one is correct?',
      candidates: [
        lines('def digit_sum(n):', '    total = 0', '    while n > 0:', '        total += n % 10', '        n = n // 10', '    return total'),
        lines('def digit_sum(n):', '    total = 0', '    while n > 0:', '        total += n % 10', '        n = n / 10', '    return total'),
        lines('def digit_sum(n):', '    total = 0', '    for ch in str(n):', '        total += ch', '    return total'),
      ],
      correct: 0,
      tests: ['print(digit_sum(472))', 'print(digit_sum(0))', 'print(digit_sum(9))'],
      ref: 'def digit_sum(n):\n    return sum(int(c) for c in str(n))',
      whyWrong: [null, '/ keeps the fraction, so n never becomes a clean 0 and the total picks up decimal leftovers.', 'Adds characters to a number, which raises a TypeError; each digit needs int(ch).'],
      moral: 'Know which division you are using, and what type each value is.',
      _r: r,
    };
  },
});

// ---------------------------------------------------------------- fourth set (edition 4, 2026-11-30)
// Four more daily weeks after the follow-up weeks, to keep the bank 13 weeks ahead. Same rules:
// every printed value comes from running the code.

add({
  edition: 4,
  key: 'var-chained-assign', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const n = r.int(2, 9);
    return {
      title: 'What does this print?',
      code: lines(`a = b = ${n}`, 'a = a + 1', 'print(a, b)'),
      mutants: [`print(${n + 1}, ${n + 1})`, `print(${n}, ${n})`, `print(1, ${n})`],
      explain: (out) => `a = b = ${n} gives both names the value ${n}. Adding 1 to a makes a new value for a alone, so it prints ${out}.`,
      moral: 'Two names for one number part ways as soon as one is given a new value.',
    };
  },
});

add({
  edition: 4,
  key: 'var-text-number', concept: 'variables', type: 'trace', level: 2,
  make(r) {
    const [d, k] = [r.int(3, 9), r.pick([2, 3])];
    return {
      title: 'What does this print?',
      code: lines(`x = "${d}"`, `y = x * ${k}`, `z = int(x) * ${k}`, 'print(y, z)'),
      mutants: [`print(${d * k}, ${d * k})`, `print("${String(d).repeat(k)}", "${String(d).repeat(k)}")`, `print("${d}${k}", ${d * k})`],
      explain: (out) => `x is text, so x * ${k} repeats it; int(x) is the number ${d}, so int(x) * ${k} multiplies. It prints ${out}.`,
      moral: 'The same * repeats text and multiplies numbers: know which one you have.',
    };
  },
});

add({
  edition: 4,
  key: 'cond-boundary-ranges', concept: 'conditionals', type: 'trace', level: 1,
  make(r) {
    const t = r.pick([10, 25]);
    return {
      title: 'What does this print?',
      code: lines(`t = ${t}`, 'if t < 10:', '    print("cold")', 'elif t < 25:', '    print("mild")', 'else:', '    print("hot")'),
      mutants: ['print("cold")', 'print("mild")', 'print("hot")', 'print("mild")\nprint("hot")'],
      explain: (out) => `${t} is not less than ${t}, so the test that ends at ${t} fails and the next branch is the one that runs. It prints ${out}.`,
      moral: 'At the exact boundary, read whether the test says < or <=.',
    };
  },
});

add({
  edition: 4,
  key: 'cond-or-text', concept: 'conditionals', type: 'bug', level: 2,
  make(r) {
    const day = r.pick(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
    return {
      title: 'This should say whether the day is a weekend. Tap the line with the bug.',
      lines: [`day = "${day}"`, 'if day == "Saturday" or "Sunday":', '    print("weekend")', 'else:', '    print("weekday")'],
      bugLine: 1, fix: 'if day == "Saturday" or day == "Sunday":', symptomLine: 2,
      explain: ({ buggy, fixed }) => `The test reads as (day == "Saturday") or ("Sunday"), and the text "Sunday" on its own counts as true. So even ${day} prints ${buggy}; comparing day with each name prints ${fixed}.`,
      moral: 'Each side of an or is its own test: compare the variable both times.',
    };
  },
});

add({
  edition: 4,
  key: 'loop-countdown-zero', concept: 'loops', type: 'bug', level: 1,
  make(r) {
    const n = r.int(3, 5);
    return {
      title: `This should count down from ${n} to 1, then print "go". Tap the line with the bug.`,
      lines: [`n = ${n}`, 'while n >= 0:', '    print(n)', '    n = n - 1', 'print("go")'],
      bugLine: 1, fix: 'while n > 0:', symptomLine: 2,
      explain: ({ buggy, fixed }) => `With >= 0 the loop runs once more, for 0, and prints a 0 before "go". It should stop after 1.`,
      moral: 'Check the last pass of a loop as carefully as the first.',
    };
  },
});

add({
  edition: 4,
  key: 'loop-build-reversed', concept: 'loops', type: 'trace', level: 2,
  make(r) {
    const word = r.pick(['stop', 'time', 'wolf', 'draw', 'part']);
    return {
      title: 'What does this print?',
      code: lines('s = ""', `for c in "${word}":`, '    s = c + s', 'print(s)'),
      mutants: [`print("${word}")`, `print("${word[0]}")`, `print("${word.at(-1)}")`],
      explain: (out) => `Each letter is put in front of what s already holds, so the first letter ends up last. It prints ${out}.`,
      moral: 'Where you add matters: in front builds it backward.',
    };
  },
});

add({
  edition: 4,
  key: 'loop-break-inner', concept: 'loops', type: 'trace', level: 3,
  make(r) {
    const [a, b] = [r.int(2, 4), r.int(4, 6)];
    const k = r.int(1, b - 2);
    return {
      title: 'What does this print?',
      code: lines('count = 0', `for i in range(${a}):`, `    for j in range(${b}):`, `        if j == ${k}:`, '            break', '        count += 1', 'print(count)'),
      mutants: [`print(${a * b})`, `print(${k})`, `print(${a * (k + 1)})`],
      explain: (out) => `break leaves only the inner loop. Each of the ${a} outer passes counts ${k} before the break, so it prints ${out}.`,
      moral: 'break escapes one loop: the one it is in.',
    };
  },
});

add({
  edition: 4,
  key: 'fn-recursive-sum', concept: 'functions', type: 'trace', level: 2,
  make(r) {
    const n = r.int(3, 6);
    return {
      title: 'What does this print?',
      code: lines('def total(n):', '    if n == 0:', '        return 0', '    return n + total(n - 1)', '', `print(total(${n}))`),
      mutants: [`print(${n})`, `print(${(n * (n - 1)) / 2})`, `print(${((n + 1) * (n + 2)) / 2})`],
      explain: (out) => `total(${n}) is ${n} + total(${n - 1}), and so on down to total(0), which is 0: ${n} + ${n - 1} + ... + 1 = ${out}.`,
      moral: 'A function that calls itself needs a case that stops, and that case decides the last term.',
    };
  },
});

add({
  edition: 4,
  key: 'fn-default-list', concept: 'functions', type: 'trace', level: 3,
  make(r) {
    const [x, y] = r.shuffle(ITEMS).slice(0, 2);
    return {
      title: 'What does this print?',
      code: lines('def add_item(item, bag=[]):', '    bag.append(item)', '    return bag', '', `add_item("${x}")`, `print(add_item("${y}"))`),
      mutants: [`print(["${y}"])`, `print(["${x}"])`, 'print([])'],
      explain: (out) => `The default list is made once, when the function is defined, and every call without a bag shares it. The first call left "${x}" in it, so it prints ${out}.`,
      moral: 'A list as a default value is shared by every call: use None and make a new list inside.',
    };
  },
});

add({
  edition: 4,
  key: 'list-append-list', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const k = r.int(2, 3);
    const m = r.int(2, 3);
    const a = Array.from({ length: k }, (_, i) => i + 1);
    const b = Array.from({ length: m }, (_, i) => k + i + 1);
    return {
      title: 'What does this print?',
      code: lines(`a = [${a.join(', ')}]`, `a.append([${b.join(', ')}])`, 'print(len(a))'),
      mutants: [`print(${k + m})`, `print(${k})`, 'print(1)'],
      explain: (out) => `append adds its argument as one item, even when that argument is a list. So a gains a single item, a list, and its length is ${out}. extend would add the ${m} numbers one by one.`,
      moral: 'append adds one item; extend adds each item of another list.',
    };
  },
});

add({
  edition: 4,
  key: 'list-in-exact', concept: 'lists', type: 'trace', level: 1,
  make(r) {
    const [p, q] = r.shuffle(PEOPLE).slice(0, 2);
    return {
      title: 'What does this print?',
      code: lines(`names = ["${p}", "${q}"]`, `print("${p.toLowerCase()}" in names, "${p}" in names)`),
      mutants: ['print(True, True)', 'print(False, False)', 'print(True, False)'],
      explain: (out) => `in looks for an item exactly equal to "${p.toLowerCase()}", capitals included, and "${p}" is a different text. It prints ${out}.`,
      moral: 'in on a list matches whole items exactly, capitals and all.',
    };
  },
});

add({
  edition: 4,
  key: 'judge-count-above', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for count_above(nums, limit), how many numbers are greater than limit. Which one is correct?',
      candidates: [
        lines('def count_above(nums, limit):', '    return len([n for n in nums if n >= limit])'),
        lines('def count_above(nums, limit):', '    count = 0', '    for n in nums:', '        if n > limit:', '            count += n', '    return count'),
        lines('def count_above(nums, limit):', '    return sum(1 for n in nums if n > limit)'),
      ],
      correct: 2,
      tests: ['print(count_above([1, 5, 5, 9], 5))', 'print(count_above([], 3))', 'print(count_above([7, 8], 1))'],
      ref: 'def count_above(nums, limit):\n    return len([n for n in nums if n > limit])',
      whyWrong: ['>= also counts numbers equal to the limit.', 'Adds up the numbers instead of counting them.', null],
      moral: '"Greater than" and "at least" differ exactly at the limit: test it there.',
      _r: r,
    };
  },
});

add({
  edition: 4,
  key: 'judge-clamp', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for clamp(x, lo, hi), x moved into the range lo to hi. Which one is correct?',
      candidates: [
        lines('def clamp(x, lo, hi):', '    return min(lo, max(x, hi))'),
        lines('def clamp(x, lo, hi):', '    if x < lo:', '        return lo', '    if x > hi:', '        return hi'),
        lines('def clamp(x, lo, hi):', '    return max(lo, min(x, hi))'),
      ],
      correct: 2,
      tests: ['print(clamp(5, 0, 10))', 'print(clamp(-3, 0, 10))', 'print(clamp(12, 0, 10))'],
      ref: 'def clamp(x, lo, hi):\n    if x < lo:\n        return lo\n    if x > hi:\n        return hi\n    return x',
      whyWrong: ['min and max are swapped, so it returns lo for any x inside the range.', 'Forgets the last case: an x already in range returns None.', null],
      moral: 'Check the ordinary case too, not only the edges.',
      _r: r,
    };
  },
});

add({
  edition: 4,
  key: 'judge-flatten', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for flatten(rows), one list holding every item of every row, in order. Which one is correct?',
      candidates: [
        lines('def flatten(rows):', '    result = []', '    for row in rows:', '        for x in row:', '            result.append(x)', '    return result'),
        lines('def flatten(rows):', '    result = []', '    for row in rows:', '        result.append(row)', '    return result'),
        lines('def flatten(rows):', '    return rows[0] + rows[-1]'),
      ],
      correct: 0,
      tests: ['print(flatten([[1, 2], [3], [4, 5]]))', 'print(flatten([[], [6]]))'],
      ref: 'def flatten(rows):\n    return [x for row in rows for x in row]',
      whyWrong: [null, 'append adds each row as one item, so the rows stay nested.', 'Joins only the first and last rows; any row in the middle is lost.'],
      moral: 'Test with more than two of anything.',
      _r: r,
    };
  },
});

add({
  edition: 4,
  key: 'judge-leap-year', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for is_leap(year): every 4th year, except every 100th, except every 400th. Which one is correct?',
      candidates: [
        lines('def is_leap(year):', '    return year % 4 == 0 and year % 100 != 0'),
        lines('def is_leap(year):', '    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)'),
        lines('def is_leap(year):', '    return year % 4 == 0'),
      ],
      correct: 1,
      tests: ['print(is_leap(2024), is_leap(2023))', 'print(is_leap(1900))', 'print(is_leap(2000))'],
      ref: 'import calendar\ndef is_leap(year):\n    return calendar.isleap(year)',
      whyWrong: ['Misses the last exception: 2000 was a leap year.', null, 'Misses both exceptions: 1900 was not a leap year.'],
      moral: 'Every "except" in a rule needs its own test.',
      _r: r,
    };
  },
});

add({
  edition: 4,
  key: 'cap-longest-word', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const words = r.pick([['pear', 'banana', 'fig'], ['yak', 'giraffe', 'owl'], ['tea', 'coffee', 'water'], ['sun', 'planet', 'star']]);
    return {
      title: 'longest should return the longest word. Tap the line with the bug.',
      lines: ['def longest(words):', '    best = ""', '    for w in words:', '        if w > best:', '            best = w', '    return best', '', `print(longest([${r.shuffle(words).map((w) => `"${w}"`).join(', ')}]))`],
      bugLine: 3, fix: '        if len(w) > len(best):', symptomLine: 7,
      explain: ({ buggy, fixed }) => `w > best compares words in dictionary order, not by length, so it finds the word that comes last alphabetically: ${buggy} instead of ${fixed}.`,
      moral: 'Say what you are comparing: the words, or their lengths.',
    };
  },
});

add({
  edition: 4,
  key: 'cap-order-total', concept: 'capstone', concepts: ['functions', 'variables', 'loops'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const items = [[r.int(2, 9), r.int(2, 4)], [r.int(10, 19), r.int(1, 3)], [r.int(3, 8), r.int(2, 5)]];
    return {
      title: 'order_total should add up price × quantity for every item. Tap the line with the bug.',
      lines: ['def line_total(price, qty):', '    return price * qty', '', 'def order_total(items):', '    total = 0', '    for price, qty in items:', '        total = line_total(price, qty)', '    return total', '', `print(order_total([${items.map(([p, q]) => `(${p}, ${q})`).join(', ')}]))`],
      bugLine: 6, fix: '        total += line_total(price, qty)', symptomLine: 9,
      explain: ({ buggy, fixed }) => `= replaces the total each time, so only the last item survives: ${buggy}. += adds each line to the total: ${fixed}.`,
      moral: 'A running total adds; plain = starts over.',
    };
  },
});

add({
  edition: 4,
  key: 'cap-longest-streak', concept: 'capstone', concepts: ['loops', 'conditionals', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const run = r.int(3, 4);
    const days = [r.int(1, 9), 0, ...Array.from({ length: run }, () => r.int(1, 9)), 0, r.int(1, 9)];
    return {
      title: 'longest_streak should return the longest run of rainy days (more than 0 mm). Tap the line with the bug.',
      lines: ['def longest_streak(days):', '    best = 0', '    run = 0', '    for d in days:', '        if d > 0:', '            run += 1', '        else:', '            run = 0', '        best = run', '    return best', '', `print(longest_streak([${days.join(', ')}]))`],
      bugLine: 8, fix: '        best = max(best, run)', symptomLine: 11,
      explain: ({ buggy, fixed }) => `best is overwritten by the current run on every day, so it ends up as the run at the end of the list, ${buggy}. Keeping the larger of the two gives ${fixed}.`,
      moral: 'A best-so-far must only ever get better.',
    };
  },
});

add({
  edition: 4,
  key: 'cap-best-scores', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const [a, b] = r.shuffle(PEOPLE).slice(0, 2);
    const [s1, s2, s3] = [r.int(2, 5), r.int(3, 8), r.int(6, 9)];
    return {
      title: 'best_scores should keep each player\'s highest score. Tap the line with the bug.',
      lines: ['def best_scores(games):', '    best = {}', '    for name, score in games:', '        if name not in best:', '            best[name] = score', '    return best', '', `print(best_scores([("${a}", ${s1}), ("${b}", ${s2}), ("${a}", ${s3})]))`],
      bugLine: 3, fix: '        if name not in best or score > best[name]:', symptomLine: 7,
      explain: ({ buggy, fixed }) => `It only stores a player's first score, never a better later one, so it prints ${buggy} instead of ${fixed}.`,
      moral: 'Keeping the best means comparing, not just checking what is already there.',
    };
  },
});

// ---------------------------------------------------------------- fifth set (edition 5, 2026-12-01)
// Four more daily weeks after edition 4's, to keep the bank 13 weeks ahead. Same rules: every
// printed value comes from running the code.

add({
  edition: 5,
  key: 'var-float-sum', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const [a, b, c] = r.pick([['0.1', '0.2', '0.3'], ['0.1', '0.7', '0.8'], ['0.2', '0.4', '0.6']]);
    return {
      title: 'What does this print?',
      code: lines(`x = ${a} + ${b}`, `print(x == ${c})`),
      mutants: ['print(True)', `print(${c})`, `print(${a} + ${b})`],
      explain: (out) => `Most decimal fractions can't be stored exactly in binary, so ${a} + ${b} comes out a tiny bit off ${c}, and == compares exactly. It prints ${out}.`,
      moral: 'Never test decimal results with ==: allow a small tolerance.',
    };
  },
});

add({
  edition: 5,
  key: 'var-round-half', concept: 'variables', type: 'trace', level: 2,
  make(r) {
    const [a, b] = r.pick([[0.5, 1.5], [2.5, 3.5], [4.5, 5.5], [6.5, 7.5]]);
    return {
      title: 'What does this print?',
      code: lines(`a = round(${a})`, `b = round(${b})`, 'print(a, b)'),
      mutants: [`print(${a + 0.5}, ${b + 0.5})`, `print(${a - 0.5}, ${b - 0.5})`, `print(${a}, ${b})`],
      explain: (out) => `Python rounds a number exactly halfway between two whole numbers to the even one, so ${a} and ${b} don't both go up. It prints ${out}.`,
      moral: 'round() sends halves to the even number, not always up.',
    };
  },
});

add({
  edition: 5,
  key: 'cond-ternary', concept: 'conditionals', type: 'trace', level: 1,
  make(r) {
    const n = r.int(3, 9);
    return {
      title: 'What does this print?',
      code: lines(`n = ${n}`, 'label = "even" if n % 2 == 0 else "odd"', 'print(n, label)'),
      mutants: [`print(${n}, "${n % 2 ? 'even' : 'odd'}")`, `print(${n % 2}, "${n % 2 ? 'odd' : 'even'}")`, `print("${n % 2 ? 'odd' : 'even'}")`],
      explain: (out) => `The value before if is used when the test is true, the value after else when it is false. ${n} % 2 is ${n % 2}, so it prints ${out}.`,
      moral: 'In a one-line if, the result comes first and the test sits in the middle.',
    };
  },
});

add({
  edition: 5,
  key: 'cond-not-and', concept: 'conditionals', type: 'trace', level: 2,
  make(r) {
    const [a, b] = r.pick([['True', 'False'], ['False', 'True']]);
    return {
      title: 'What does this print?',
      code: lines(`a = ${a}`, `b = ${b}`, 'print(not (a and b), not a and not b)'),
      mutants: ['print(True, True)', 'print(False, False)', 'print(False, True)'],
      explain: (out) => `a and b is False, so not (a and b) is True. But not a and not b needs both to be False, and one is True. It prints ${out}.`,
      moral: '"not both" is not the same as "neither".',
    };
  },
});

add({
  edition: 5,
  key: 'loop-enumerate-last', concept: 'loops', type: 'trace', level: 1,
  make(r) {
    const word = r.pick(['river', 'cloud', 'maple', 'stone', 'tiger', 'lemon', 'plant']);
    return {
      title: 'What does this print?',
      code: lines('last = 0', `for i, c in enumerate("${word}"):`, '    last = i', 'print(last)'),
      mutants: [`print(${word.length})`, 'print(0)', `print("${word.at(-1)}")`],
      explain: (out) => `enumerate counts from 0, so the last of the ${word.length} letters has position ${word.length - 1}. It prints ${out}.`,
      moral: 'Positions start at 0, so the last one is one less than the length.',
    };
  },
});

add({
  edition: 5,
  key: 'loop-continue', concept: 'loops', type: 'trace', level: 2,
  make(r) {
    const k = r.int(5, 8);
    const all = (k * (k + 1)) / 2;
    const threes = Array.from({ length: k }, (_, i) => i + 1).filter((n) => n % 3 === 0).reduce((s, n) => s + n, 0);
    return {
      title: 'What does this print?',
      code: lines('total = 0', `for n in range(1, ${k + 1}):`, '    if n % 3 == 0:', '        continue', '    total += n', 'print(total)'),
      mutants: [`print(${all})`, 'print(3)', `print(${threes})`],
      explain: (out) => `continue skips the rest of one pass, not the whole loop: every number from 1 to ${k} is added except the multiples of 3. It prints ${out}.`,
      moral: 'continue skips one pass; break ends the loop.',
    };
  },
});

add({
  edition: 5,
  key: 'loop-change-counter', concept: 'loops', type: 'trace', level: 3,
  make(r) {
    const n = r.int(4, 7);
    return {
      title: 'What does this print?',
      code: lines('count = 0', `for i in range(${n}):`, '    i += 2', '    count += 1', 'print(count)'),
      mutants: [`print(${Math.ceil(n / 3)})`, `print(${n + 2})`, `print(${n - 2})`],
      explain: (out) => `range hands the loop the next number on every pass, whatever the body did to i, so the loop still runs ${n} times. It prints ${out}.`,
      moral: 'Changing a for loop\'s variable doesn\'t change how many times it runs.',
    };
  },
});

add({
  edition: 5,
  key: 'fn-default-fixed', concept: 'functions', type: 'trace', level: 2,
  make(r) {
    const [rate, later, x] = [r.int(2, 4), r.int(10, 12), r.int(3, 6)];
    return {
      title: 'What does this print?',
      code: lines(`rate = ${rate}`, 'def scale(x, r=rate):', '    return x * r', '', `rate = ${later}`, `print(scale(${x}))`),
      mutants: [`print(${x * later})`, `print(${x})`, `print(${x + rate})`],
      explain: (out) => `A default value is worked out once, when def runs, while rate is still ${rate}. Changing rate later doesn't change it, so it prints ${out}.`,
      moral: 'Defaults are set when the function is defined, not when it is called.',
    };
  },
});

add({
  edition: 5,
  key: 'fn-mutate-arg', concept: 'functions', type: 'trace', level: 3,
  make(r) {
    const n = r.int(2, 4);
    const xs = Array.from({ length: n }, () => r.int(1, 9));
    return {
      title: 'What does this print?',
      code: lines('def add_bonus(scores):', '    scores.append(10)', '    return len(scores)', '', `s = [${xs.join(', ')}]`, 'k = add_bonus(s)', 'print(len(s), k)'),
      mutants: [`print(${n}, ${n + 1})`, `print(${n}, ${n})`, `print(${n + 1}, ${n})`],
      explain: (out) => `scores and s are two names for the same list, so the append inside the function changes s too. It prints ${out}.`,
      moral: 'A function can change a list you pass it.',
    };
  },
});

add({
  edition: 5,
  key: 'list-pop-ends', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const xs = r.shuffle(PEOPLE).slice(0, 4);
    return {
      title: 'What does this print?',
      code: lines(`names = [${xs.map((x) => `"${x}"`).join(', ')}]`, 'a = names.pop()', 'b = names.pop(0)', 'print(a, b, len(names))'),
      mutants: [`print("${xs[0]}", "${xs[3]}", 2)`, `print("${xs[3]}", "${xs[2]}", 2)`, `print("${xs[3]}", "${xs[0]}", 4)`],
      explain: (out) => `pop() with nothing takes the last item and pop(0) the first; each removes it, so two items are left. It prints ${out}.`,
      moral: 'pop takes from the end unless you say where.',
    };
  },
});

add({
  edition: 5,
  key: 'list-repeat-rows', concept: 'lists', type: 'trace', level: 3,
  make(r) {
    const v = r.int(1, 9);
    return {
      title: 'What does this print?',
      code: lines('grid = [[0] * 2] * 2', `grid[0][0] = ${v}`, 'print(grid)'),
      mutants: [`print([[${v}, 0], [0, 0]])`, 'print([[0, 0], [0, 0]])', `print([[${v}, ${v}], [${v}, ${v}]])`],
      explain: (out) => `* 2 on the outer list copies the reference to one row, not the row itself, so both rows are the same list. Changing one changes "both": it prints ${out}.`,
      moral: 'Repeating a list of lists repeats one inner list: build each row on its own.',
    };
  },
});

add({
  edition: 5,
  key: 'judge-title-case', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for title(s), which capitalizes the first letter of every word. Which one is correct?',
      candidates: [
        lines('def title(s):', '    return s.capitalize()'),
        lines('def title(s):', '    return s.upper()'),
        lines('def title(s):', '    return " ".join(w[0].upper() + w[1:] for w in s.split())'),
      ],
      correct: 2,
      tests: ['print(title("big red dog"))', 'print(title("hello"))'],
      ref: 'def title(s):\n    return s.title()',
      whyWrong: ['capitalize() changes only the very first letter of the whole text.', 'upper() capitalizes every letter, not just the first of each word.', null],
      moral: 'One-word tests can\'t tell "first letter" from "first letter of each word".',
      _r: r,
    };
  },
});

add({
  edition: 5,
  key: 'judge-safe-divide', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for divide(a, b), a divided by b, or None when b is 0. Which one is correct?',
      candidates: [
        lines('def divide(a, b):', '    if b == 0:', '        return 0', '    return a / b'),
        lines('def divide(a, b):', '    return a / b if b != 0 else None'),
        lines('def divide(a, b):', '    return a // b if b != 0 else None'),
      ],
      correct: 1,
      tests: ['print(divide(7, 2))', 'print(divide(5, 0))'],
      ref: 'def divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None',
      whyWrong: ['Returns 0 for division by zero, which looks like a real answer.', null, '// throws away the fraction: 7 // 2 is 3, not 3.5.'],
      moral: 'Test a division that doesn\'t come out even, and the zero case.',
      _r: r,
    };
  },
});

add({
  edition: 5,
  key: 'judge-min-index', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for min_index(nums), the position of the smallest number. Which one is correct?',
      candidates: [
        lines('def min_index(nums):', '    return min(nums)'),
        lines('def min_index(nums):', '    best = 0', '    for i in range(1, len(nums)):', '        if nums[i] > nums[best]:', '            best = i', '    return best'),
        lines('def min_index(nums):', '    return nums.index(min(nums))'),
      ],
      correct: 2,
      tests: ['print(min_index([4, 1, 3]))', 'print(min_index([2, 5]))'],
      ref: 'def min_index(nums):\n    best = 0\n    for i in range(len(nums)):\n        if nums[i] < nums[best]:\n            best = i\n    return best',
      whyWrong: ['Returns the smallest number itself, not its position.', 'The comparison is backward, so it finds the largest number.', null],
      moral: 'A position and a value are different answers: check which one you got.',
      _r: r,
    };
  },
});

add({
  edition: 5,
  key: 'judge-is-sorted', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for is_sorted(xs), whether a list is in increasing order (equal neighbors allowed). Which one is correct?',
      candidates: [
        lines('def is_sorted(xs):', '    return xs[0] <= xs[-1]'),
        lines('def is_sorted(xs):', '    return all(xs[i] <= xs[i + 1] for i in range(len(xs) - 1))'),
        lines('def is_sorted(xs):', '    return xs == sorted(xs, reverse=True)'),
      ],
      correct: 1,
      tests: ['print(is_sorted([1, 2, 2, 5]))', 'print(is_sorted([1, 5, 3, 9]))', 'print(is_sorted([4]))'],
      ref: 'def is_sorted(xs):\n    return xs == sorted(xs)',
      whyWrong: ['Compares only the ends; the middle can be in any order.', null, 'Checks for decreasing order, the wrong way round.'],
      moral: 'Put the out-of-order part in the middle, where only a real check finds it.',
      _r: r,
    };
  },
});

add({
  edition: 5,
  key: 'cap-count-vowels', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const text = r.pick(['Apple pie', 'Ice cream', 'Open door', 'Under eaves', 'Every hour']);
    return {
      title: 'count_vowels should count the vowels (a, e, i, o, u), capitals included. Tap the line with the bug.',
      lines: ['def count_vowels(text):', '    n = 0', '    for c in text:', '        if c in "aeiou":', '            n += 1', '    return n', '', `print(count_vowels("${text}"))`],
      bugLine: 3, fix: '        if c.lower() in "aeiou":', symptomLine: 7,
      explain: ({ buggy, fixed }) => `"aeiou" holds only small letters, so the capital ${text[0]} isn't counted: ${buggy} instead of ${fixed}.`,
      moral: 'Text comparisons care about capitals: decide what to do with them.',
    };
  },
});

add({
  edition: 5,
  key: 'cap-warmest', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const temps = [-r.int(5, 9), -r.int(1, 4), -r.int(10, 15)];
    return {
      title: 'warmest should return the highest temperature in a list. Tap the line with the bug.',
      lines: ['def warmest(temps):', '    best = 0', '    for t in temps:', '        if t > best:', '            best = t', '    return best', '', `print(warmest([${r.shuffle(temps).join(', ')}]))`],
      bugLine: 1, fix: '    best = temps[0]', symptomLine: 7,
      explain: ({ buggy, fixed }) => `Starting at 0 works only if some temperature is above 0. On a day below freezing none is, so it prints ${buggy} instead of ${fixed}.`,
      moral: 'Start a best-so-far from real data, not a guess.',
    };
  },
});

add({
  edition: 5,
  key: 'cap-word-counts', concept: 'capstone', concepts: ['functions', 'loops', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const [a, b] = r.shuffle(PEOPLE).slice(0, 2);
    return {
      title: 'tally should count how many times each name appears. Tap the line with the bug.',
      lines: ['def tally(names):', '    counts = {}', '    for n in names:', '        counts[n] = 1', '    return counts', '', `print(tally(["${a}", "${b}", "${a}", "${a}"]))`],
      bugLine: 3, fix: '        counts[n] = counts.get(n, 0) + 1', symptomLine: 6,
      explain: ({ buggy, fixed }) => `Setting the count to 1 forgets every earlier time the name was seen, so it prints ${buggy} instead of ${fixed}.`,
      moral: 'A count adds to what was there before.',
    };
  },
});

add({
  edition: 5,
  key: 'cap-checkout', concept: 'capstone', concepts: ['functions', 'loops', 'conditionals', 'variables'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const prices = [r.int(30, 40), r.int(25, 30), r.int(15, 25)];
    return {
      title: 'checkout should take 10 off, once, when the order totals more than 50. Tap the line with the bug.',
      lines: ['def checkout(prices):', '    total = 0', '    for p in prices:', '        total += p', '        if total > 50:', '            total -= 10', '    return total', '', `print(checkout([${prices.join(', ')}]))`],
      bugLine: 4, fix: '    if total > 50:', symptomLine: 8,
      explain: ({ buggy, fixed }) => `The check sits inside the loop, so the discount is taken again on every pass after the total passes 50: ${buggy} instead of ${fixed}. Checking once, after the loop, gives the right total.`,
      moral: 'Code inside a loop runs every pass: put once-only steps after it.',
    };
  },
});

// ---------------------------------------------------------------- sixth set (edition 6, 2026-12-08)
// "Beyond lists": the CS1 topics the first five editions missed, found by mapping a typical CS1
// course onto the bank (Course Fables dry run). Typed input, string methods, dictionaries, errors
// and files. A puzzle may give `stdin` (what the user types) and `files` ({name: contents}); the
// runner feeds and writes them, and the code's comments show them to the player, so these answers
// are run for real like every other.

// The comment lines that show a file's contents above the code.
const fileComment = (name, text) => [`# ${name} contains:`, ...text.replace(/\n$/, '').split('\n').map((l) => `#   ${l}`)];
const typed = (...ls) => `# The user types: ${ls.join(', then ')}`;

// ---- typed input and conversion (variables)

add({
  edition: 6,
  key: 'var-input-text', concept: 'variables', type: 'trace', level: 1,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 9)];
    return {
      title: 'What does this print?',
      code: lines(typed(a, b), 'a = input()', 'b = input()', 'print(a + b)'),
      stdin: `${a}\n${b}\n`,
      mutants: [`print(${a + b})`, `print("${a}", "${b}")`, `print(${a} + "${b}")`],
      explain: (out) => `input() always hands back text, even when the user types digits. "${a}" + "${b}" joins the text, so it prints ${out}. int(input()) would give numbers to add.`,
      moral: 'input() gives you text: convert it before you do arithmetic.',
    };
  },
});

add({
  edition: 6,
  key: 'var-int-convert', concept: 'variables', type: 'bug', level: 1,
  make(r) {
    const age = r.int(15, 40);
    return {
      title: 'This should print the user\'s age next year. Tap the line with the bug.',
      lines: [typed(age), 'age = input()', 'next_year = age + 1', 'print(next_year)'],
      stdin: `${age}\n`,
      bugLine: 2, fix: 'next_year = int(age) + 1', symptomLine: 2,
      explain: ({ buggy, fixed }) => `age holds the text "${age}", and Python won't add a number to text: ${buggy}. Converting with int() first gives ${fixed}.`,
      moral: 'Text that looks like a number is still text until you convert it.',
    };
  },
});

add({
  edition: 6,
  key: 'var-int-float-text', concept: 'variables', type: 'trace', level: 2,
  make(r) {
    const [w, f] = [r.int(2, 8), r.pick([3, 6, 7, 9])];
    return {
      title: 'What does this print?',
      code: lines(`text = "${w}.${f}"`, 'n = int(float(text))', 'print(n)'),
      mutants: [`print(${w + 1})`, `print(${w}.${f})`, `print(int("${w}.${f}"))`],
      explain: (out) => `int("${w}.${f}") on its own would fail, so the text goes through float() first. Then int() drops the fraction without rounding, so it prints ${out}.`,
      moral: 'int() cuts off the fraction; it does not round.',
    };
  },
});

add({
  edition: 6,
  key: 'var-input-sum-loop', concept: 'variables', type: 'trace', level: 3,
  make(r) {
    const xs = [r.int(2, 9), r.int(2, 9), r.int(2, 9)];
    return {
      title: 'What does this print?',
      code: lines(typed(...xs), 'total = 0', 'for i in range(3):', '    total += int(input())', 'print(total, i)'),
      stdin: xs.map((x) => `${x}\n`).join(''),
      mutants: [`print(${xs.join('')}, 3)`, `print(${xs[0] + xs[1] + xs[2]}, 3)`, `print(${xs[2]}, 2)`],
      explain: (out) => `Each pass reads the next line the user typed and converts it, so total is ${xs.join(' + ')}. The loop variable ends on its last value, 2, not 3. It prints ${out}.`,
      moral: 'Each input() reads the next line, and a loop variable keeps its last value.',
    };
  },
});

// ---- string methods (lists and strings)

add({
  edition: 6,
  key: 'str-method-new', concept: 'lists', type: 'trace', level: 1,
  make(r) {
    const w = r.pick(['river', 'maple', 'cloud', 'tiger', 'lemon']);
    return {
      title: 'What does this print?',
      code: lines(`word = "${w}"`, 'word.upper()', 'print(word)'),
      mutants: [`print("${w.toUpperCase()}")`, `print("${w[0].toUpperCase()}${w.slice(1)}")`, 'print(None)'],
      explain: (out) => `upper() makes a new, capitalized string and hands it back, but nothing keeps it. word itself never changes, so it prints ${out}. word = word.upper() would keep it.`,
      moral: 'String methods hand back a new string: keep it, or it is lost.',
    };
  },
});

add({
  edition: 6,
  key: 'str-find-vs-in', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const [w, miss] = r.pick([['banana', 'x'], ['cherry', 'z'], ['pepper', 'q'], ['window', 'k']]);
    const hit = w[0];
    return {
      title: 'What does this print?',
      code: lines(`s = "${w}"`, `print(s.find("${miss}"), s.find("${hit}"), "${miss}" in s)`),
      mutants: [`print(None, 0, False)`, `print(0, 1, False)`, `print(False, True, False)`],
      explain: (out) => `find() gives the position of the first match, counting from 0, and -1 when there is none; in gives True or False. It prints ${out}.`,
      moral: 'find() answers "where"; in answers "whether". -1 means not found.',
    };
  },
});

add({
  edition: 6,
  key: 'str-replace-once', concept: 'lists', type: 'trace', level: 2,
  make(r) {
    const parts = r.shuffle(['a', 'b', 'c', 'd']).slice(0, 3);
    const s = parts.join('-');
    return {
      title: 'What does this print?',
      code: lines(`s = "${s}"`, 't = s.replace("-", "", 1)', 'print(s, t)'),
      mutants: [`print("${parts.join('')}", "${parts.join('')}")`, `print("${s}", "${parts.join('')}")`, `print("${parts[0]}${parts[1]}-${parts[2]}", "${parts[0]}${parts[1]}-${parts[2]}")`],
      explain: (out) => `The 1 at the end means replace only the first "-". And replace makes a new string, so s is unchanged. It prints ${out}.`,
      moral: 'replace() changes every match unless you give a count, and never the original.',
    };
  },
});

add({
  edition: 6,
  key: 'str-join-numbers', concept: 'lists', type: 'bug', level: 2,
  make(r) {
    const xs = [r.int(1, 9), r.int(10, 30), r.int(31, 60)];
    return {
      title: 'This should print the numbers separated by commas. Tap the line with the bug.',
      lines: [`nums = [${xs.join(', ')}]`, 'text = ", ".join(nums)', 'print(text)'],
      bugLine: 1, fix: 'text = ", ".join(str(n) for n in nums)', symptomLine: 1,
      explain: ({ buggy, fixed }) => `join() only joins text, and these are numbers: ${buggy}. Turning each into text first gives ${fixed}.`,
      moral: 'join() needs strings: convert numbers first.',
    };
  },
});

add({
  edition: 6,
  key: 'str-split-strip', concept: 'lists', type: 'trace', level: 3,
  make(r) {
    const [a, b, c] = r.shuffle(PEOPLE).slice(0, 3);
    return {
      title: 'What does this print?',
      code: lines(`line = "${a}, ${b},${c}"`, 'names = line.split(",")', 'print(names)'),
      mutants: [`print(["${a}", "${b}", "${c}"])`, `print(["${a}, ${b},${c}"])`, `print(["${a}", " ${b},${c}"])`],
      explain: (out) => `split(",") cuts at every comma and keeps everything else, spaces included. It prints ${out}. Strip each piece to clean them.`,
      moral: 'split() keeps the spaces next to the separator: strip each piece.',
    };
  },
});

// ---- dictionaries

add({
  edition: 6,
  key: 'dict-get-default', concept: 'dicts', type: 'trace', level: 1,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 9)];
    return {
      title: 'What does this print?',
      code: lines(`stock = {"pens": ${a}, "books": ${b}}`, 'print(stock.get("cups", 0), stock["pens"])'),
      mutants: [`print(None, ${a})`, `print(0, "pens")`, 'print(stock["cups"])'.replace('stock', `{"pens": ${a}}`)],
      explain: (out) => `"cups" isn't a key, so get() hands back the default you gave it, 0, instead of failing. stock["pens"] looks up the value. It prints ${out}.`,
      moral: 'get(key, default) answers safely when a key might be missing; [key] fails.',
    };
  },
});

add({
  edition: 6,
  key: 'dict-overwrite', concept: 'dicts', type: 'trace', level: 1,
  make(r) {
    const [name] = r.shuffle(PEOPLE);
    const [a, b] = [r.int(2, 5), r.int(6, 9)];
    return {
      title: 'What does this print?',
      code: lines('ages = {}', `ages["${name}"] = ${a}`, `ages["${name}"] = ${b}`, `print(len(ages), ages["${name}"])`),
      mutants: [`print(2, ${b})`, `print(2, ${a})`, `print(1, ${a})`],
      explain: (out) => `A dictionary has one value per key. The second assignment replaces the first instead of adding a new entry, so it prints ${out}.`,
      moral: 'Each key holds one value: assigning again replaces it.',
    };
  },
});

add({
  edition: 6,
  key: 'dict-loop-keys', concept: 'dicts', type: 'trace', level: 2,
  make(r) {
    const items = r.shuffle(['tea', 'jam', 'bun', 'egg', 'oat']).slice(0, 3);
    const prices = items.map(() => r.int(2, 9));
    const d = `{${items.map((k, i) => `"${k}": ${prices[i]}`).join(', ')}}`;
    return {
      title: 'What does this print?',
      code: lines(`prices = ${d}`, 'for x in prices:', '    print(x)'),
      mutants: [prices.map((p) => `print(${p})`).join('\n'), items.map((k, i) => `print("${k}", ${prices[i]})`).join('\n'), items.map((k, i) => `print(("${k}", ${prices[i]}))`).join('\n')],
      explain: (out) => `Looping over a dictionary gives its keys, in the order they were added. For values use prices.values(), for both prices.items(). It prints:\n${out}`,
      moral: 'A loop over a dictionary walks its keys.',
    };
  },
});

add({
  edition: 6,
  key: 'dict-in-keys', concept: 'dicts', type: 'trace', level: 2,
  make(r) {
    const [a, b] = r.shuffle(PEOPLE).slice(0, 2);
    const age = r.int(18, 40);
    return {
      title: 'What does this print?',
      code: lines(`ages = {"${a}": ${age}, "${b}": ${age + 3}}`, `print(${age} in ages, "${a}" in ages)`),
      mutants: ['print(True, True)', 'print(True, False)', 'print(False, False)'],
      explain: (out) => `in checks a dictionary's keys, not its values. ${age} is a value, "${a}" is a key. It prints ${out}. To search values, use ${age} in ages.values().`,
      moral: 'in looks at the keys of a dictionary, not the values.',
    };
  },
});

add({
  edition: 6,
  key: 'dict-values-sum', concept: 'dicts', type: 'bug', level: 2,
  make(r) {
    const items = r.shuffle(['tea', 'jam', 'bun', 'egg']).slice(0, 3);
    const prices = items.map(() => r.int(2, 9));
    return {
      title: 'This should print the total price of the basket. Tap the line with the bug.',
      lines: [`basket = {${items.map((k, i) => `"${k}": ${prices[i]}`).join(', ')}}`, 'total = 0', 'for item in basket:', '    total += item', 'print(total)'],
      bugLine: 3, fix: '    total += basket[item]', symptomLine: 3,
      explain: ({ buggy, fixed }) => `The loop hands over keys, the names, and a name can't be added to a number: ${buggy}. Looking up each price gives ${fixed}.`,
      moral: 'Loop over keys, then look up the value you need.',
    };
  },
});

add({
  edition: 6,
  key: 'dict-change-while-looping', concept: 'dicts', type: 'trace', level: 3,
  make(r) {
    const n = r.int(2, 9);
    return {
      title: 'What does this print?',
      code: lines(`stock = {"pens": 0, "cups": ${n}, "jars": 0}`, 'for k in stock:', '    if stock[k] == 0:', '        del stock[k]', 'print(stock)'),
      mutants: [`print({"cups": ${n}})`, `print({"cups": ${n}, "jars": 0})`, `print({"pens": 0, "cups": ${n}, "jars": 0})`],
      explain: (out) => `Python refuses to keep walking a dictionary whose size changed under it, so the loop stops with an error: ${out}. Loop over list(stock) instead, a copy of the keys.`,
      moral: 'Don\'t add or remove keys while looping over a dictionary: loop over a copy.',
    };
  },
});

// ---- errors and files

add({
  edition: 6,
  key: 'err-try-branch', concept: 'files', type: 'trace', level: 1,
  make(r) {
    const text = r.pick(['12a', 'seven', '4.5', '3 4']);
    return {
      title: 'What does this print?',
      code: lines(`text = "${text}"`, 'try:', '    n = int(text)', '    print("number", n)', 'except ValueError:', '    print("not a number")', 'print("done")'),
      mutants: [`print("number", "${text}")\nprint("done")`, 'print("not a number")', `print(int("${text}"))`],
      explain: (out) => `int("${text}") fails, so Python jumps straight to except and skips the rest of try. The last line runs either way. It prints:\n${out}`,
      moral: 'When try fails, the rest of try is skipped and except runs.',
    };
  },
});

add({
  edition: 6,
  key: 'err-try-in-loop', concept: 'files', type: 'trace', level: 2,
  make(r) {
    const [a, b] = [r.int(2, 9), r.int(2, 9)];
    const bad = r.pick(['x', 'ten', '-']);
    return {
      title: 'What does this print?',
      code: lines('total = 0', `for t in ["${a}", "${bad}", "${b}"]:`, '    try:', '        total += int(t)', '    except ValueError:', '        print("skipped", t)', 'print(total)'),
      mutants: [`print("skipped", "${bad}")\nprint(${a})`, `print(${a + b})`, `print(int("${bad}"))`],
      explain: (out) => `The error on "${bad}" is caught inside the loop, so the loop carries on to "${b}". It prints:\n${out}`,
      moral: 'Catch the error inside the loop and the loop keeps going.',
    };
  },
});

add({
  edition: 6,
  key: 'err-finally', concept: 'files', type: 'trace', level: 2,
  make(r) {
    const n = r.pick([2, 3, 4, 5]);
    const a = n * r.int(3, 6);
    return {
      title: 'What does this print?',
      code: lines('def share(n):', '    try:', `        return ${a} // n`, '    finally:', '        print("checked")', '', `print(share(${n}))`),
      mutants: [`print(${a / n})`, `print(${a / n})\nprint("checked")`, 'print("checked")'],
      explain: (out) => `finally runs on the way out of the function, even after return, so "checked" prints before the caller prints the result. It prints:\n${out}`,
      moral: 'finally always runs, even when the function returns.',
    };
  },
});

add({
  edition: 6,
  key: 'err-sentinel-zero', concept: 'files', type: 'bug', level: 2,
  make(r) {
    const n = r.int(18, 70);
    return {
      title: 'parse_age should give None when the text isn\'t a number, so a bad entry can\'t pass for a real age. Tap the line with the bug.',
      lines: ['def parse_age(text):', '    try:', '        return int(text)', '    except ValueError:', '        return 0', '', `print(parse_age("abc"), parse_age("${n}"))`],
      bugLine: 4, fix: '        return None', symptomLine: 6,
      explain: ({ buggy, fixed }) => `Returning 0 for bad text looks like a real (if young) age: ${buggy}. None can't be mistaken for one: ${fixed}.`,
      moral: 'A failure should look like a failure, not like a real answer.',
    };
  },
});

add({
  edition: 6,
  key: 'file-readlines-newline', concept: 'files', type: 'trace', level: 2,
  make(r) {
    const names = r.shuffle(PEOPLE).slice(0, 3);
    const text = names.map((n) => `${n}\n`).join('');
    return {
      title: 'What does this print?',
      code: lines(...fileComment('names.txt', text), 'with open("names.txt") as f:', '    lines = f.readlines()', 'print(lines)'),
      files: { 'names.txt': text },
      mutants: [`print([${names.map((n) => `"${n}"`).join(', ')}])`, `print("${names.join('\\n')}")`, `print(["${names.join('\\n')}"])`],
      explain: (out) => `Each line read from a file keeps the newline at its end, shown as \\n. It prints ${out}. Strip each line to remove it.`,
      moral: 'Lines read from a file end with \\n: strip them before you compare.',
    };
  },
});

add({
  edition: 6,
  key: 'file-split-count', concept: 'files', type: 'trace', level: 3,
  make(r) {
    const k = r.int(3, 5);
    const nums = Array.from({ length: k }, () => r.int(10, 99));
    const text = nums.map((n) => `${n}\n`).join('');
    return {
      title: 'What does this print?',
      code: lines(...fileComment('scores.txt', text), 'with open("scores.txt") as f:', '    parts = f.read().split("\\n")', 'print(len(parts))'),
      files: { 'scores.txt': text },
      mutants: [`print(${k})`, `print(${k - 1})`, 'print(1)'],
      explain: (out) => `The file ends with a newline, so splitting at "\\n" leaves an empty piece after the last one: ${k} numbers and "", so it prints ${out}. splitlines() or a loop over the file avoids it.`,
      moral: 'A file usually ends with \\n, and split leaves an empty piece after it.',
    };
  },
});

add({
  edition: 6,
  key: 'file-strip-compare', concept: 'files', type: 'bug', level: 2,
  make(r) {
    const names = r.shuffle(PEOPLE).slice(0, 3);
    const text = names.map((n) => `${n}\n`).join('');
    const pre = fileComment('guests.txt', text);
    return {
      title: `This should print "found" when ${names[1]} is on the guest list. Tap the line with the bug.`,
      lines: [...pre, 'with open("guests.txt") as f:', '    for line in f:', `        if line == "${names[1]}":`, '            print("found")'],
      files: { 'guests.txt': text },
      bugLine: pre.length + 2, fix: `        if line.strip() == "${names[1]}":`, symptomLine: pre.length + 3,
      explain: ({ buggy, fixed }) => `Each line is "${names[1]}\\n", with the newline, which never equals "${names[1]}". It prints ${buggy}; with strip() it prints ${fixed}.`,
      moral: 'Strip a line from a file before you compare it.',
    };
  },
});

add({
  edition: 6,
  key: 'file-sum-text', concept: 'files', type: 'bug', level: 1,
  make(r) {
    const nums = [r.int(2, 20), r.int(2, 20), r.int(2, 20)];
    const text = nums.map((n) => `${n}\n`).join('');
    const pre = fileComment('steps.txt', text);
    return {
      title: 'This should print the total of the numbers in the file. Tap the line with the bug.',
      lines: [...pre, 'total = 0', 'with open("steps.txt") as f:', '    for line in f:', '        total += line', 'print(total)'],
      files: { 'steps.txt': text },
      bugLine: pre.length + 3, fix: '        total += int(line)', symptomLine: pre.length + 3,
      explain: ({ buggy, fixed }) => `Everything read from a file is text, and text can't be added to a number: ${buggy}. int(line) converts each line (and ignores its newline), giving ${fixed}.`,
      moral: 'A file gives you text: convert numbers before you add them.',
    };
  },
});

// ---- judge the AI (edition 6)

add({
  edition: 6,
  key: 'judge-word-freq', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for word_counts(words), a dictionary of how many times each word appears. Which one is correct?',
      candidates: [
        lines('def word_counts(words):', '    counts = {}', '    for w in words:', '        counts[w] += 1', '    return counts'),
        lines('def word_counts(words):', '    counts = {}', '    for w in words:', '        counts[w] = counts.get(w, 0) + 1', '    return counts'),
        lines('def word_counts(words):', '    counts = {}', '    for w in words:', '        counts[w] = 1', '    return counts'),
      ],
      correct: 1,
      tests: ['print(word_counts(["a", "b", "a"]))', 'print(word_counts([]))'],
      ref: 'def word_counts(words):\n    from collections import Counter\n    return dict(Counter(words))',
      whyWrong: ['counts[w] += 1 fails the first time a word appears, because the key isn\'t there yet (KeyError).', null, 'Sets each count to 1, forgetting every earlier time the word was seen.'],
      moral: 'Test with a word that appears twice, and think about the first time a key is seen.',
      _r: r,
    };
  },
});

add({
  edition: 6,
  key: 'judge-to-int', concept: 'judge', type: 'pick', level: 2,
  make(r) {
    return {
      title: 'Three AI suggestions for to_int(text): the whole number in text, or None if it isn\'t one. Which one is correct?',
      candidates: [
        lines('def to_int(text):', '    if text.isdigit():', '        return int(text)', '    return None'),
        lines('def to_int(text):', '    try:', '        return int(float(text))', '    except ValueError:', '        return None'),
        lines('def to_int(text):', '    try:', '        return int(text)', '    except ValueError:', '        return None'),
      ],
      correct: 2,
      tests: ['print(to_int("42"))', 'print(to_int("-5"))', 'print(to_int("3.5"))', 'print(to_int("abc"))'],
      ref: 'def to_int(text):\n    text = text.strip()\n    sign = -1 if text.startswith("-") else 1\n    digits = text.lstrip("-")\n    return sign * int(digits) if digits.isdigit() else None',
      whyWrong: ['isdigit() is False for "-5", so negative numbers come back as None.', 'float() accepts "3.5", so it returns 3 for text that isn\'t a whole number.', null],
      moral: 'Try a negative number and a decimal: they are where "is it a number?" checks go wrong.',
      _r: r,
    };
  },
});

add({
  edition: 6,
  key: 'judge-merge-scores', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for merge(a, b): one dictionary with each player\'s points from both rounds added up. Which one is correct?',
      candidates: [
        lines('def merge(a, b):', '    return {**a, **b}'),
        lines('def merge(a, b):', '    return {k: a[k] + b[k] for k in a if k in b}'),
        lines('def merge(a, b):', '    total = dict(a)', '    for k, v in b.items():', '        total[k] = total.get(k, 0) + v', '    return total'),
      ],
      correct: 2,
      tests: ['print(merge({"Ana": 3, "Ben": 2}, {"Ben": 4, "Chen": 1}))'],
      ref: 'def merge(a, b):\n    out = {}\n    for d in (a, b):\n        for k in d:\n            out[k] = out.get(k, 0) + d[k]\n    return out',
      whyWrong: ['{**a, **b} keeps b\'s value for a shared key instead of adding: Ben gets 4, not 6.', 'Keeps only players in both rounds, so Ana and Chen disappear.', null],
      moral: 'Test keys in one dictionary only, as well as keys in both.',
      _r: r,
    };
  },
});

add({
  edition: 6,
  key: 'judge-invert', concept: 'judge', type: 'pick', level: 3,
  make(r) {
    return {
      title: 'Three AI suggestions for invert(phone): turn {name: extension} into {extension: name}. Which one is correct?',
      candidates: [
        lines('def invert(phone):', '    return {v: k for k, v in phone.items()}'),
        lines('def invert(phone):', '    return {k: v for k, v in phone.items()}'),
        lines('def invert(phone):', '    return dict(zip(phone, phone.values()))'),
      ],
      correct: 0,
      tests: ['print(invert({"Ana": 101, "Ben": 102}))'],
      ref: 'def invert(phone):\n    out = {}\n    for name in phone:\n        out[phone[name]] = name\n    return out',
      whyWrong: [null, 'Copies the dictionary unchanged: names are still the keys.', 'zip pairs each name with its extension, the same way round as before.'],
      moral: 'Check which side became the key.',
      _r: r,
    };
  },
});

// ---- Sunday capstones (edition 6)

add({
  edition: 6,
  key: 'cap-dict-top', concept: 'capstone', concepts: ['dicts', 'loops', 'conditionals', 'functions'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const people = r.shuffle(PEOPLE).slice(0, 3).sort();
    const scores = [r.int(80, 95), r.int(60, 79), r.int(40, 59)];
    const d = `{${people.map((p, i) => `"${p}": ${scores[i]}`).join(', ')}}`;
    return {
      title: 'top should return the name with the highest score. Tap the line with the bug.',
      lines: ['def top(scores):', '    best = None', '    for name in scores:', '        if best is None or name > best:', '            best = name', '    return best', '', `print(top(${d}))`],
      bugLine: 3, fix: '        if best is None or scores[name] > scores[best]:', symptomLine: 7,
      explain: ({ buggy, fixed }) => `name > best compares the names alphabetically, not their scores, so it returns the last name in the alphabet: ${buggy} instead of ${fixed}.`,
      moral: 'With a dictionary, be sure you are comparing values, not keys.',
    };
  },
});

add({
  edition: 6,
  key: 'cap-ask-number', concept: 'capstone', concepts: ['files', 'loops', 'functions', 'variables'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const bad = r.pick(['abc', 'ten', '4.5']);
    const n = r.int(3, 9);
    return {
      title: 'ask_number should keep asking until the user types a whole number. Tap the line with the bug.',
      lines: [typed(bad, n), 'def ask_number():', '    while True:', '        text = input()', '        try:', '            return int(text)', '        except ValueError:', '            return 0', '', 'print(ask_number() * 2)'],
      stdin: `${bad}\n${n}\n`,
      bugLine: 7, fix: '            print("try again")', symptomLine: 9,
      explain: ({ buggy }) => `return 0 leaves the function on the first bad entry, so the loop never asks again and it prints ${buggy}. Printing a message instead lets the loop go round, say "try again" and read ${n}, so it prints ${n * 2}.`,
      moral: 'To retry, stay in the loop: a return in except gives up.',
    };
  },
});

add({
  edition: 6,
  key: 'cap-file-average', concept: 'capstone', concepts: ['files', 'loops', 'functions', 'variables'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const nums = [r.int(10, 30), r.int(31, 60), r.int(61, 87)];
    nums[2] += (3 - ((nums[0] + nums[1] + nums[2]) % 3)) % 3; // a whole-number average
    const text = nums.map((n) => `${n}\n`).join('');
    const pre = fileComment('temps.txt', text);
    return {
      title: 'average should return the average of the numbers in the file. Tap the line with the bug.',
      lines: [...pre, 'def average(path):', '    total = 0', '    count = 0', '    with open(path) as f:', '        for line in f:', '            total += int(line)', '            count = 1', '    return total / count', '', 'print(average("temps.txt"))'],
      files: { 'temps.txt': text },
      bugLine: pre.length + 6, fix: '            count += 1', symptomLine: pre.length + 9,
      explain: ({ buggy, fixed }) => `count = 1 sets the count instead of adding to it, so the total is divided by 1: ${buggy} instead of ${fixed}.`,
      moral: 'A count adds one each time; setting it forgets the earlier ones.',
    };
  },
});

add({
  edition: 6,
  key: 'cap-parse-scores', concept: 'capstone', concepts: ['files', 'dicts', 'loops', 'lists'], type: 'bug', level: 3, capstone: true,
  make(r) {
    const people = r.shuffle(PEOPLE).slice(0, 3);
    const scores = people.map(() => r.int(50, 99));
    const text = people.map((p, i) => `${p},${scores[i]}\n`).join('');
    const pre = fileComment('scores.txt', text);
    return {
      title: 'This should read name,score lines into a dictionary and print the total of all scores. Tap the line with the bug.',
      lines: [...pre, 'scores = {}', 'with open("scores.txt") as f:', '    for line in f:', '        name, score = line.strip().split(",")', '        scores[name] = score', 'print(sum(scores.values()))'],
      files: { 'scores.txt': text },
      bugLine: pre.length + 4, fix: '        scores[name] = int(score)', symptomLine: pre.length + 5,
      explain: ({ buggy, fixed }) => `The scores are stored as the text read from the file, and sum() can't add text: ${buggy}. Converting with int() when storing gives ${fixed}.`,
      moral: 'Convert data when you read it in, so everything later gets numbers.',
    };
  },
});

module.exports = { TEMPLATES: T, NAMES, ITEMS, PEOPLE, show };
