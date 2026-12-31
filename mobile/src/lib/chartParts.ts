/**
 * Geometry for Home's charts (#287): the ring's arc shapes, the stacked bars' slice
 * positions and which part a tap picks. No runtime imports, so
 * `scripts/check-chart-parts.mjs` can run it under Node's type stripping.
 *
 * Ring positions are fractions of a turn, clockwise from 12 o'clock. Pixel positions on the
 * ring are measured along the middle of the band; on a bar, up from the baseline.
 */
export type Part = { key: string; start: number; end: number };

/** An arc never draws shorter than this (or than itself, if it is shorter still). */
const MIN_ARC_PX = 2;
/** Parts under this many px are fiddly, so a tap near their centre picks them. */
const SMALL_PART_PX = 24;
const SMALL_PART_REACH_PX = 12;
const WHOLE = 1 - 1e-6;

/** Where an arc is drawn, in px along a circle of `circumference`: its share less half the
 * gap at each end. An arc that is the whole ring has no gap. */
export function arcSpan(
  start: number,
  end: number,
  circumference: number,
  gap: number,
): { from: number; to: number } {
  const from = start * circumference;
  const to = end * circumference;
  if (end - start >= WHOLE) {
    return { from, to };
  }
  const length = to - from;
  const drawn = Math.max(length - gap, Math.min(length, MIN_ARC_PX));
  const trim = (length - drawn) / 2;
  return { from: from + trim, to: to - trim };
}

/**
 * The closed SVG path of one ring arc, with parallel-sided gaps (the trim angle is larger on
 * the inner edge than the outer). `inset` shrinks the shape on every side, so a 1px stroke
 * stays inside it. `progress` (0 to 1) is how far round the opening sweep has reached.
 * Null when nothing shows. A whole ring is two circles: draw it with `fillRule="evenodd"`.
 */
export function ringArcPath({
  size,
  stroke,
  start,
  end,
  progress,
  gap,
  inset,
}: {
  size: number;
  stroke: number;
  start: number;
  end: number;
  progress: number;
  gap: number;
  inset: number;
}): string | null {
  if (end - start <= 0 || progress <= start) {
    return null;
  }
  const center = size / 2;
  const outer = size / 2 - inset;
  const inner = size / 2 - stroke + inset;
  const whole = end - start >= WHOLE;
  const point = (radius: number, angle: number) =>
    `${round(center + radius * Math.sin(angle))} ${round(center - radius * Math.cos(angle))}`;

  if (whole && progress >= 1) {
    const circle = (radius: number) =>
      `M ${point(radius, 0)} A ${radius} ${radius} 0 1 1 ${point(radius, Math.PI)} ` +
      `A ${radius} ${radius} 0 1 1 ${point(radius, 0)} Z`;
    return `${circle(outer)} ${circle(inner)}`;
  }

  const circumference = Math.PI * (size - stroke);
  const trim = arcSpan(start, end, circumference, gap).from - start * circumference;
  const half = trim + inset;
  const turn = 2 * Math.PI;
  const cap = progress * turn;
  const from = start * turn;
  const to = end * turn;

  const outerFrom = from + Math.asin(half / outer);
  const outerTo = Math.min(to - Math.asin(half / outer), cap);
  if (outerTo <= outerFrom) {
    return null;
  }
  let innerFrom = from + Math.asin(half / inner);
  let innerTo = Math.min(to - Math.asin(half / inner), cap);
  if (innerTo < innerFrom) {
    // A sliver's sides meet before the inner edge.
    innerFrom = innerTo = Math.min((innerFrom + innerTo) / 2, outerTo);
  }

  const large = (sweep: number) => (sweep > Math.PI ? 1 : 0);
  return (
    `M ${point(outer, outerFrom)} ` +
    `A ${outer} ${outer} 0 ${large(outerTo - outerFrom)} 1 ${point(outer, outerTo)} ` +
    `L ${point(inner, innerTo)} ` +
    `A ${inner} ${inner} 0 ${large(innerTo - innerFrom)} 0 ${point(inner, innerFrom)} Z`
  );
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Where each slice of a stacked bar sits, bottom slice first: the gaps come out of the bar's
 * height, and what is left is split by count. */
export function stackSpans(
  segments: { key: string; count: number }[],
  height: number,
  gap: number,
): Part[] {
  const available = Math.max(0, height - gap * (segments.length - 1));
  const total = segments.reduce((sum, s) => sum + s.count, 0);
  let start = 0;
  return segments.map((s) => {
    const end = start + (total > 0 ? (available * s.count) / total : 0);
    const part = { key: s.key, start, end };
    start = end + gap;
    return part;
  });
}

/**
 * The part a tap at `position` picks: a small part whose centre is close wins (the nearest
 * one); otherwise the part under the tap; otherwise null. `wrap` is the length of a ring, so
 * distance is measured both ways round.
 */
export function pickPart(
  parts: Part[],
  position: number,
  { wrap }: { wrap?: number } = {},
): string | null {
  const at = wrap ? ((position % wrap) + wrap) % wrap : position;
  let nearest: string | null = null;
  let nearestDistance = SMALL_PART_REACH_PX;
  for (const part of parts) {
    if (part.end - part.start >= SMALL_PART_PX) {
      continue;
    }
    let distance = Math.abs(at - (part.start + part.end) / 2);
    if (wrap) {
      distance = Math.min(distance, wrap - distance);
    }
    if (distance <= nearestDistance) {
      nearest = part.key;
      nearestDistance = distance;
    }
  }
  if (nearest !== null) {
    return nearest;
  }
  return parts.find((part) => at >= part.start && at < part.end)?.key ?? null;
}
