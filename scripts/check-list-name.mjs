// Fails if the list rename rules drift (#245 slice 2).
// Usage: node scripts/check-list-name.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/listName.ts: the empty, unchanged and save steps (trimmed,
// case-sensitive), the 60 character cap and the spoken label. Covers the helpers only, not
// the hook, the heading or the screens.
import { isDeepStrictEqual } from 'node:util';

import {
  LIST_NAME_MAX_LENGTH,
  listRenameStep,
  renameListLabel,
} from '../mobile/src/lib/listName.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

// listRenameStep.
expect('empty draft', listRenameStep('', 'Milk run'), 'empty');
expect('whitespace-only draft', listRenameStep('   \t ', 'Milk run'), 'empty');
expect('identical is unchanged', listRenameStep('Milk run', 'Milk run'), 'unchanged');
expect('trimmed identical is unchanged', listRenameStep('  Milk run  ', 'Milk run'), 'unchanged');
expect('case-only change saves', listRenameStep('Milk Run', 'Milk run'), 'save');
expect('case-only change saves (lower)', listRenameStep('milk run', 'Milk run'), 'save');
expect('different name saves', listRenameStep('Weekly shop', 'Milk run'), 'save');
expect('inner whitespace is kept, so it saves', listRenameStep('Milk  run', 'Milk run'), 'save');
expect('empty draft stays empty when the current name is empty', listRenameStep('  ', ''), 'empty');

// Length cap and label.
expect('max length is 60', LIST_NAME_MAX_LENGTH, 60);
expect('label', renameListLabel('Milk run'), 'Rename list Milk run');
const longName = 'x'.repeat(LIST_NAME_MAX_LENGTH);
expect('label keeps a long name exactly', renameListLabel(longName), `Rename list ${longName}`);

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} check(s) failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('OK: list rename steps, name cap and label match the rules.');
