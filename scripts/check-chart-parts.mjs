// Fails if the chart geometry drifts: ring arc shapes, bar slice positions and tap picking (#287).
// Usage: node scripts/check-chart-parts.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// Checks mobile/src/lib/chartParts.ts: arc spans and paths (a whole ring, slivers, gaps,
// the opening sweep), stacked bar slice positions and which part a tap picks.
// Does NOT check: the components that draw them, or how a tap is measured.
import { isDeepStrictEqual } from 'node:util';

import { arcSpan, pickPart, ringArcPath, stackSpans } from '../mobile/src/lib/chartParts.ts';

const failures = [];
const show = (v) => JSON.stringify(v);
function expect(label, got, want) {
  if (!isDeepStrictEqual(got, want)) failures.push(`${label}: got ${show(got)}, want ${show(want)}`);
}
function ok(label, value) {
  if (!value) failures.push(label);
}
const near = (label, got, want) => ok(`${label}: got ${got}, want ${want}`, Math.abs(got - want) < 0.01);

const ring = { size: 160, stroke: 22, progress: 1, gap: 3, inset: 0 };
const circumference = Math.PI * (ring.size - ring.stroke);
const arcsOf = (path) => (path.match(/A /g) ?? []).length;
/** The outer arc's start and end as fractions of a turn, read back from the path. */
function outerTurns(path) {
  const n = path.split(/[^0-9.-]+/).filter(Boolean).map(Number);
  // M x y A r r 0 large sweep x y ...
  const turn = (x, y) => (Math.atan2(x - 80, 80 - y) / (2 * Math.PI) + 1) % 1;
  return [turn(n[0], n[1]), turn(n[7], n[8])];
}

// One Store: the whole ring, two circles, no gap.
const whole = ringArcPath({ ...ring, start: 0, end: 1 });
expect('whole ring has two circles', [arcsOf(whole), (whole.match(/Z/g) ?? []).length], [4, 2]);
expect('whole ring span has no gap', arcSpan(0, 1, circumference, 3), { from: 0, to: circumference });

// Two Stores: half the gap comes off each end.
const half = arcSpan(0, 0.5, circumference, 3);
near('first half from', half.from, 1.5);
near('first half to', half.to, circumference / 2 - 1.5);
const other = arcSpan(0.5, 1, circumference, 3);
near('gap between halves', other.from - half.to, 3);
near('gap across 12 o’clock', half.from + circumference - other.to, 3);
const [from, to] = outerTurns(ringArcPath({ ...ring, start: 0, end: 0.5 }));
ok(`half arc stays inside its share: ${from} to ${to}`, from > 0 && to < 0.5);

// A 0.5% sliver is still drawn, on both ring sizes, outlined or not.
for (const [size, stroke, gap] of [[160, 22, 3], [88, 14, 2]]) {
  for (const inset of [0, 0.5]) {
    const path = ringArcPath({ size, stroke, gap, inset, progress: 1, start: 0.3, end: 0.305 });
    ok(`sliver drawn at ${size}, inset ${inset}`, typeof path === 'string' && !path.includes('NaN'));
  }
}
const sliver = arcSpan(0.3, 0.305, circumference, 3);
near('sliver keeps 2px', sliver.to - sliver.from, 2);
const tiny = arcSpan(0.3, 0.301, circumference, 3);
near('shorter than 2px keeps its length', tiny.to - tiny.from, 0.001 * circumference);

// Gaps never overlap: drawn spans stay in order, even with slivers side by side.
let start = 0;
let last = -Infinity;
for (const fraction of [0.4, 0.001, 0.005, 0.005, 0.2, 0.389]) {
  const span = arcSpan(start, start + fraction, circumference, 3);
  ok(`span for ${fraction} starts after the one before`, span.from >= last && span.to > span.from);
  ok(`span for ${fraction} stays in its share`, span.from >= start * circumference - 1e-9 && span.to <= (start + fraction) * circumference + 1e-9);
  last = span.to;
  start += fraction;
}

// The opening sweep.
expect('progress 0 shows nothing', ringArcPath({ ...ring, start: 0, end: 0.5, progress: 0 }), null);
expect('not yet reached shows nothing', ringArcPath({ ...ring, start: 0.6, end: 1, progress: 0.5 }), null);
const partial = ringArcPath({ ...ring, start: 0, end: 0.5, progress: 0.25 });
near('sweep caps the drawn end', outerTurns(partial)[1], 0.25);
const partWhole = ringArcPath({ ...ring, start: 0, end: 1, progress: 0.25 });
expect('whole ring part way is one band', arcsOf(partWhole), 2);
near('whole ring part way ends at progress', outerTurns(partWhole)[1], 0.25);
ok('complete sweep draws the arc', ringArcPath({ ...ring, start: 0, end: 0.5 }).includes('Z'));

// Bar slices: gaps come off the height first, the rest splits by count.
expect('stack spans', stackSpans([{ key: 'a', count: 3 }, { key: 'b', count: 1 }], 42, 2), [
  { key: 'a', start: 0, end: 30 },
  { key: 'b', start: 32, end: 42 },
]);

// Picking.
const wrap = 400;
const across = [
  { key: 'first', start: 2, end: 200 },
  { key: 'last', start: 390, end: 398 },
];
expect('just before 12 o’clock', pickPart(across, 395, { wrap }), 'last');
expect('small part wins across 12 o’clock', pickPart(across, 4, { wrap }), 'last');
expect('negative position wraps', pickPart(across, -5, { wrap }), 'last');
expect('far enough past 12 o’clock', pickPart(across, 40, { wrap }), 'first');

const thin = [
  { key: 'big', start: 0, end: 100 },
  { key: 'thin', start: 102, end: 106 },
  { key: 'next', start: 108, end: 200 },
];
expect('near a thin part', pickPart(thin, 96), 'thin');
expect('outside the thin part’s reach', pickPart(thin, 90), 'big');

const two = [
  { key: 'one', start: 50, end: 54 },
  { key: 'two', start: 56, end: 60 },
];
expect('between two thin parts, nearer the first', pickPart(two, 54), 'one');
expect('between two thin parts, nearer the second', pickPart(two, 56), 'two');

expect('empty space', pickPart(thin, 240), null);
expect('a gap between large parts', pickPart([{ key: 'a', start: 0, end: 100 }, { key: 'b', start: 103, end: 200 }], 101), null);
expect('well above a bar', pickPart(stackSpans([{ key: 'a', count: 1 }], 30, 2), 80), null);

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Chart parts OK');
