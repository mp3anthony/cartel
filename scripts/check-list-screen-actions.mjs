// Fails if the list screen's header circles or labels drift (#245 slice 3b).
// Usage: node scripts/check-list-screen-actions.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/listScreenActions.ts: the circle order, Share only when canShare,
// the disabled rules and the exact labels, and that the Duplicate circle's label matches
// DUPLICATE_LIST_LABEL. Covers the helpers only, not the screen.
import { isDeepStrictEqual } from 'node:util';

import { DUPLICATE_LIST_LABEL } from '../mobile/src/lib/duplicateName.ts';
import {
  CLOSE_STORE_OPTIONS_LABEL,
  CONFIRM_REMOVE_LIST_LABEL,
  CONFIRM_SHARE_LIST_LABEL,
  REMOVE_LIST_LABEL,
  SHARE_LIST_LABEL,
  STORE_OPTIONS_LABEL,
  listHeaderActions,
} from '../mobile/src/lib/listScreenActions.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

const keys = (a) => a.map((x) => x.key);
const find = (a, key) => a.find((x) => x.key === key);

const all = listHeaderActions({ canShare: true, hasItems: true, busy: false });
expect('order with share', keys(all), ['duplicate', 'share', 'remove']);
expect('nothing disabled', all.map((x) => x.disabled), [false, false, false]);

const noShare = listHeaderActions({ canShare: false, hasItems: true, busy: false });
expect('order without share', keys(noShare), ['duplicate', 'remove']);

const empty = listHeaderActions({ canShare: true, hasItems: false, busy: false });
expect('empty list: duplicate disabled', find(empty, 'duplicate').disabled, true);
expect('empty list: share enabled', find(empty, 'share').disabled, false);
expect('empty list: remove enabled', find(empty, 'remove').disabled, false);

const busy = listHeaderActions({ canShare: true, hasItems: true, busy: true });
expect('busy: all disabled', busy.map((x) => x.disabled), [true, true, true]);

expect('duplicate label matches', find(all, 'duplicate').label, DUPLICATE_LIST_LABEL);
expect('share label', find(all, 'share').label, 'Share with household');
expect('remove label', find(all, 'remove').label, 'Remove list');
expect('REMOVE_LIST_LABEL', REMOVE_LIST_LABEL, 'Remove list');
expect('SHARE_LIST_LABEL', SHARE_LIST_LABEL, 'Share with household');
expect('confirm remove label', CONFIRM_REMOVE_LIST_LABEL, 'Confirm remove list');
expect('confirm share label', CONFIRM_SHARE_LIST_LABEL, 'Confirm share with household');
expect('store options label', STORE_OPTIONS_LABEL, 'Store options');
expect('close store options label', CLOSE_STORE_OPTIONS_LABEL, 'Close store options');

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} check(s) failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('OK: list header circles, disabled rules and labels match the rules.');
