// Fails if a text, tint or Store colour pairing drops below its contrast floor (#287).
// Usage: node scripts/check-contrast.mjs   (before a PR; not in CI)
// Needs Node 22.18+ or 23.6+ (runs the .ts source directly); older Node: add
// --experimental-strip-types.
//
// In both themes, checks mobile/src/theme/tokens.ts and theme/chainColors.ts with
// mobile/src/lib/storeColors.ts:
//  1. textPrimary and textSecondary are at least 4.5:1 on surface, ground, surfaceSunken
//     and border (the pressed tint of folding headers).
//  2. accent is at least 3:1 on border.
//     textPrimary and textSecondary are also at least 4.5:1 on accentWash (selected rows).
//  3. needsOutline picks exactly the expected colours out of border, the five chain colours
//     and the five accent tints.
//  4. Every colour it does not pick is at least 3:1 on surface, ground and surfaceSunken.
// Does NOT check: the components that draw them, or the badge rings.
import { isDeepStrictEqual } from 'node:util';

import { assignStoreColors, MAX_NAMED_STORES, needsOutline } from '../mobile/src/lib/storeColors.ts';
import { CHAIN_OPTIONS, chainColor } from '../mobile/src/theme/chainColors.ts';
import { darkTokens, lightTokens } from '../mobile/src/theme/tokens.ts';

const failures = [];

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function atLeast(label, foreground, background, floor) {
  const got = ratio(foreground, background);
  if (got < floor) failures.push(`${label}: ${got.toFixed(2)}:1, want at least ${floor}:1`);
}

// The colours expected to be outlined, by name. tint0 is the accent itself.
const OUTLINED = {
  light: ['border', 'paknsave', 'tint2', 'tint3', 'tint4'],
  dark: ['border', 'tint3', 'tint4'],
};

for (const [theme, { color }] of [['light', lightTokens], ['dark', darkTokens]]) {
  for (const background of ['surface', 'ground', 'surfaceSunken', 'border', 'accentWash']) {
    for (const text of ['textPrimary', 'textSecondary']) {
      atLeast(`${theme} ${text} on ${background}`, color[text], color[background], 4.5);
    }
  }
  atLeast(`${theme} accent on border`, color.accent, color.border, 3);

  // The tints as the app builds them: Stores with no chain, ranked by shops.
  const { ranked } = assignStoreColors(
    Array.from({ length: MAX_NAMED_STORES }, (_, i) => ({
      key: `tint${i}`,
      value: MAX_NAMED_STORES - i,
      chainHex: null,
    })),
    color,
  );
  const storeColors = [
    ['border', color.border],
    ...CHAIN_OPTIONS.map(({ value }) => [value, chainColor(value)]),
    ...ranked.map((entry) => [entry.key, entry.color]),
  ];

  const outlined = storeColors.filter(([, hex]) => needsOutline(hex, color)).map(([name]) => name);
  if (!isDeepStrictEqual(outlined, OUTLINED[theme])) {
    failures.push(`${theme} outlined colours: got ${outlined.join(', ')}, want ${OUTLINED[theme].join(', ')}`);
  }
  for (const [name, hex] of storeColors.filter(([, hex]) => !needsOutline(hex, color))) {
    for (const background of ['surface', 'ground', 'surfaceSunken']) {
      atLeast(`${theme} ${name} (no outline) on ${background}`, hex, color[background], 3);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('Contrast OK');
