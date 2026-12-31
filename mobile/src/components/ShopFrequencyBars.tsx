import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { UNSELECTED_OPACITY } from './DonutChart';
import { tapPoint } from './tapPoint';
import { pickPart, stackSpans } from '../lib/chartParts';
import { needsOutline } from '../lib/storeColors';
import { noTabStop, ringFlush } from '../theme/focusRing';
import { useMountProgress } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

const STUB = 2;

export type BarBucket = {
  start: Date;
  count: number;
  /** Rank order, rank 0 first; drawn bottom to top. */
  segments: { key: string; color: string; count: number }[];
};

export type BarLabel = string | { line1: string; line2?: string };

/**
 * Stacked shop-count bars (#145, stacked by Store in #215), oldest on the left. Plain Views,
 * no SVG: a bar is a rectangle. Each bar is a column of Store-coloured segments, the
 * most-shopped Store at the bottom, a 2px surface gap between them (1px when the slices would
 * be under 6px each, #287). Bars grow from the
 * baseline on mount (once per mount, see `useMountProgress`). A bucket with no shops is a 2pt
 * stub in the border colour so the axis still reads.
 *
 * Accessibility: without `describe` (the Home tile) the whole chart is decorative and hidden
 * from assistive tech, as the tile speaks the numbers. With `describe` (the pop-up) each
 * column is its own accessible element labelled with that text and its internals hidden.
 * With `onColumnPress` (#216) a column that has shops holds a button ("..., shows these shops
 * in History"); an empty column stays plain. With `onSegmentPress` too (#287), the button is
 * reached through the number and date only: the plot between them is a pointer-only sibling
 * that picks a Store slice and never navigates (the accessible route to a Store is the
 * legend). `selectedKey` fades every other Store. Neither callback does anything without
 * `describe`, so the Home tile stays decorative. Columns touch (the gap is padding inside
 * each) so no tap lands between two.
 */
export function ShopFrequencyBars({
  buckets,
  height,
  labels,
  showCounts = false,
  describe,
  onColumnPress,
  onSegmentPress,
  selectedKey = null,
}: {
  buckets: BarBucket[];
  height: number;
  labels?: BarLabel[];
  showCounts?: boolean;
  describe?: (bucket: BarBucket) => string;
  onColumnPress?: (bucket: BarBucket) => void;
  onSegmentPress?: (segmentKey: string) => void;
  selectedKey?: string | null;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const progress = useMountProgress();
  const max = Math.max(1, ...buckets.map((b) => b.count));

  const hasSecondLine = !!labels?.some((l) => typeof l !== 'string' && l.line2 !== undefined);

  const hidden = {
    accessible: false,
    'aria-hidden': true,
    importantForAccessibility: 'no-hide-descendants' as const,
    accessibilityElementsHidden: true,
  };

  return (
    <View {...(describe ? {} : hidden)} style={describe && onColumnPress ? styles.rowTouching : styles.row}>
      {buckets.map((bucket, i) => {
        const label = labels?.[i];
        // The bar's final height decides the gap, so it does not change as the bar grows.
        const finalHeight = height * (bucket.count / max);
        const gap = finalHeight / bucket.segments.length < 6 ? 1 : 2;
        const barHeight = finalHeight * progress;

        const count = showCounts ? <Text style={styles.count}>{bucket.count}</Text> : null;
        const bar =
          bucket.count > 0 ? (
            <View style={[styles.bar, { height: barHeight }]}>
              {bucket.segments.map((segment, rank) => (
                <View
                  key={segment.key}
                  style={{
                    flex: segment.count,
                    backgroundColor: segment.color,
                    // The surface gap sits above all but the top segment (column-reverse
                    // puts rank 0 at the bottom).
                    marginTop: rank < bucket.segments.length - 1 ? gap : 0,
                    opacity:
                      selectedKey !== null && segment.key !== selectedKey ? UNSELECTED_OPACITY : 1,
                  }}
                >
                  {/* An absolute child, so the outline never changes a segment's height. */}
                  {needsOutline(segment.color, tokens.color) ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.outline,
                        rank === bucket.segments.length - 1 && styles.outlineTop,
                      ]}
                    />
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.stub} />
          );
        const plotStyle = { height, justifyContent: 'flex-end' as const };
        const date =
          label === undefined ? null : (
            // Under History buttons the date area is a full touch target, in empty columns
            // too so all bars share one baseline.
            <View style={describe && onColumnPress ? styles.dateArea : null}>
              <Text style={styles.label}>{typeof label === 'string' ? label : label.line1}</Text>
              {/* When any column has two lines, every column reserves the second one (a
                  non-breaking space) so all bars share one baseline. */}
              {hasSecondLine ? (
                <Text style={styles.label}>
                  {typeof label !== 'string' && label.line2 !== undefined ? label.line2 : ' '}
                </Text>
              ) : null}
            </View>
          );

        const column = (
          <>
            {count}
            <View style={plotStyle}>{bar}</View>
            {date}
          </>
        );

        const hiddenProps = {
          accessible: false,
          'aria-hidden': true,
          importantForAccessibility: 'no-hide-descendants' as const,
          accessibilityElementsHidden: true,
        };

        const hiddenInner = (
          <View {...hiddenProps} style={styles.columnInner}>
            {column}
          </View>
        );

        if (describe && onColumnPress && bucket.count > 0) {
          const press = (event: GestureResponderEvent) => {
            const key = pickPart(
              stackSpans(bucket.segments, barHeight, gap),
              height - tapPoint(event).y,
            );
            if (key !== null) {
              onSegmentPress?.(key);
            }
          };
          // Siblings, not nested: the button fills the column behind everything, and the
          // number and date let taps through to it. The plot takes its own taps.
          return (
            <View key={bucket.start.getTime()} style={[styles.column, styles.columnTouching]}>
              <Pressable
                {...ringFlush}
                accessibilityRole="button"
                accessibilityLabel={`${describe(bucket)}, shows these shops in History`}
                onPress={() => onColumnPress(bucket)}
                style={({ pressed }) => [styles.columnButton, pressed && styles.columnPressed]}
              />
              <View {...hiddenProps} pointerEvents="none" style={styles.aboveButton}>
                {count}
              </View>
              {onSegmentPress ? (
                <Pressable
                  {...noTabStop}
                  aria-hidden
                  onPress={press}
                  style={[plotStyle, styles.aboveButton]}
                >
                  {bar}
                </Pressable>
              ) : (
                <View {...hiddenProps} pointerEvents="none" style={[plotStyle, styles.aboveButton]}>
                  {bar}
                </View>
              )}
              <View {...hiddenProps} pointerEvents="none" style={styles.aboveButton}>
                {date}
              </View>
            </View>
          );
        }

        return describe ? (
          <View
            key={bucket.start.getTime()}
            accessible
            accessibilityRole="image"
            accessibilityLabel={describe(bucket)}
            style={[styles.column, onColumnPress ? styles.columnTouching : null]}
          >
            {hiddenInner}
          </View>
        ) : (
          <View key={bucket.start.getTime()} style={styles.column}>
            {column}
          </View>
        );
      })}
    </View>
  );
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    row: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: tokens.space.xs,
    },
    // Pop-up rows with pressable columns: no gap between columns (the gap is each column's
    // own padding), so every point of the row belongs to some column.
    rowTouching: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 0,
    },
    column: {
      flex: 1,
      alignItems: 'stretch',
      gap: tokens.space.xs,
    },
    columnTouching: {
      paddingHorizontal: tokens.space.xs / 2,
      borderRadius: tokens.radius.sm,
    },
    columnButton: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius: tokens.radius.sm,
    },
    // Keeps the plot on top of the button even while the focus ring lifts the button.
    aboveButton: {
      zIndex: 1,
    },
    dateArea: {
      minHeight: tokens.minTouchTarget,
    },
    columnPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    outline: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderWidth: 1,
      borderColor: tokens.color.textPrimary,
    },
    // Follows the bar's rounded top, which would otherwise clip the outline's corners.
    outlineTop: {
      borderTopLeftRadius: tokens.radius.sm,
      borderTopRightRadius: tokens.radius.sm,
    },
    columnInner: {
      alignItems: 'stretch',
      gap: tokens.space.xs,
    },
    bar: {
      // Segments stack bottom-up (rank 0 at the bottom); the surface shows through the
      // margins as the gap (2px, or 1px for small slices). Rounded top corners clip the top segment.
      flexDirection: 'column-reverse',
      overflow: 'hidden',
      backgroundColor: tokens.color.surface,
      borderTopLeftRadius: tokens.radius.sm,
      borderTopRightRadius: tokens.radius.sm,
    },
    stub: {
      height: STUB,
      backgroundColor: tokens.color.border,
    },
    count: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      fontVariant: ['tabular-nums'],
      textAlign: 'center',
    },
    label: {
      color: tokens.color.textSecondary,
      fontSize: tokens.fontSize.caption,
      textAlign: 'center',
    },
  });
}
