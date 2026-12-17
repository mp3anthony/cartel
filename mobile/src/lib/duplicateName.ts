/**
 * Pure rules for naming a duplicated list (#245 slice 3a). No React, no imports, so
 * `scripts/check-duplicate-name.mjs` can run it directly.
 *
 * List names are not unique: this only fills in the suggestion in the Duplicate list dialog.
 * Create, rename and the Lists "New list" do no clash check (a unique rule would need a
 * database constraint).
 */

/** The label of the list screen's duplicate action. */
export const DUPLICATE_LIST_LABEL = 'Duplicate list';

/**
 * Splits a trailing whole number off a name: "Week 52" gives base "Week", number 52. A
 * digits-only name gives base '' and that number; a name with no space-separated trailing
 * number ("x1", "x 0" excepted below) gives the whole trimmed name and null.
 */
export function splitTrailingNumber(name: string): { base: string; number: number | null } {
  const trimmed = name.trim();

  if (/^[0-9]+$/.test(trimmed)) {
    return { base: '', number: Number(trimmed) };
  }

  const match = /^(.*\S)\s+([0-9]+)$/.exec(trimmed);

  if (match) {
    return { base: match[1], number: Number(match[2]) };
  }

  return { base: trimmed, number: null };
}

function matchKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * The suggested name for a copy of `sourceName`: the base name plus the lowest unused number
 * from 1 up (not highest plus one). A bare name counts as 1, so "Weekly shop" gives
 * "Weekly shop 2". Matching ignores case and repeated spaces, not accents. A number 0 never
 * counts as used. The base is cut so the result fits `maxLength`.
 */
export function duplicateListName(
  sourceName: string,
  existingNames: readonly string[],
  maxLength: number,
): string {
  const { base } = splitTrailingNumber(sourceName);
  const baseKey = matchKey(base);
  const used = new Set<number>();

  for (const name of [sourceName, ...existingNames]) {
    const split = splitTrailingNumber(name);

    if (matchKey(split.base) === baseKey) {
      used.add(split.number ?? 1);
    }
  }

  let n = 1;

  while (used.has(n)) {
    n += 1;
  }

  const suffix = base === '' ? String(n) : ` ${n}`;

  let cut = base.slice(0, Math.max(0, maxLength - suffix.length));

  // The cut is by UTF-16 unit: drop a lone high surrogate so an emoji is never split.
  if (/[\uD800-\uDBFF]$/.test(cut)) {
    cut = cut.slice(0, -1);
  }

  return cut.trimEnd() + suffix;
}
