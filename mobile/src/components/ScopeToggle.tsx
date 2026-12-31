import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PERSONAL_SEGMENT_LABEL, sharedSegmentLabel } from '../lib/listScreenActions';
import { ringInner } from '../theme/focusRing';
import { pressFill, pressScale, useReduceMotion } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';
import { HouseGlyph, PersonGlyph } from './ScopeIcon';

/**
 * The list screen's scope switch (#245 slice 3c): a two-segment pill with the person
 * (personal) on the left and the house (shared) on the right, replacing the Share circle.
 * It is one-way: the house side of a personal list asks to share (the caller opens the
 * tick and X confirm), the person side of a shared list explains it cannot go back. The
 * caller decides what each press does; this component only draws the state and reports
 * taps.
 *
 * A radio group of two radios. Each segment's hit box is at least 44 x 44; the pill inside
 * is drawn `control.pillHeight` tall. The selected segment is `accentWash` with an accent
 * glyph; the other is `surfaceSunken` with a `textSecondary` glyph. The inert selected
 * segment reads "selected" to VoiceOver, not "disabled". Press feedback comes only from
 * `motion.ts`.
 */
export function ScopeToggle({
  shared,
  householdName,
  disabled,
  onPressShared,
  onPressPersonal,
}: {
  shared: boolean;
  householdName: string | null;
  disabled: boolean;
  onPressShared: () => void;
  onPressPersonal: () => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="List scope" style={styles.track}>
      <Segment
        label={PERSONAL_SEGMENT_LABEL}
        selected={!shared}
        disabled={disabled}
        side="left"
        onPress={onPressPersonal}
      />
      <Segment
        label={sharedSegmentLabel(householdName)}
        selected={shared}
        disabled={disabled}
        side="right"
        onPress={onPressShared}
      />
    </View>
  );
}

function Segment({
  label,
  selected,
  disabled,
  side,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled: boolean;
  side: 'left' | 'right';
  onPress: () => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      aria-checked={selected}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.target,
        pressScale(pressed, reduceMotion),
        disabled && styles.inactive,
      ]}
    >
      {({ pressed }) => {
        const glyphColor = pressed
          ? tokens.color.accentContrast
          : selected
            ? tokens.color.accent
            : tokens.color.textSecondary;

        return (
          <View
            style={[
              styles.segment,
              side === 'left' ? styles.segmentLeft : styles.segmentRight,
              selected && styles.segmentSelected,
              pressed && styles.segmentPressed,
              pressFill(pressed, reduceMotion),
            ]}
          >
            {side === 'left' ? (
              <PersonGlyph color={glyphColor} size={GLYPH} />
            ) : (
              <HouseGlyph color={glyphColor} size={GLYPH} />
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

const GLYPH = 20;
const SEGMENT_WIDTH = 52;

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    track: {
      flexDirection: 'row',
      alignSelf: 'flex-start',
    },
    target: {
      minHeight: tokens.minTouchTarget,
      minWidth: SEGMENT_WIDTH,
      justifyContent: 'center',
    },
    segment: {
      minHeight: tokens.control.pillHeight,
      width: SEGMENT_WIDTH,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surfaceSunken,
    },
    segmentLeft: {
      borderTopLeftRadius: tokens.radius.pill,
      borderBottomLeftRadius: tokens.radius.pill,
    },
    segmentRight: {
      borderTopRightRadius: tokens.radius.pill,
      borderBottomRightRadius: tokens.radius.pill,
    },
    segmentSelected: {
      backgroundColor: tokens.color.accentWash,
      borderColor: tokens.color.accent,
    },
    segmentPressed: {
      backgroundColor: tokens.color.accent,
      borderColor: tokens.color.accent,
    },
    inactive: {
      opacity: 0.5,
    },
  });
}
