# Fresh problems: how to write a generator

Some lessons offer a **fresh problem**: the page makes a new one with new numbers every time a learner asks, and mixes them into
practice. A generator is the function that makes them. You write the generators of the lessons your task names, one file for each
course: `src/gen/part_<code>.js` (for S7, `src/gen/part_s7.js`). Create those files and nothing else. Never edit `head.js`, `tail.js`,
another course's part, or anything outside `src/gen/`.

**Read first, whole:** `src/gen/head.js` (the helpers), `src/gen/part_s7.js` (four finished generators: the model to follow), and the
docstrings of the functions you use in `src/earth.py` (`src/earthlib.js` is its twin in JavaScript, with camelCase names; look up the
order and the units of the arguments there). If a lesson of yours is already written (`content/<CODE>/L<NN>.txt`), read it and use its
symbols, its formula, its constants and its way of rounding; never reuse its places or numbers. If it is not written yet, follow the
wording in your task: the lesson's writer has been given the same words.

## What a generator does

```js
G['S7-02'] = function (r) {                      // r: seeded random numbers
  const kind = r.pick(['crossover', 'intercept', ...]);
  ...
  return num({ prompt: ..., answer: ..., dp: 1, unit: 'm', hints: [..., ...], why: ..., meta: { kind: kind, py: '...' } });
};
```

- `r.pick(array)`, `r.int(a, b)`, `r.step(lo, hi, step)`, `r.shuffle(array)`. Never `Math.random`, never a date, never state kept between calls.
- `again()` throws this draw away and tries another: use it when the numbers come out silly, too close to a limit, or when two choices are
  nearly equal. Keep at least a fifth of the draws.
- `num({... sf: 3})` for "to three significant figures", `dp: 1` for "to one decimal place" (`dp: 0` for "to the nearest whole number", "to the
  nearest kilometer"), `near: 10` for "to the nearest 10 m". The helper sets the tolerance. Pass `tol` only when the rounding needs it.
- `tb({prompt, header, rows, hints, why, meta})` for a worksheet: a cell is a text, or `{v: number, dp: 1}` for a blank. Two to six blanks.
- `mc(r, {prompt, right, wrong: [three], hints, why, meta})` for a judgment: exactly three wrong choices, each the result of a real mistake,
  worked out in code, all four in the same form; check numbers with `spread([...], 0.1)`.
- `E()` is the earth library, `fx(x, 1)` one decimal, `sg(x, 3)` three figures as text, `tsg(x, 3)` the same inside math, `tex('...')` wraps math in
  dollar signs. In JavaScript strings a backslash is written twice.
- Names of constants at the top of your file begin with the course code (`s7Layers`), so that no two files clash.

## Rules

1. **Four or five kinds for each lesson**, at least half of them numbers: the calculation forward; the same relation solved for another
   quantity; a comparison or a worksheet; and, where it fits, a judgment that the numbers decide. A learner who has done one kind should have to
   think again for the next.
2. **The prompt stands alone.** Every constant, density, half-life, conductivity and conversion that it needs is printed in it, as the value to use,
   and it ends by saying how to report the answer, unit included. The learner has no lesson beside it.
3. **Compute from what is printed.** Round a value first, print it, and use the rounded one. An answer worked out from hidden decimals is wrong.
4. **Nature's ranges, and quantities that belong together.** Slip grows with the length of a fault; a dew point is never above the temperature;
   clay does not conduct like gravel; a lake does not raise the pore pressure by 20 MPa. For every scene ask whether it can produce each
   number you allow it. Tie the scene to the numbers with a small table, as `s7Layers` does.
5. **At least two scenes** for a kind wherever words allow it. Places and people are invented, or just "a well", "a ridge". No real place with
   made-up data. No joke names.
6. **Hints**: one or two. The first points at the idea, the second at the relation. Never the answer.
7. **`why`**: the sum with its numbers in `tex(...)`, rounded as the answer is, then one short sentence that says what the result means, where it
   fails, or what the common mistake would have given. Choose the sentence by the result when one sentence does not fit every draw.
8. **Report 2 to 4 figures**: choose the rounding so that the answer is neither one digit nor a string of noise, and so that a learner who
   rounds sensibly along the way still gets it. For an answer of several steps, work it once with each step rounded as your `why` shows it;
   if the key would refuse the result, pass a wider `tol`.
9. **`meta.py`** computes the same answer by another road for the cross-check: a call of the earth module, or the relation arranged
   differently. Not your JavaScript retyped. For a worksheet, a list with every blank in order. `mc` needs only a `kind`.
10. **Plain American English**, whole sentences, units in the prompt, no exclamation marks, no "please", no letters or positions for choices.
    Text uses a comma in numbers of 10,000 and more (`toLocaleString('en-US')`), math uses `{,}`. Write a negative number in a formula in
    parentheses. No em dashes.

## Tests (run them for each of your files; all must pass)

```
node gen/gen_test.js 1500 src/gen/part_<code>.js
python3 gen/gen_xcheck.py 400 src/gen/part_<code>.js
node gen/gen_sample.js <CODE>-<NN> 8 src/gen/part_<code>.js          (and --kind TEXT for one kind)
```

The tests see form, not sense. So read at least two samples of **every kind** as a learner would, and work one of every kind by hand with a
calculator from the printed prompt alone. Look for: a sentence that does not fit the numbers, a singular or plural that breaks, an answer that
could not happen, a scene that gives the method away, a second right answer.

## Report

In at most 150 words: the lessons and the kinds you made, anything in the promised wording that was unclear and how you read it, and anything a
reviewer should look at twice. Do not paste code or test output.
