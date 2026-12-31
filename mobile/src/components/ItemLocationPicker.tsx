import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { foldItemName } from '../lib/itemName';
import {
  isSameAsCurrent,
  nudgeAisle,
  parseAisleDraft,
  pickerChips,
  saveAisleLabel,
} from '../lib/itemLocationPicker';
import {
  aisleLabel,
  LAYOUT_ORDER_SEQUENCE,
  MAX_AISLE,
  parseLayoutLabel,
} from '../lib/layoutOrder';
import { lockedField } from '../theme/lockedField';
import { pressScale, useReduceMotion } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';
import { CheckIcon } from './RowIcons';
import { Chip, ConfirmActions, IconButton } from './ui';

const parse = (label: string | null) => parseLayoutLabel(label, foldItemName);

/**
 * The Item location picker (#154), shown in a `CompactItemRow`'s `editor` slot wherever an
 * Item location is set: Shopping Mode, the list screen's Location pin and the Item
 * catalog's edit. Locations are picked, never typed: one chip per entry of the Layout order
 * sequence, and "Aisle" reveals a number control that saves "Aisle 22" (the Store's
 * already-used aisle numbers show as quick chips). There is no "Other"; a missing entry is
 * reported through `onReportMissing` ("Missing one? Tell us").
 *
 * The rules (which chip is current, the aisle control, the no-op check) live in
 * `lib/itemLocationPicker.ts`. The current chip carries a check as well as the wash,
 * so it is never colour alone. Chips are plain buttons: no radio, checked, selected or busy
 * states, which react-native-web 0.21 does not map (docs/lessons.md). Accent fill is on
 * press only, never on focus. Nothing here autofocuses, so opening the picker never raises
 * the keyboard; the number field only takes it when tapped.
 *
 * The bottom row holds "Missing one? Tell us" (left) and the shared X and tick pair
 * (#245, right). The X always cancels. The tick saves the aisle number and is dimmed until
 * the aisle panel is open and holds a valid number; chips save on tap, so they need no tick.
 */
export function ItemLocationPicker({
  itemName,
  currentLabel,
  usedAisles,
  onPick,
  onCancel,
  onReportMissing,
  busy = false,
}: {
  itemName: string;
  /** The item's stored Item location at this Store, or null if it has none yet. */
  currentLabel: string | null;
  /** The Store's aisle numbers already in use, ascending (`usedAisleNumbers`). */
  usedAisles: readonly number[];
  /** Called with the chosen label, never for the one the item already has. */
  onPick: (label: string) => void;
  onCancel: () => void;
  onReportMissing: () => void;
  busy?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  const chips = useMemo(
    () => pickerChips(currentLabel, parse, LAYOUT_ORDER_SEQUENCE),
    [currentLabel],
  );
  const currentPlace = useMemo(() => parse(currentLabel), [currentLabel]);
  const currentAisle = currentPlace.kind === 'aisle' ? currentPlace.aisle : null;

  const [aisleOpen, setAisleOpen] = useState(false);
  const [draft, setDraft] = useState(currentAisle === null ? '' : String(currentAisle));
  const aisle = parseAisleDraft(draft, MAX_AISLE);

  function choose(label: string) {
    if (busy) return;
    if (isSameAsCurrent(label, currentLabel)) {
      onCancel();
      return;
    }
    onPick(label);
  }

  function openAisles() {
    setAisleOpen((open) => !open);
  }

  const caption =
    currentLabel === null
      ? `Item location for ${itemName}`
      : `New item location for ${itemName} · now ${currentLabel}`;

  return (
    <View role="group" accessibilityLabel={`Item location for ${itemName}`} style={styles.picker}>
      <Text numberOfLines={2} style={styles.caption}>
        {caption}
      </Text>

      <View style={styles.chips}>
        {chips.map((chip) =>
          chip.kind === 'area' ? (
            <PickerChip
              key={chip.label}
              label={chip.label}
              current={chip.isCurrent}
              disabled={busy}
              onPress={() => choose(chip.label)}
            />
          ) : (
            <PickerChip
              key="aisles"
              label={chip.isCurrent && currentAisle !== null ? aisleLabel(currentAisle) : 'Aisle'}
              current={chip.isCurrent}
              expanded={aisleOpen}
              disabled={busy}
              onPress={openAisles}
            />
          ),
        )}
      </View>

      {aisleOpen ? (
        <View style={styles.aislePanel}>
          <View style={styles.aisleControl}>
            <IconButton
              glyph="−"
              accessibilityLabel="Lower aisle number"
              onPress={() => setDraft(String(nudgeAisle(aisle, -1, MAX_AISLE)))}
              disabled={busy || aisle === null || aisle <= 1}
            />
            <TextInput
              accessibilityLabel="Aisle number"
              placeholder="No."
              placeholderTextColor={tokens.color.textSecondary}
              value={draft}
              onChangeText={(text) => setDraft(text.replace(/\D/g, ''))}
              inputMode="numeric"
              keyboardType="number-pad"
              maxLength={3}
              editable={!busy}
              onSubmitEditing={() => {
                if (aisle !== null) choose(aisleLabel(aisle));
              }}
              returnKeyType="done"
              blurOnSubmit={false}
              submitBehavior="submit"
              style={[styles.aisleInput, busy && lockedField(tokens)]}
            />
            <IconButton
              glyph="+"
              accessibilityLabel="Higher aisle number"
              onPress={() => setDraft(String(nudgeAisle(aisle, 1, MAX_AISLE)))}
              disabled={busy || (aisle !== null && aisle >= MAX_AISLE)}
            />
          </View>

          {usedAisles.length > 0 ? (
            <View style={styles.usedAisles}>
              <Text style={styles.usedCaption}>Aisles used at this store</Text>
              <View style={styles.chips}>
                {usedAisles.map((n) => (
                  <PickerChip
                    key={n}
                    label={aisleLabel(n)}
                    current={currentAisle === n}
                    disabled={busy}
                    onPress={() => choose(aisleLabel(n))}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.bottomRow}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Missing one? Tell us"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onReportMissing}
          style={({ pressed }) => [
            styles.missingLink,
            pressed && styles.missingLinkPressed,
            pressScale(pressed, reduceMotion),
            busy && styles.inactive,
          ]}
        >
          {({ pressed }) => (
            <Text style={[styles.missingLabel, pressed && styles.missingLabelPressed]}>
              Missing one? Tell us
            </Text>
          )}
        </Pressable>
        <ConfirmActions
          confirmLabel={saveAisleLabel(aisleOpen && aisle !== null ? aisleLabel(aisle) : null)}
          onConfirm={() => {
            if (aisleOpen && aisle !== null) choose(aisleLabel(aisle));
          }}
          onCancel={onCancel}
          busy={busy}
          confirmDisabled={!aisleOpen || aisle === null}
        />
      </View>
    </View>
  );
}

/**
 * One picker chip: the shared `Chip`, with a check when it is the current one (never colour
 * alone). `expanded` is set only on the Aisles chip, which opens the number control.
 */
function PickerChip({
  label,
  current,
  expanded,
  disabled,
  onPress,
}: {
  label: string;
  current: boolean;
  expanded?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Chip
      label={label}
      accessibilityLabel={current ? `${label}, current` : label}
      selected={current}
      expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      leading={current ? (color) => <CheckIcon color={color} /> : undefined}
    />
  );
}

const CAPTION_LINE_HEIGHT = 19.5;

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    picker: {
      flex: 1,
      gap: tokens.space.xs,
    },
    caption: {
      minWidth: 0,
      fontSize: tokens.fontSize.caption,
      lineHeight: CAPTION_LINE_HEIGHT,
      color: tokens.color.textSecondary,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: tokens.space.sm,
      rowGap: 0,
    },
    inactive: {
      opacity: 0.5,
    },
    aislePanel: {
      gap: tokens.space.xs,
    },
    aisleControl: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: tokens.space.xs,
    },
    aisleInput: {
      width: 72,
      minHeight: tokens.minTouchTarget,
      textAlign: 'center',
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.md,
      borderWidth: 1,
      borderColor: tokens.color.border,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    usedAisles: {
      gap: 0,
    },
    usedCaption: {
      fontSize: tokens.fontSize.caption,
      lineHeight: CAPTION_LINE_HEIGHT,
      color: tokens.color.textSecondary,
    },
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    // A real 44pt box (hitSlop does nothing on react-native-web), beside the 44pt pair.
    missingLink: {
      flexShrink: 1,
      minWidth: 0,
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
      paddingHorizontal: tokens.space.sm,
      borderRadius: tokens.radius.sm,
    },
    missingLinkPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    missingLabel: {
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      color: tokens.color.accent,
    },
    missingLabelPressed: {
      color: tokens.color.textPrimary,
    },
  });
}
