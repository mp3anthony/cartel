import { useMemo, type ReactNode } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { tapPoint } from './tapPoint';
import { arcSpan, pickPart, ringArcPath } from '../lib/chartParts';
import { useMountProgress } from '../theme/motion';
import { chainColor, type Chain } from '../theme/chainColors';
import { noTabStop } from '../theme/focusRing';
import { assignStoreColors, needsOutline, OTHER_KEY } from '../lib/storeColors';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

export type DonutSegment = {
  key: string;
  label: string;
  value: number;
  chain: Chain | null;
};

/**
 * The Dashboard's (#22) store-frequency ring: arcs by share of shops. The rows that name the
 * Stores and act on them live in `HomeGraphs`; this file draws the ring only.
 *
 * Colour is the one real constraint. `tokens.ts` locks the app to a single accent, so a Store
 * with no recognised chain is that accent at falling strength, not a new colour. A Store whose
 * chain is known wears the chain's brand colour (#51, `chainColors.ts`), and everything past
 * the top `MAX_SEGMENTS` shares one neutral "Other stores" arc. The assignment lives in
 * `lib/storeColors.ts` (#215) so the pop-up rows and the bars share it.
 *
 * #287 replaced the dashed circles with filled shapes so the gaps have parallel sides, added
 * tap to highlight, and kept colour alone (no patterns) until a part is tapped (owner's
 * choice).
 */
const MAX_SEGMENTS = 5;
/** How far outside the band a tap still counts. */
const TAP_SLACK = 11;
export const UNSELECTED_OPACITY = 0.2;

const tapArea = {
  position: 'absolute' as const,
  top: -TAP_SLACK,
  right: -TAP_SLACK,
  bottom: -TAP_SLACK,
  left: -TAP_SLACK,
};

const centreArea = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};

/**
 * The ring (#145: small on the Home tile, 160 in the pop-up). Gaps separate the arcs (#287).
 * The arcs sweep round from 12 o'clock on mount, once per mount (`useMountProgress`).
 *
 * With `onPartPress` (the pop-up) a tap on an arc picks it, `selectedKey` fades the others and
 * `centre` is drawn in the hole. Without it (the tile, already a button) there is neither.
 *
 * The drawing and its tap area are pointer-only and hidden from assistive tech: the rows
 * beside it are the accessible route, and whoever renders it speaks the numbers.
 */
export function DonutRing({
  segments,
  size,
  stroke,
  selectedKey = null,
  onPartPress,
  centre,
}: {
  segments: DonutSegment[];
  size: number;
  stroke: number;
  selectedKey?: string | null;
  onPartPress?: (key: string) => void;
  centre?: ReactNode;
}) {
  const tokens = useTheme();
  const progress = useMountProgress();
  const { arcs, total } = useMemo(() => buildArcs(segments, tokens), [segments, tokens]);

  if (total === 0) {
    return null;
  }

  const gap = size >= 160 ? 3 : 2;
  let turned = 0;
  const placed = arcs.map((arc) => {
    const start = turned;
    turned += arc.fraction;
    return { ...arc, start, end: turned };
  });

  const press = (event: GestureResponderEvent) => {
    // From the centre of the tap area, which is centred on the ring.
    const { x, y } = tapPoint(event);
    const dx = x - (size / 2 + TAP_SLACK);
    const dy = y - (size / 2 + TAP_SLACK);
    const distance = Math.hypot(dx, dy);
    if (distance > size / 2 + TAP_SLACK || distance < size / 2 - stroke - TAP_SLACK) {
      return;
    }
    const circumference = Math.PI * (size - stroke);
    const parts = placed
      .filter((arc) => arc.fraction > 0)
      .map((arc) => {
        const span = arcSpan(arc.start, arc.end, circumference, gap);
        return { key: arc.key, start: span.from, end: span.to };
      });
    // Clockwise from 12 o'clock; `pickPart` wraps a negative angle round.
    const turn = Math.atan2(dx, -dy) / (2 * Math.PI);
    const key = pickPart(parts, turn * circumference, { wrap: circumference });
    if (key !== null) {
      onPartPress?.(key);
    }
  };

  return (
    <View style={{ width: size, height: size }}>
      <View
        accessible={false}
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Svg width={size} height={size}>
          {placed.map((arc) => {
            // A pale colour gets a 1px line all round its arc, drawn inside the shape.
            const outlined = needsOutline(arc.color, tokens.color);
            const path = ringArcPath({
              size,
              stroke,
              start: arc.start,
              end: arc.end,
              progress,
              gap,
              inset: outlined ? 0.5 : 0,
            });
            if (path === null) {
              return null;
            }
            return (
              <Path
                key={arc.key}
                d={path}
                fill={arc.color}
                fillRule="evenodd"
                stroke={outlined ? tokens.color.textPrimary : 'none'}
                strokeWidth={outlined ? 1 : 0}
                opacity={selectedKey !== null && arc.key !== selectedKey ? UNSELECTED_OPACITY : 1}
              />
            );
          })}
        </Svg>
        {onPartPress ? (
          <Pressable {...noTabStop} aria-hidden onPress={press} style={tapArea} />
        ) : null}
      </View>
      {onPartPress ? (
        <View pointerEvents="none" style={centreArea}>
          {centre}
        </View>
      ) : null}
    </View>
  );
}

type Arc = {
  key: string;
  label: string;
  fraction: number;
  color: string;
};

/**
 * The one colour map for a set of Store segments (#215): the donut ring, the pop-up rows, the
 * stacked bars and the legend all read this, so a Store is the same colour everywhere.
 * `ranked` is sorted most shops first; `otherColor` is the shared tail colour.
 */
export function storeColorMap(segments: DonutSegment[], tokens: Tokens) {
  return assignStoreColors(
    segments.map((s) => ({ key: s.key, value: s.value, chainHex: chainColor(s.chain) })),
    tokens.color,
    MAX_SEGMENTS,
  );
}

function buildArcs(
  segments: DonutSegment[],
  tokens: Tokens,
): { arcs: Arc[]; total: number } {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) {
    return { arcs: [], total: 0 };
  }

  const { ranked, otherColor } = storeColorMap(segments, tokens);
  const byKey = new Map(segments.map((s) => [s.key, s]));

  const arcs: Arc[] = [];
  let restTotal = 0;
  for (const entry of ranked) {
    const segment = byKey.get(entry.key)!;
    if (entry.named) {
      arcs.push({
        key: segment.key,
        label: segment.label,
        fraction: segment.value / total,
        color: entry.color,
      });
    } else {
      restTotal += segment.value;
    }
  }

  if (restTotal > 0 || ranked.some((r) => !r.named)) {
    arcs.push({
      key: OTHER_KEY,
      label: 'Other stores',
      fraction: restTotal / total,
      color: otherColor,
    });
  }

  return { arcs, total };
}
