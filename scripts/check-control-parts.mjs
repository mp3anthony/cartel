// Fails if the shared Chip or DisclosureRow rules drift (#245 slice 4b).
// Usage: node scripts/check-control-parts.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/controlParts.ts: which palette entries a chip draws with at rest,
// selected and pressed, and the accessibility props of a control that may fold open.
// Covers the helpers only, not the components.
import { isDeepStrictEqual } from 'node:util';

import { chipTone, expandableA11y } from '../mobile/src/lib/controlParts.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}

expect('rest', chipTone({ selected: false, pressed: false }), {
  background: 'surface',
  border: 'border',
  label: 'textPrimary',
  glyph: 'accent',
});
expect('selected', chipTone({ selected: true, pressed: false }), {
  background: 'accentWash',
  border: 'accent',
  label: 'textPrimary',
  glyph: 'accent',
});
const pressedLook = {
  background: 'accent',
  border: 'accent',
  label: 'accentContrast',
  glyph: 'accentContrast',
};
expect('pressed', chipTone({ selected: false, pressed: true }), pressedLook);
expect('pressed beats selected', chipTone({ selected: true, pressed: true }), pressedLook);

// Glyph is contrast ink only while pressed.
for (const selected of [false, true]) {
  expect(`glyph accent at rest (selected ${selected})`, chipTone({ selected, pressed: false }).glyph, 'accent');
  expect(`glyph contrast when pressed (selected ${selected})`, chipTone({ selected, pressed: true }).glyph, 'accentContrast');
}

const none = expandableA11y(undefined, false);
expect('undefined: state only', none, { accessibilityState: { disabled: false } });
if ('aria-expanded' in none) failures.push('undefined expanded must not set an aria-expanded key');
expect('undefined, disabled passes through', expandableA11y(undefined, true), {
  accessibilityState: { disabled: true },
});
expect('expanded true', expandableA11y(true, false), {
  accessibilityState: { disabled: false, expanded: true },
  'aria-expanded': true,
});
expect('expanded false', expandableA11y(false, false), {
  accessibilityState: { disabled: false, expanded: false },
  'aria-expanded': false,
});
expect('expanded and disabled', expandableA11y(true, true), {
  accessibilityState: { disabled: true, expanded: true },
  'aria-expanded': true,
});

if (failures.length > 0) {
  console.error(`check-control-parts: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('check-control-parts: all checks passed');
