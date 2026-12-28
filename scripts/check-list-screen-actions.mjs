// Fails if the list screen's scope toggle rules or labels drift (#245 slice 3c).
// Usage: node scripts/check-list-screen-actions.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/listScreenActions.ts: scopeToggle in every case, the segment
// labels, the one-way note, the panel list and the exact labels. Covers the helpers only,
// not the screen.
import { isDeepStrictEqual } from 'node:util';

import {
  CLOSE_STORE_OPTIONS_LABEL,
  CONFIRM_REMOVE_LIST_LABEL,
  CONFIRM_SHARE_LIST_LABEL,
  LIST_PANELS,
  PERSONAL_SEGMENT_LABEL,
  REMOVE_LIST_BUTTON_TEXT,
  SHARED_IS_ONE_WAY_NOTE,
  START_SHOPPING_LABEL,
  STORE_OPTIONS_LABEL,
  scopeToggle,
  sharedSegmentLabel,
} from '../mobile/src/lib/listScreenActions.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

expect('personal, in household', scopeToggle({ shared: false, inHousehold: true, busy: false }), {
  show: true,
  selected: 'personal',
  sharedAction: 'confirmShare',
  personalAction: 'none',
  disabled: false,
});
expect('shared, in household', scopeToggle({ shared: true, inHousehold: true, busy: false }), {
  show: true,
  selected: 'shared',
  sharedAction: 'none',
  personalAction: 'explainOneWay',
  disabled: false,
});
expect('personal, no household: static icon', scopeToggle({ shared: false, inHousehold: false, busy: false }), {
  show: false,
});
expect('shared, left the household', scopeToggle({ shared: true, inHousehold: false, busy: false }), {
  show: true,
  selected: 'shared',
  sharedAction: 'none',
  personalAction: 'explainOneWay',
  disabled: false,
});
expect('busy disables (personal)', scopeToggle({ shared: false, inHousehold: true, busy: true }).disabled, true);
expect('busy disables (shared)', scopeToggle({ shared: true, inHousehold: true, busy: true }).disabled, true);

expect('shared segment label', sharedSegmentLabel('Smiths'), 'Shared with Smiths');
expect('shared segment label, no name', sharedSegmentLabel(null), 'Shared with your household');
expect('personal segment label', PERSONAL_SEGMENT_LABEL, 'Personal');
expect('start shopping label', START_SHOPPING_LABEL, 'Start shopping');
expect('confirm remove label', CONFIRM_REMOVE_LIST_LABEL, 'Confirm remove list');
expect('remove button text', REMOVE_LIST_BUTTON_TEXT, 'Remove list');
expect('confirm share label', CONFIRM_SHARE_LIST_LABEL, 'Confirm share with household');
expect('store options label', STORE_OPTIONS_LABEL, 'Store options');
expect('close store options label', CLOSE_STORE_OPTIONS_LABEL, 'Close store options');
expect(
  'one-way note',
  SHARED_IS_ONE_WAY_NOTE,
  "A shared list can't be made personal again. To keep a personal copy, duplicate it from your Lists.",
);
expect('list panels', [...LIST_PANELS], ['share', 'storeOptions']);

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} check(s) failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('OK: list screen scope toggle rules and labels match.');
