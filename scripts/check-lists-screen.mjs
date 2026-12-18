// Fails if the Lists screen's sections or row actions drift (#245 slice 3c).
// Usage: node scripts/check-lists-screen.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/listsScreen.ts: grouping by scope, the row circles' order, labels
// and disabled rules, section titles and labels, the empty texts, when Shared is shown and
// when a row panel is still valid. Covers the helpers only, not the screen.
import { isDeepStrictEqual } from 'node:util';

import {
  SECTION_TITLES,
  groupListsByScope,
  listRowActions,
  rowPanelStillValid,
  sectionEmptyText,
  sectionHeaderLabel,
  showSharedSection,
} from '../mobile/src/lib/listsScreen.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

const lists = [
  { id: 'a', householdId: null },
  { id: 'b', householdId: 'h' },
  { id: 'c', householdId: null },
  { id: 'd', householdId: 'h' },
];
const grouped = groupListsByScope(lists);
expect('shared ids in order', grouped.shared.map((l) => l.id), ['b', 'd']);
expect('personal ids in order', grouped.personal.map((l) => l.id), ['a', 'c']);
expect('empty grouping', groupListsByScope([]), { shared: [], personal: [] });
expect('all personal', groupListsByScope([lists[0]]).shared, []);

const actions = listRowActions({ name: 'Weekly shop', itemCount: 3, busy: false });
expect('row action order', actions.map((a) => a.key), ['duplicate', 'remove']);
expect('row action labels', actions.map((a) => a.label), ['Duplicate list Weekly shop', 'Remove list Weekly shop']);
expect('nothing disabled', actions.map((a) => a.disabled), [false, false]);
expect(
  'empty list: duplicate disabled only',
  listRowActions({ name: 'x', itemCount: 0, busy: false }).map((a) => a.disabled),
  [true, false],
);
expect(
  'busy: both disabled',
  listRowActions({ name: 'x', itemCount: 3, busy: true }).map((a) => a.disabled),
  [true, true],
);

expect('section titles', SECTION_TITLES, { shared: 'Shared', personal: 'Personal' });
if (Object.values(SECTION_TITLES).includes('Private')) failures.push('section title must be Personal, not Private');
expect('shared header label', sectionHeaderLabel('shared', 3), 'Shared lists, 3');
expect('personal header label', sectionHeaderLabel('personal', 0), 'Personal lists, 0');

expect('shared empty, household', sectionEmptyText('shared', true), 'No shared lists yet.');
expect('shared empty, no household', sectionEmptyText('shared', false), 'Lists you share with a household show here.');
expect('personal empty', sectionEmptyText('personal', true), 'No personal lists yet.');
expect('personal empty, no household', sectionEmptyText('personal', false), 'No personal lists yet.');

expect('shared shown in household', showSharedSection(true, 0), true);
expect('shared hidden: no household, none shared', showSharedSection(false, 0), false);
expect('shared shown: left household but shared lists remain', showSharedSection(false, 2), true);

expect('no panel is valid', rowPanelStillValid(null, []), true);
expect('panel valid while listed', rowPanelStillValid({ listId: 'a', kind: 'remove' }, ['a', 'b']), true);
expect('panel invalid once gone', rowPanelStillValid({ listId: 'a', kind: 'duplicate' }, ['b']), false);

if (failures.length > 0) {
  console.error(`FAIL: ${failures.length} check(s) failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('OK: Lists screen sections and row actions match the rules.');
