// Fails if the duplicate list naming rules drift (#245 slice 3a).
// Usage: node scripts/check-duplicate-name.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/duplicateName.ts: the trailing number split, the lowest unused
// number, the bare name counting as 1, case and spacing matching, the length cap and the
// label. Covers the helpers only, not the dialog or the screen.
import { isDeepStrictEqual } from 'node:util';

import {
  DUPLICATE_LIST_LABEL,
  duplicateListName,
  splitTrailingNumber,
} from '../mobile/src/lib/duplicateName.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

// splitTrailingNumber.
expect('split: number', splitTrailingNumber('Week 52'), { base: 'Week', number: 52 });
expect('split: no number', splitTrailingNumber('Weekly shop'), { base: 'Weekly shop', number: null });
expect('split: glued digits', splitTrailingNumber('x1'), { base: 'x1', number: null });
expect('split: digits only', splitTrailingNumber('2024'), { base: '', number: 2024 });
expect('split: trimmed', splitTrailingNumber('  x  3  '), { base: 'x', number: 3 });
expect('split: zero', splitTrailingNumber('x 0'), { base: 'x', number: 0 });
expect('split: empty', splitTrailingNumber('  '), { base: '', number: null });

// duplicateListName.
expect('lowest unused', duplicateListName('x', ['x', 'x 1', 'x 3'], 60), 'x 2');
expect('bare name counts as 1', duplicateListName('Weekly shop', ['Weekly shop'], 60), 'Weekly shop 2');
expect('source alone', duplicateListName('Weekly shop', [], 60), 'Weekly shop 2');
expect('trailing number stripped', duplicateListName('Week 52', ['Week 52'], 60), 'Week 1');
expect('numbered source', duplicateListName('x 1', ['x 1'], 60), 'x 2');
expect('numbered source, bare exists', duplicateListName('x 1', ['x', 'x 1'], 60), 'x 2');
expect('case ignored, source case kept', duplicateListName('Milk Run', ['milk run', 'MILK RUN 2'], 60), 'Milk Run 3');
expect('spacing ignored', duplicateListName('Milk run', ['Milk   run', 'milk  run  2'], 60), 'Milk run 3');
expect('different base ignored', duplicateListName('x', ['y', 'y 2', 'xy'], 60), 'x 2');
expect('glued digits are a different base', duplicateListName('x1', ['x1'], 60), 'x1 2');
expect('zero ignored', duplicateListName('x', ['x', 'x 0'], 60), 'x 2');
expect('digits only', duplicateListName('2024', ['2024'], 60), '1');
expect('digits only, 1 used', duplicateListName('2024', ['1', '2024'], 60), '2');

// Length cap, no double space.
const long = 'x'.repeat(60);
const cut = duplicateListName(long, [long], 60);
expect('cap: length', cut.length, 60);
expect('cap: suffix', cut.endsWith(' 2'), true);
const spaced = `${'x'.repeat(57)} yy`;
const cutSpaced = duplicateListName(spaced, [spaced], 60);
expect('cap: no double space', cutSpaced.includes('  '), false);
expect('cap: fits', cutSpaced.length <= 60, true);
const digits30 = '9'.repeat(30);
expect('30-digit run does not break', typeof duplicateListName(`x ${digits30}`, [], 60), 'string');

// An emoji straddling the cut leaves no lone surrogate.
const emojiBase = 'x'.repeat(57) + '😀😀';
const emojiCut = duplicateListName(emojiBase, [emojiBase], 60);
expect('cap: no lone surrogate', /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(emojiCut), false);
expect('cap: emoji fits', emojiCut.length <= 60, true);

expect('label', DUPLICATE_LIST_LABEL, 'Duplicate list');

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} check(s) failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('OK: duplicate list names, numbering and label match the rules.');
