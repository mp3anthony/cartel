import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { needsOutline } from '../lib/storeColors';
import { chainColor, chainRingColor } from '../theme/chainColors';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

/**
 * A small chain-colour circle beside a Store's name (#107). Decorative only: the
 * name text next to it carries the meaning, so it is hidden from accessibility.
 * A null or unknown chain falls back to the neutral border colour. A fill too pale for the
 * theme (`needsOutline`) gets a thin outline (#287).
 */
export function StoreBadge({ chain }: { chain: string | null | undefined }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  const ring = chainRingColor(chain);
  const fill = chainColor(chain) ?? tokens.color.border;

  return (
    <View
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.swatch,
        { backgroundColor: fill },
        // Four Square and FreshChoice reds are nearly New World's at this size, so
        // they get a coloured ring to tell the three apart.
        ring !== null && [styles.ringed, { borderColor: ring }],
        // PAK'nSAVE's yellow on light, and the neutral fill, would nearly vanish
        // without it.
        needsOutline(fill, tokens.color) && styles.outlined,
      ]}
    />
  );
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    swatch: {
      width: 16,
      height: 16,
      borderRadius: tokens.radius.pill,
    },
    ringed: {
      borderWidth: 3,
    },
    outlined: {
      borderWidth: 1,
      borderColor: tokens.color.textPrimary,
    },
  });
}
