import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CountUp } from './CountUp';
import {
  DonutRing,
  storeColorMap,
  UNSELECTED_OPACITY,
  type DonutSegment,
} from './DonutChart';
import { GraphPopup } from './GraphPopup';
import { ShopFrequencyBars, type BarBucket, type BarLabel } from './ShopFrequencyBars';
import { SecondaryButton } from './ui';
import { toDateParam, type HistoryParams } from '../lib/historyFilter';
import {
  bucketShops,
  MONTHS_SHOWN,
  stackBucket,
  WEEKS_SHOWN,
  type ShopBucket,
  type ShopInput,
} from '../lib/shopFrequency';
import { MAX_NAMED_STORES, needsOutline, OTHER_KEY } from '../lib/storeColors';
import { cardCorners } from '../theme/corners';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

type GraphId = 'where' | 'often';

const CHART_HEIGHT = 88;
const POPUP_BARS_HEIGHT = 120;
const POPUP_RING_SIZE = 160;
const POPUP_RING_STROKE = 22;
const OTHER_NAME = 'Other stores';

/**
 * Home's two graph tiles (#145), side by side: "Where you shop" (shops per Store, a donut)
 * and "How often you shop" (shops per week, stacked bars). Tapping a tile opens its graph in
 * a pop-up card (#215, `GraphPopup`); one is open at a time. The tiles are previews: the
 * Where tile shows only the donut, the How-often tile the 8-week stacked bars.
 *
 * Where pop-up: the ring pinned at the top and one row per Store (colour swatch, full name,
 * shops and share); its footer starts or continues a shop at the selected Store. How-often
 * pop-up: "Last 8 weeks" and "Last 6 months" stacked bars, then a legend; its footer opens
 * History for the selected Store.
 *
 * Tap to highlight (#287): a row, a ring arc or a bar slice selects one Store (or "Other
 * stores"). The others fade, the row says "Selected", and the ring's centre or the pinned line
 * names it. The same tap clears, another moves, and nothing is selected when a pop-up opens.
 *
 * Colour: one map for everything (`storeColorMap`, the donut's rule). The top 5 Stores by
 * lifetime shops keep their chain colour (or an accent tint by rank); every other Store is
 * the neutral "Other stores" colour, one segment per bar and one legend row.
 *
 * Motion: the tiles' charts and numbers animate on mount; a pop-up's chart mounts when it
 * opens, so it plays once per opening. Nothing moves under Reduce Motion (see
 * `useMountProgress`). Windows: weeks start Monday in local time, the last 8 weeks and the
 * last 6 months; older shops are left out of the bars but still counted in the donut.
 * Bucketing is DST-safe (see `bucketShops`).
 *
 * History tap-through (#216, #287): in the How-often pop-up the number or date of a bar column
 * opens History filtered to that week or month, and "See in History" opens the selected Store
 * over all time ("Other stores": every Store outside the top 5). Bar slices only highlight.
 * The pop-up closes first, and a guard keeps one tap to one navigation or shop start. Columns,
 * slices and ring arcs can be under the touch size (exception in docs/conventions.md).
 *
 * Existing data only: shop counts per Store and completion times. Category and spending
 * graphs are out of spec (see CHANGE-LOG.md).
 */
export function HomeGraphs({
  segments,
  shops: shopList,
  onStorePress,
  onShowHistory,
}: {
  segments: DonutSegment[];
  shops: ShopInput[];
  onStorePress: (locationId: string) => void;
  onShowHistory: (params: HistoryParams) => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const [open, setOpen] = useState<GraphId | null>(null);
  // A Store id or OTHER_KEY. Cleared when a pop-up opens, not when it closes, so colours do
  // not flash back during the fade.
  const [selected, setSelected] = useState<string | null>(null);
  const openPopup = (id: GraphId) => {
    setSelected(null);
    setOpen(id);
  };
  const toggle = (key: string) => setSelected((current) => (current === key ? null : key));

  const colors = useMemo(() => storeColorMap(segments, tokens), [segments, tokens]);
  const nameById = useMemo(() => new Map(segments.map((s) => [s.key, s.label])), [segments]);
  const rankById = useMemo(() => new Map(colors.ranked.map((r) => [r.key, r])), [colors]);

  const colorFor = useMemo(
    () => (locationId: string) => {
      const entry = rankById.get(locationId);
      return entry?.named
        ? { key: locationId, color: entry.color, rank: entry.rank }
        : { key: OTHER_KEY, color: colors.otherColor, rank: MAX_NAMED_STORES };
    },
    [rankById, colors.otherColor],
  );

  const weeks = useMemo(() => bucketShops(shopList, new Date(), 'week', WEEKS_SHOWN), [shopList]);
  const months = useMemo(() => bucketShops(shopList, new Date(), 'month', MONTHS_SHOWN), [shopList]);
  const weekBars = useMemo<BarBucket[]>(
    () => weeks.map((b) => ({ start: b.start, count: b.count, segments: stackBucket(b, colorFor) })),
    [weeks, colorFor],
  );
  const monthBars = useMemo<BarBucket[]>(
    () => months.map((b) => ({ start: b.start, count: b.count, segments: stackBucket(b, colorFor) })),
    [months, colorFor],
  );

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const top = segments.reduce<DonutSegment | null>(
    (best, s) => (best === null || s.value > best.value ? s : best),
    null,
  );
  const weeksTotal = weeks.reduce((sum, b) => sum + b.count, 0);

  const whereLabel = `Where you shop, ${shopsText(total)}${top ? `, most at ${top.label}` : ''}, opens details`;
  const oftenLabel = `How often you shop, ${shopsText(weeksTotal)} in the last ${WEEKS_SHOWN} weeks, opens details`;

  // Where rows: every Store with a shop, in colour-map order (most shops first).
  const whereRows = colors.ranked.flatMap((entry) => {
    const segment = segments.find((s) => s.key === entry.key);
    return segment && segment.value > 0 ? [{ segment, color: entry.color }] : [];
  });

  // Day-of-month of each Monday, with the short month on the first column and wherever the
  // month changes.
  const weekLabels = useMemo<BarLabel[]>(
    () =>
      weeks.map((b, i) => {
        const day = String(b.start.getDate());
        const changed = i === 0 || weeks[i - 1].start.getMonth() !== b.start.getMonth();
        return changed
          ? { line1: day, line2: b.start.toLocaleDateString(undefined, { month: 'short' }) }
          : day;
      }),
    [weeks],
  );
  const monthLabels = useMemo<BarLabel[]>(
    () => months.map((b) => b.start.toLocaleDateString(undefined, { month: 'short' })),
    [months],
  );

  // Screen-reader text for one bar: its period, then the shops per Store.
  const describeFor = (buckets: ShopBucket[], head: (bucket: ShopBucket) => string) => {
    return (bar: BarBucket) => {
      const bucket = buckets.find((b) => b.start.getTime() === bar.start.getTime());
      if (!bucket) {
        return '';
      }
      if (bucket.count === 0) {
        return `${head(bucket)}: no shops`;
      }
      const parts = Object.entries(bucket.byLocation)
        .sort(
          ([a, ac], [b, bc]) =>
            bc - ac || (nameById.get(a) ?? '').localeCompare(nameById.get(b) ?? ''),
        )
        .map(([id, count]) => `${count} at ${nameById.get(id) ?? 'a store'}`);
      return `${head(bucket)}: ${shopsText(bucket.count)}, ${parts.join(', ')}`;
    };
  };

  // Legend: Stores with a shop in the 6-month window, rank order, plus "Other stores" if a
  // tail Store appears.
  const legendIds = new Set<string>();
  for (const b of months) {
    for (const id of Object.keys(b.byLocation)) {
      legendIds.add(id);
    }
  }
  const legendRows = colors.ranked.filter((r) => r.named && legendIds.has(r.key));
  const legendHasOther = [...legendIds].some((id) => !rankById.get(id)?.named);

  // What each pop-up treats as selected: a key it has nothing to show for counts as none.
  const isTail = (id: string) => !rankById.get(id)?.named;
  const whereSelected =
    selected !== null &&
    (whereRows.some((r) => r.segment.key === selected) ||
      (selected === OTHER_KEY && colors.ranked.some((r) => !r.named)))
      ? selected
      : null;
  const oftenSelected =
    selected !== null &&
    (legendRows.some((r) => r.key === selected) || (selected === OTHER_KEY && legendHasOther))
      ? selected
      : null;
  const nameOf = (key: string) =>
    key === OTHER_KEY ? OTHER_NAME : (nameById.get(key) ?? 'a store');
  // The one Store a shop can start at; "Other stores" is several.
  const startId = whereSelected === OTHER_KEY ? null : whereSelected;
  const selectedShops = segments
    .filter((s) => (whereSelected === OTHER_KEY ? isTail(s.key) : s.key === whereSelected))
    .reduce((sum, s) => sum + s.value, 0);

  // One tap, one navigation: set before closing the pop-up, cleared when a pop-up opens again.
  const navigatingRef = useRef(false);
  useEffect(() => {
    if (open !== null) {
      navigatingRef.current = false;
    }
  }, [open]);

  const showHistory = (params: HistoryParams) => {
    if (navigatingRef.current) {
      return;
    }
    navigatingRef.current = true;
    setOpen(null);
    onShowHistory(params);
  };

  // Every Store that is not one of the top 5, for the "Other stores" slice and legend row.
  const tailIds = (ids: Iterable<string>) => [...new Set(ids)].filter((id) => !rankById.get(id)?.named);
  const storesParam = (ids: string[]) => (ids.length > 0 ? { stores: ids.join(',') } : {});

  const columnPressFor = (unit: 'week' | 'month') => ({
    onColumnPress: (bar: BarBucket) => showHistory({ period: unit, start: toDateParam(bar.start) }),
    onSegmentPress: toggle,
    selectedKey: oftenSelected,
  });

  const seeInHistory = (key: string) =>
    showHistory(
      key === OTHER_KEY
        ? storesParam(tailIds(shopList.map((shop) => shop.locationId)))
        : { stores: key },
    );

  const select = (locationId: string) => {
    if (navigatingRef.current) {
      return;
    }
    navigatingRef.current = true;
    setOpen(null);
    onStorePress(locationId);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.tiles}>
        <GraphTile
          title="Where you shop"
          accessibilityLabel={whereLabel}
          onPress={() => openPopup('where')}
          chart={<DonutRing segments={segments} size={CHART_HEIGHT} stroke={14} />}
          figure={
            <>
              <CountUp value={total} style={styles.figureNumber} />
              <Text style={styles.figureUnit}>{total === 1 ? 'shop' : 'shops'}</Text>
            </>
          }
        />
        <GraphTile
          title="How often you shop"
          accessibilityLabel={oftenLabel}
          onPress={() => openPopup('often')}
          chart={<ShopFrequencyBars buckets={weekBars} height={CHART_HEIGHT} />}
          figure={
            <>
              <CountUp value={weeksTotal} style={styles.figureNumber} />
              <Text style={styles.figureUnit}>
                {`${weeksTotal === 1 ? 'shop' : 'shops'} in ${WEEKS_SHOWN} weeks`}
              </Text>
            </>
          }
        />
      </View>

      <GraphPopup
        visible={open === 'where'}
        title="Where you shop"
        onClose={() => setOpen(null)}
        pinned={
          <View style={styles.popupRing}>
            <DonutRing
              segments={segments}
              size={POPUP_RING_SIZE}
              stroke={POPUP_RING_STROKE}
              // A Store outside the top 5 has no arc of its own: the grey one stands for it.
              selectedKey={
                whereSelected === null ? null : isTail(whereSelected) ? OTHER_KEY : whereSelected
              }
              onPartPress={toggle}
              centre={
                // Stays mounted while its text changes, so the change is announced.
                <View aria-live="polite" style={styles.centre}>
                  {whereSelected === null ? (
                    <>
                      <Text style={styles.centreText}>All stores</Text>
                      <Text style={styles.centreText}>{shopsText(total)}</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.centreSelected}>Selected</Text>
                      <Text style={styles.centreText}>{nameOf(whereSelected)}</Text>
                      <Text style={styles.centreText}>{`${selectedShops} of ${total}`}</Text>
                    </>
                  )}
                </View>
              }
            />
          </View>
        }
        footer={
          <>
            {whereSelected === OTHER_KEY ? (
              <Text style={styles.caption}>Pick one store below</Text>
            ) : null}
            <SecondaryButton
              label="Start shopping here"
              accessibilityLabel={
                startId === null ? undefined : `Start shopping here, ${nameOf(startId)}`
              }
              disabled={startId === null}
              onPress={() => {
                if (startId !== null) {
                  select(startId);
                }
              }}
            />
          </>
        }
      >
        {whereRows.map(({ segment, color }) => {
          const percent = total > 0 ? Math.round((segment.value / total) * 100) : 0;
          const count = shopsText(segment.value);
          const isSelected =
            whereSelected === segment.key || (whereSelected === OTHER_KEY && isTail(segment.key));
          return (
            <Pressable
              key={segment.key}
              accessibilityRole="button"
              accessibilityLabel={`${segment.label}, ${count}, ${percent}%`}
              {...pressedState(isSelected)}
              onPress={() => toggle(segment.key)}
              style={({ pressed }) => [
                styles.storeRow,
                isSelected && styles.rowSelected,
                pressed ? styles.storeRowPressed : null,
              ]}
            >
              <StoreSwatch color={color} faded={whereSelected !== null && !isSelected} />
              <View style={styles.storeNameColumn}>
                <Text style={styles.storeName}>{segment.label}</Text>
                {isSelected ? <Text style={styles.selectedWord}>Selected</Text> : null}
              </View>
              <Text
                style={[styles.storeCaption, isSelected && styles.captionSelected]}
              >{`${count} · ${percent}%`}</Text>
            </Pressable>
          );
        })}
      </GraphPopup>

      <GraphPopup
        visible={open === 'often'}
        title="How often you shop"
        onClose={() => setOpen(null)}
        pinned={
          <Text aria-live="polite" style={styles.pinnedLine}>
            {oftenSelected === null
              ? 'Tap a store to pick it out. Tap a number or date to see those shops in History.'
              : `Selected: ${nameOf(oftenSelected)}. ${
                  oftenSelected === OTHER_KEY ? 'The rest are faded.' : 'Other stores are faded.'
                }`}
          </Text>
        }
        footer={
          <SecondaryButton
            label="See in History"
            accessibilityLabel={
              oftenSelected === null ? undefined : `See in History, ${nameOf(oftenSelected)}`
            }
            disabled={oftenSelected === null}
            onPress={() => {
              if (oftenSelected !== null) {
                seeInHistory(oftenSelected);
              }
            }}
          />
        }
      >
        <Text style={styles.caption}>{`Last ${WEEKS_SHOWN} weeks`}</Text>
        <ShopFrequencyBars
          buckets={weekBars}
          height={POPUP_BARS_HEIGHT}
          showCounts
          labels={weekLabels}
          describe={describeFor(weeks, describeWeek)}
          {...columnPressFor('week')}
        />
        <Text style={styles.caption}>{`Last ${MONTHS_SHOWN} months`}</Text>
        <ShopFrequencyBars
          buckets={monthBars}
          height={POPUP_BARS_HEIGHT}
          showCounts
          labels={monthLabels}
          describe={describeFor(months, describeMonth)}
          {...columnPressFor('month')}
        />
        <View style={styles.legend}>
          {legendRows.map((entry) => (
            <LegendRow
              key={entry.key}
              name={nameOf(entry.key)}
              color={entry.color}
              selected={oftenSelected === entry.key}
              faded={oftenSelected !== null && oftenSelected !== entry.key}
              onPress={() => toggle(entry.key)}
            />
          ))}
          {legendHasOther ? (
            <LegendRow
              name={OTHER_NAME}
              color={colors.otherColor}
              selected={oftenSelected === OTHER_KEY}
              faded={oftenSelected !== null && oftenSelected !== OTHER_KEY}
              onPress={() => toggle(OTHER_KEY)}
            />
          ) : null}
        </View>
      </GraphPopup>
    </View>
  );
}

function shopsText(count: number): string {
  return `${count} ${count === 1 ? 'shop' : 'shops'}`;
}

function describeWeek(bucket: ShopBucket): string {
  return `Week of ${bucket.start.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`;
}

function describeMonth(bucket: ShopBucket): string {
  return bucket.start.toLocaleDateString(undefined, { month: 'long' });
}

/** `aria-pressed` for a row that toggles; React Native's types do not list it. */
function pressedState(pressed: boolean): object {
  return { 'aria-pressed': pressed };
}

/** A legend entry: a tap selects that Store (#287). 44pt tall. */
function LegendRow({
  name,
  color,
  selected,
  faded,
  onPress,
}: {
  name: string;
  color: string;
  selected: boolean;
  faded: boolean;
  onPress: () => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      {...pressedState(selected)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.legendRow,
        selected && styles.rowSelected,
        pressed ? styles.storeRowPressed : null,
      ]}
    >
      <StoreSwatch color={color} faded={faded} />
      <Text style={styles.legendName}>{name}</Text>
      {selected ? <Text style={styles.selectedWord}>Selected</Text> : null}
    </Pressable>
  );
}

/** A Store's colour square, outlined when the colour is too pale for the theme (#287). */
function StoreSwatch({ color, faded = false }: { color: string; faded?: boolean }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View
      style={[
        styles.swatch,
        { backgroundColor: color },
        needsOutline(color, tokens.color) && styles.swatchOutlined,
        faded && styles.swatchFaded,
      ]}
    />
  );
}

function GraphTile({
  title,
  accessibilityLabel,
  onPress,
  chart,
  figure,
}: {
  title: string;
  accessibilityLabel: string;
  onPress: () => void;
  chart: ReactNode;
  figure: ReactNode;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed ? styles.storeRowPressed : null]}
    >
      <View style={styles.titleRow}>
        <Text style={styles.tileTitle} numberOfLines={2}>
          {title}
        </Text>
      </View>
      <View style={styles.chartArea}>{chart}</View>
      <View style={styles.figureRow}>{figure}</View>
    </Pressable>
  );
}

function createStyles(tokens: Tokens) {
  const TITLE_LINE_HEIGHT = Math.round(tokens.fontSize.caption * 1.3);
  return StyleSheet.create({
    // The pop-up's pinned slot fills the card (#229), so the ring centres itself.
    popupRing: {
      alignItems: 'center',
    },
    wrap: {
      gap: tokens.space.sm,
    },
    tiles: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: tokens.space.sm,
    },
    tile: {
      flex: 1,
      flexBasis: 0,
      backgroundColor: tokens.color.surface,
      ...cardCorners(tokens.radius.lg),
      // Kept (transparent) so the tile's size is unchanged from when it had an open border.
      borderWidth: 2,
      borderColor: 'transparent',
      padding: tokens.space.md,
      gap: tokens.space.sm,
      ...tokens.elevation.card,
    },
    titleRow: {
      // Two title lines tall, so a one-line title does not lift its chart above its neighbour's.
      minHeight: TITLE_LINE_HEIGHT * 2,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: tokens.space.xs,
    },
    tileTitle: {
      flex: 1,
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      lineHeight: TITLE_LINE_HEIGHT,
    },
    chartArea: {
      height: CHART_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    figureRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      flexWrap: 'wrap',
      gap: tokens.space.xs,
      marginTop: 'auto',
    },
    figureNumber: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.title,
      fontWeight: '700',
    },
    figureUnit: {
      color: tokens.color.textSecondary,
      fontSize: tokens.fontSize.caption,
    },
    caption: {
      color: tokens.color.textSecondary,
      fontSize: tokens.fontSize.caption,
    },
    storeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.sm,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.sm,
      paddingVertical: tokens.space.xs,
      borderRadius: tokens.radius.md,
    },
    storeRowPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    swatch: {
      width: 14,
      height: 14,
      borderRadius: tokens.radius.sm,
    },
    swatchOutlined: {
      borderWidth: 1,
      borderColor: tokens.color.textPrimary,
    },
    swatchFaded: {
      opacity: UNSELECTED_OPACITY,
    },
    rowSelected: {
      backgroundColor: tokens.color.accentWash,
    },
    selectedWord: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
      fontWeight: '700',
    },
    captionSelected: {
      color: tokens.color.textPrimary,
    },
    // Fits the hole of the pop-up ring (116 across).
    centre: {
      width: 104,
      alignItems: 'center',
    },
    centreText: {
      alignSelf: 'stretch',
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
      textAlign: 'center',
    },
    centreSelected: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
      fontWeight: '700',
    },
    // Room for two lines, so selecting does not move the charts.
    pinnedLine: {
      color: tokens.color.textSecondary,
      fontSize: tokens.fontSize.caption,
      lineHeight: TITLE_LINE_HEIGHT,
      minHeight: TITLE_LINE_HEIGHT * 2,
    },
    storeNameColumn: {
      flex: 1,
    },
    storeName: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.body,
    },
    storeCaption: {
      color: tokens.color.textSecondary,
      fontSize: tokens.fontSize.caption,
      fontVariant: ['tabular-nums'],
    },
    legend: {
      gap: tokens.space.xs,
    },
    legendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.sm,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.sm,
      borderRadius: tokens.radius.md,
    },
    legendName: {
      flex: 1,
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.caption,
    },
  });
}
