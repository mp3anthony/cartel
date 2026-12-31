import { useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import type { PageScroll } from '../hooks/usePageScroll';
import { useBottomNavReserved } from '../navigation/bottomNavReserve';
import { cardCorners } from '../theme/corners';
import { noTabStopButton, ringInner } from '../theme/focusRing';
import { lockedField } from '../theme/lockedField';
import { useTheme } from '../theme/ThemeProvider';
import {
  pressFill,
  pressScale,
  pressScaleFill,
  usePopupFade,
  useReduceMotion,
} from '../theme/motion';
import { scrimColor, type Tokens } from '../theme/tokens';
import { chipTone, expandableA11y, selectOptionLabel, selectTriggerLabel } from '../lib/controlParts';
import { acceptLocationLabel } from '../lib/itemLocationPicker';
import { CloseIcon, PlusIcon, TickIcon } from './HeaderIcons';
import { EditIcon, PinIcon } from './RowIcons';
import { ChevronIcon } from './ScopeIcon';
import { Spinner } from './Spinner';

/**
 * The shared surface every screen sits on. Centralising it is what keeps the ground
 * colour, the gutter and the safe-area handling from drifting screen by screen.
 *
 * `edges` exists because a screen inside the navigator already has a header holding
 * the top inset, and insetting again pads twice. Screens outside the navigator take
 * the default and inset on all four sides themselves.
 *
 * This SafeAreaView is the one from `react-native-safe-area-context`, never the
 * react-native core one. They are not interchangeable: core pads on iOS only, the
 * context version reports real insets everywhere. Mixing them means one of the two
 * is wrong on every platform.
 *
 * `align` and `scroll` both default to the shape every Slice 1 screen already has —
 * a short, vertically centred column that does not scroll. That shape cannot back a
 * list, so lists opt in; nothing else changes.
 *
 * `scroll` uses a ScrollView and deliberately not a FlatList. A grocery list is tens
 * of rows, so virtualisation buys nothing measurable, and a FlatList inside a
 * flex-centred container is the classic way to get a zero-height list or a
 * nested-virtualisation warning — real costs paid for an imaginary benefit.
 *
 * `maxWidth` applies in both modes. Without it the web build — the agreed review
 * surface — renders list rows the full width of a desktop window.
 */
export function Screen({
  children,
  edges: edgesProp = ['top', 'bottom', 'left', 'right'],
  align = 'center',
  scroll = false,
  scrollRef,
  pageScroll,
}: {
  children: ReactNode;
  edges?: readonly Edge[];
  align?: 'center' | 'top';
  scroll?: boolean;
  /** Handle on the ScrollView (only used when `scroll`), e.g. to scroll to an error. */
  scrollRef?: Ref<ScrollView>;
  /** Scroll tracking for drag auto-scroll (#123); replaces `scrollRef` when both are given. */
  pageScroll?: PageScroll;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const centred = align === 'center';
  // The bottom pill (#158) sits below the screen and already clears the home-bar inset.
  const pillReserved = useBottomNavReserved();
  const edges = pillReserved ? edgesProp.filter((edge) => edge !== 'bottom') : edgesProp;

  if (scroll) {
    if (__DEV__ && pageScroll && scrollRef) {
      console.warn('Screen: pass either scrollRef or pageScroll, not both; pageScroll wins.');
    }

    return (
      <SafeAreaView edges={edges} style={styles.ground}>
        <ScrollView
          ref={pageScroll ? pageScroll.ref : scrollRef}
          {...(pageScroll
            ? {
                onScroll: pageScroll.onScroll,
                scrollEventThrottle: 16,
                onLayout: pageScroll.onLayout,
                onContentSizeChange: pageScroll.onContentSizeChange,
              }
            : null)}
          style={styles.scrollFrame}
          contentContainerStyle={[
            styles.scrollContent,
            centred && styles.scrollContentCentred,
          ]}
          // A list screen carries a text field and buttons at once. Without this, the
          // first tap on a button only dismisses the keyboard and the press is lost.
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} style={styles.ground}>
      <View style={[styles.content, !centred && styles.contentTop]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

/** For screens the navigator renders: its header has already taken the top inset. */
export const NAVIGATOR_EDGES: readonly Edge[] = ['bottom', 'left', 'right'];

export function Heading({ children }: { children: ReactNode }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

export function Body({ children }: { children: ReactNode }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  return <Text style={styles.body}>{children}</Text>;
}

export function Card({ children }: { children: ReactNode }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  return <View style={styles.card}>{children}</View>;
}

/**
 * There is one accent in this app, so there is one primary button. A screen with two
 * of them has no primary action, which is a design problem rather than a styling one.
 *
 * Buttons are content-sized by default (left-aligned, like text). `fullWidth` is only
 * for the single main action of a form or an irreversible commit step (Button width in
 * `docs/conventions.md`), plus the exceptions in the Overrides table of
 * `DESIGN-REFERENCE.md`; in an equal-width pair the row parent sizes each slot. It is
 * meaningless inside a wrapping `ButtonRow`.
 *
 * Every pill is drawn 36pt tall inside a 44pt hit box (the outer Pressable), label 15
 * (#245 slice 3c). `keepFocus` and the content or stretch sizing live on the outer one.
 */
export function PrimaryButton({
  label,
  onPress,
  busy = false,
  disabled = false,
  keepFocus = false,
  accessibilityLabel,
  fullWidth = false,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  /** Stretch to the parent's width instead of hugging the label. See the component comment. */
  fullWidth?: boolean;
  /**
   * For a button sitting next to a "keep typing to add the next one" composer field
   * (add an item, create a list/location) — a plain tap on this button would
   * otherwise shift DOM focus to it first, blurring that field and, on a real
   * device, dismissing the on-screen keyboard before `onPress` ever runs. The
   * `blurOnSubmit={false}`/`editable`-always-true fix on those fields (see
   * the keyboard-close lesson in docs/lessons.md) only keeps the keyboard open across a *Return-key* submit — it does
   * nothing for a tap on this button, a separate code path with the same visible
   * symptom. `onMouseDown`'s preventDefault stops that browser default focus
   * shift while it's still the same event dispatch, so the field never blurs in
   * the first place; `onPress` still fires normally off the subsequent click.
   * Web-only (`onMouseDown` isn't a thing on native, where tap-elsewhere-blurs
   * isn't reachable behind the pre-existing `keyboardShouldPersistTaps="handled"`
   * on `Screen`'s ScrollView), and only opted into by the specific buttons next
   * to those fields — not a blanket default, matching how narrowly the Return-key
   * fix itself was scoped.
   */
  keepFocus?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const inactive = busy || disabled;
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (busy ? label : undefined)}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      {...(keepFocus && Platform.OS === 'web'
        ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() }
        : null)}
      style={({ pressed }) => [
        styles.buttonTarget,
        fullWidth ? styles.buttonFullWidth : styles.buttonContent,
        pressScale(pressed, reduceMotion),
        inactive && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.primaryButton,
            fullWidth && styles.buttonPillFullWidth,
            pressed && styles.primaryButtonPressed,
            pressFill(pressed, reduceMotion),
          ]}
        >
          {busy ? (
            <Spinner label={null} size="small" color={tokens.color.accentContrast} />
          ) : (
            <Text style={styles.primaryButtonLabel}>{label}</Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

/**
 * A wrapping row for content-sized buttons: an action beside its Cancel, or a short
 * cluster of related actions. No `overflow` on purpose, so a press-scale effect is
 * never clipped.
 */
export function ButtonRow({ children }: { children: ReactNode }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  return <View style={styles.buttonRow}>{children}</View>;
}

/** Row pill text: a long department name shortens for display only; the data keeps the full name. */
const PILL_DISPLAY: Record<string, string> = { 'Health & Beauty': 'Health' };
function pillDisplay(pill: string): string {
  return PILL_DISPLAY[pill] ?? pill;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Stretch to the parent's width instead of hugging the label. See `PrimaryButton`. */
  fullWidth?: boolean;
  /** A fuller accessible name when the visible label is short. See `PrimaryButton`. */
  accessibilityLabel?: string;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.buttonTarget,
        fullWidth ? styles.buttonFullWidth : styles.buttonContent,
        pressScale(pressed, reduceMotion),
        disabled && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.secondaryButton,
            fullWidth && styles.buttonPillFullWidth,
            pressed && styles.secondaryButtonPressed,
            disabled && styles.secondaryButtonDisabled,
            pressFill(pressed, reduceMotion),
          ]}
        >
          <Text
            style={[
              styles.secondaryButtonLabel,
              pressed && styles.accentFilledLabel,
              pressFill(pressed, reduceMotion),
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * The one chip (#245 slice 4b): the Item location picker's chips and the History filter chip.
 * Same split as the buttons: the outer Pressable is the 44pt hit box (`minHeight`, never a
 * fixed height, so a long label wraps instead of clipping) and scales; the inner View is the
 * drawn pill (36pt minimum). Colours come from `chipTone`: rest is surface with a border ring,
 * `selected` is the accent wash and accent ring, pressed is the accent fill. A selected chip
 * must also carry a glyph (`leading` check) so state is never colour alone.
 *
 * `leading` and `trailing` are render props taking the glyph colour, so the glyph recolours
 * when the pill fills on press. `expanded` is only for a chip that folds something open (the
 * picker's Aisle chip); leave it out otherwise. `keepFocus` is deliberately not offered:
 * no chip sits beside a "keep typing" field.
 */
export function Chip({
  label,
  onPress,
  selected = false,
  disabled = false,
  expanded,
  accessibilityLabel,
  leading,
  trailing,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  expanded?: boolean;
  accessibilityLabel?: string;
  leading?: (color: string) => ReactNode;
  trailing?: (color: string) => ReactNode;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      {...expandableA11y(expanded, disabled)}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chipTarget,
        pressScale(pressed, reduceMotion),
        disabled && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => {
        const tone = chipTone({ selected, pressed });
        return (
          <View
            style={[
              styles.chip,
              {
                backgroundColor: tokens.color[tone.background],
                borderColor: tokens.color[tone.border],
              },
              pressFill(pressed, reduceMotion),
            ]}
          >
            {leading ? leading(tokens.color[tone.glyph]) : null}
            <Text
              style={[
                styles.chipLabel,
                { color: tokens.color[tone.label] },
                pressFill(pressed, reduceMotion),
              ]}
            >
              {label}
            </Text>
            {trailing ? trailing(tokens.color[tone.glyph]) : null}
          </View>
        );
      }}
    </Pressable>
  );
}

/**
 * `required` only ever adds a visible marker to the label — it never validates
 * anything itself. Every caller already has its own `canSubmit`-style check
 * for what's actually mandatory; this prop just has to agree with that check,
 * not replace it.
 *
 * `style` is destructured out on purpose rather than left inside `inputProps`.
 * Passing it straight through as `{...inputProps}` after `style={styles.input}`
 * would let a caller's own `style` silently replace the whole box — background,
 * border, radius, everything — instead of adding to it, since a later `style`
 * prop in JSX wins outright rather than merging. Pulling it out and combining
 * both into one array (`[styles.input, style]`) is what lets a caller like a
 * multiline textarea add `minHeight` without losing its box.
 *
 * `label` is optional for a slim, label-less field (e.g. a one-line composer whose
 * placeholder carries the prompt). A field with no visible label must supply its
 * own `accessibilityLabel` — the type pair below enforces that.
 */
export function Field({
  label,
  required = false,
  style,
  ...inputProps
}: { required?: boolean } & TextInputProps &
  ({ label: string } | { label?: undefined; accessibilityLabel: string })) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const locked = inputProps.editable === false;

  return (
    <View style={styles.field}>
      {label ? (
        <Text style={styles.fieldLabel}>
          {label}
          {required ? (
            <Text aria-hidden style={styles.requiredMark}>
              {' '}
              *
            </Text>
          ) : null}
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={tokens.color.textSecondary}
        style={[styles.input, locked && lockedField(tokens), style]}
        // Not in React Native's types; react-native-web passes it to the DOM.
        {...(required ? ({ 'aria-required': true } as object) : null)}
        {...inputProps}
      />
    </View>
  );
}

/**
 * Errors are never colour alone (a shared design rule), and a red string with no words
 * is not an explanation anyway.
 */
export function ErrorNote({ message }: { message: string }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View accessibilityRole="alert" style={styles.errorRow}>
      <Text style={styles.errorMark}>!</Text>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

/**
 * An `ErrorNote` with a way out (#287 slice 6): a "Try again" (or `label`) pill under it.
 * With no `onRetry` there is no button. The pill is disabled while `onRetry` is pending (the
 * database library retries a failed read itself for several seconds), and a ref stops a
 * same-tick double tap sending two requests. `inset` lines it up with a Compact row's text,
 * for the note under a row.
 */
export function RetryNote({
  message,
  label = 'Try again',
  onRetry,
  inset = false,
}: {
  message: string;
  label?: string;
  onRetry?: () => unknown;
  inset?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  async function retry() {
    if (!onRetry || pendingRef.current) {
      return;
    }
    pendingRef.current = true;
    setPending(true);
    try {
      await onRetry();
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return (
    <View style={[styles.retryNote, inset && styles.retryNoteInset]}>
      <ErrorNote message={message} />
      {onRetry ? (
        <SecondaryButton label={label} onPress={() => void retry()} disabled={pending} />
      ) : null}
    </View>
  );
}

/**
 * One line of a list: an optional leading element, a label, an optional trailing one.
 *
 * `leading` is a generic slot, not a coloured section chip: an item's location shows as
 * the neutral pill on `CompactItemRow`, because `accent` stays reserved for actions.
 *
 * `onPress` is optional and the row is a plain View without it. A row whose only
 * actions live in its trailing controls is not itself a button, and announcing it as
 * one gives a screen reader a control that does nothing.
 */
export function Row({
  label,
  leading,
  trailing,
  onPress,
}: {
  label: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  const contents = (
    <>
      {leading}
      <Text numberOfLines={1} style={styles.rowLabel}>
        {label}
      </Text>
      {trailing}
    </>
  );

  if (!onPress) {
    return <View style={styles.row}>{contents}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      {contents}
    </Pressable>
  );
}

/**
 * A list as one row (#89): the name on one line, a quieter secondary line beneath it
 * (store and progress, see `listSecondaryText` in lists.ts), and an optional `actions` slot
 * (the Duplicate and Bin circles on the Lists screen). `Row` speaks only its `label`, so a
 * row with a second line needs its own accessible name: `accessibilityLabel` carries the
 * whole sentence (for example "Weekly shop, Countdown Ponsonby, 3 of 12").
 *
 * The text column is the button: every list row opens its list. `actions` sit beside it
 * as a sibling, never inside the Pressable (nested buttons cause hydration warnings, see
 * docs/lessons.md), so tapping a circle never opens the list. Composed beside `Row` rather than
 * widening `Row` for two callers (conventions: shared primitives are not widened for
 * one caller).
 */
export function ListSummaryRow({
  name,
  secondary,
  actions,
  onPress,
  accessibilityLabel,
}: {
  name: string;
  secondary: string;
  actions?: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={[styles.row, styles.summaryRow]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [styles.summaryPress, pressed && styles.rowPressed]}
      >
        <View style={styles.summaryText}>
          <Text numberOfLines={1} style={styles.summaryName}>
            {name}
          </Text>
          <Text numberOfLines={1} style={styles.summarySecondary}>
            {secondary}
          </Text>
        </View>
      </Pressable>
      {actions}
    </View>
  );
}

/**
 * The one folding header (#245 slice 4b): Lists Shared and Personal, History "Not bought"
 * and the Store catalog's groups. The heading element wraps the button so heading navigation
 * still finds it (`heading={false}` opts out where the header sits inside a pop-up). The
 * title is one line, an optional `marker` (the catalog's pending-correction dot) follows it,
 * then the count and the chevron. `accessibilityLabel` is the spoken name when the visible
 * text is not enough. Pressed is a `border` tint behind the text, with no fade, scale or fill
 * (#156, #287).
 */
export function DisclosureRow({
  title,
  count,
  expanded,
  onPress,
  accessibilityLabel,
  marker,
  heading = true,
}: {
  title: string;
  count: number;
  expanded: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  marker?: ReactNode;
  heading?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View accessibilityRole={heading ? 'header' : undefined}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        {...expandableA11y(expanded, false)}
        onPress={onPress}
        style={styles.disclosure}
      >
        {({ pressed }) => (
          <>
            {/* First, so it paints under the text. */}
            {pressed ? <View pointerEvents="none" style={styles.disclosureTint} /> : null}
            <Text numberOfLines={1} style={styles.disclosureTitle}>
              {title}
            </Text>
            {marker}
            <Text style={styles.disclosureCount}>{count}</Text>
            <ChevronIcon expanded={expanded} />
          </>
        )}
      </Pressable>
    </View>
  );
}

/**
 * The circular check control for a list row.
 *
 * Checked is signalled by a glyph *and* the accent fill, never the fill alone: the same
 * never-colour-alone rule ErrorNote follows.
 * Colour-only state is invisible to anyone who cannot separate these two hues.
 *
 * The drawn circle is smaller than the target it sits in. Inflating the circle to
 * 44pt to make it tappable would put a control the size of the row's text next to
 * that text; padding the touchable instead keeps the 44pt floor without the weight.
 *
 * `accessibilityLabel` is required because the visible content is a glyph. In a Row
 * the neighbouring label reads as the name to a sighted user, but nothing in the
 * accessibility tree connects the two, so the control has to name itself.
 */
export function CheckTarget({
  checked,
  onToggle,
  accessibilityLabel,
  disabled = false,
}: {
  checked: boolean;
  onToggle: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      // Both spellings of the same fact, and both are needed. `accessibilityState` is
      // what the native platforms read; react-native-web 0.21 ignores it for `checked`
      // and emits `aria-checked` only from the `aria-checked` prop — measured on the
      // web build, where the checkbox otherwise announced with no state whatsoever.
      // A role of "checkbox" with no checked state is worse than no role at all.
      aria-checked={checked}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.touchTarget,
        pressed && styles.touchTargetPressed,
        disabled && styles.buttonInactive,
      ]}
    >
      <View style={[styles.checkCircle, checked && styles.checkCircleChecked]}>
        {checked ? <Text style={styles.checkGlyph}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

/**
 * A `CheckTarget` with its words, both of which toggle (#287). The words are a sibling `Text`
 * with no role or tab stop, so assistive tech and the keyboard still meet one checkbox. A 44pt
 * `lineHeight` and no `gap` leave no dead strip between circle and words. On web the
 * `onMouseDown` preventDefault keeps focus on a neighbouring field, as `keepFocus` does
 * (see `PrimaryButton`). Composed beside `Row` rather than widening it.
 */
export function CheckRow({
  label,
  checked,
  onToggle,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View
      style={[styles.row, styles.checkRow]}
      {...(Platform.OS === 'web'
        ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() }
        : null)}
    >
      <CheckTarget
        checked={checked}
        onToggle={onToggle}
        accessibilityLabel={label}
        disabled={disabled}
      />
      <Text
        numberOfLines={1}
        selectable={false}
        onPress={disabled ? undefined : onToggle}
        style={styles.checkRowText}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * A button whose whole face is one text glyph.
 *
 * `accessibilityLabel` is required rather than optional: a glyph carries no name, so
 * an unlabelled one is announced as its own character or as nothing at all. Making
 * the type demand it is the only version of that rule that cannot be forgotten.
 *
 * `disabled` exists so the ends of a list can refuse a move without the control
 * disappearing. Hiding it instead would shift every other control in the row the
 * moment an item reaches the top or bottom, which is a moving target to tap.
 *
 * `icon` (#102), when given, is drawn instead of `glyph` (an SVG such as `PinIcon`);
 * the label still names the control, so the icon needs none of its own.
 */
export function IconButton({
  glyph,
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  glyph?: string;
  /** Draws an SVG instead of `glyph`; receives the colour for the current press state. */
  icon?: (color: string) => ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  // The Pressable is the 44pt hit box and scales; the 36pt circle inside it carries the
  // accent fill on press (#156). No ring at rest.
  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.touchTarget,
        pressScale(pressed, reduceMotion),
        disabled && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.iconCircle,
            pressed && styles.iconCirclePressed,
            pressFill(pressed, reduceMotion),
          ]}
        >
          {icon ? (
            icon(pressed ? tokens.color.accentContrast : tokens.color.textSecondary)
          ) : (
            <Text
              style={[
                styles.iconGlyph,
                pressed && styles.accentFilledLabel,
                pressFill(pressed, reduceMotion),
              ]}
            >
              {glyph}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

/**
 * The ringed circle family (#157, #245): the back, close, add, tick and confirm-pair
 * circles all build on it. Settings is an item in the bottom pill (`BottomNav`), not a
 * circle. Unlike `IconButton`, which has no ring at rest, this one always shows a
 * hairline ring on the surface colour, as the HS site's header controls do. Same 44pt hit
 * box with a 36pt circle inside; press feedback (scale, accent fill) comes only from
 * `motion.ts`, and focus never fills (keyboard focus keeps the ring). Never red: a
 * permanent action is a `DangerButton`, not a circle (#287).
 */
export function HeaderCircleButton({
  icon,
  accessibilityLabel,
  onPress,
  disabled = false,
  busy = false,
  keepFocus = false,
}: {
  /** Draws the glyph; receives the colour for the current press state. */
  icon: (color: string) => ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  /** Exposed to assistive tech as `busy`; the caller still passes `disabled` to block taps. */
  busy?: boolean;
  /** Web only: stop the tap shifting focus off a neighbouring field; see `PrimaryButton`. */
  keepFocus?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      {...(keepFocus && Platform.OS === 'web'
        ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() }
        : null)}
      style={({ pressed }) => [
        styles.touchTarget,
        pressScale(pressed, reduceMotion),
        disabled && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.headerCircle,
            pressed && styles.accentFilledSurface,
            pressFill(pressed, reduceMotion),
          ]}
        >
          {icon(pressed ? tokens.color.accentContrast : tokens.color.textPrimary)}
        </View>
      )}
    </Pressable>
  );
}

/**
 * The add circle (#245): the ringed circle-plus, same family as the back and close circles.
 * Used only where it adds one more of something to a list already in view (add an item
 * beside the add field). `busy` swaps
 * the plus for a spinner in the same 36pt circle so the layout never shifts. Pair with an
 * `accessibilityLabel`.
 */
export function AddCircle({
  accessibilityLabel,
  onPress,
  busy = false,
  disabled = false,
  keepFocus = false,
}: {
  accessibilityLabel: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** See `PrimaryButton`: for a button beside a keep-typing composer field. */
  keepFocus?: boolean;
}) {
  return (
    <HeaderCircleButton
      icon={(color) =>
        busy ? <Spinner label={null} color={color} size="small" /> : <PlusIcon color={color} />
      }
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={busy || disabled}
      busy={busy}
      keepFocus={keepFocus}
    />
  );
}

/**
 * The tick circle (#245): save, create or confirm, the right-hand half of every confirm
 * pair and the lone accept control on a proposed item location. Same family as the add
 * circle; `busy` swaps the tick for a spinner in the same 36pt circle. Not for a permanent
 * action (see `ConfirmActions`). Pair with an `accessibilityLabel` that names the action,
 * since the circle carries no text.
 */
export function TickCircle({
  accessibilityLabel,
  onPress,
  busy = false,
  disabled = false,
  keepFocus = false,
}: {
  accessibilityLabel: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** See `PrimaryButton`: for a button beside a keep-typing composer field. */
  keepFocus?: boolean;
}) {
  return (
    <HeaderCircleButton
      icon={(color) =>
        busy ? <Spinner label={null} color={color} size="small" /> : <TickIcon color={color} />
      }
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={busy || disabled}
      busy={busy}
      keepFocus={keepFocus}
    />
  );
}

/**
 * The compact list-item row shared by Shopping Mode and the add-to-list screen: leading check circle, name, an optional right-aligned neutral pill, and
 * optional pin and "×" controls, on one ~52pt line with a hairline divider inset to the text edge — the
 * density redesign of #76, replacing a 100pt-per-item stack of a check row plus a
 * separate tag row.
 *
 * Without `onRename` (Shopping Mode) circle + name are one `Pressable`, the check-off
 * target. With it (list detail, #102) they split into two sibling targets: a 44pt
 * checkbox circle that ticks, and the name, which opens rename. Either way the pill, pin
 * and "×" are *siblings*, never nested inside a tick target — `CheckTarget`'s own doc
 * comment names the two-touchables-react-to-one-tap anti-pattern this avoids. The pill is
 * display only. It is one line (ellipsis past the cap) and capped at 40% of the row, or about
 * a quarter beside a stepper, so a long section name can't crowd out the item name and every
 * row keeps one height. "Health & Beauty" shows as "Health" (`pillDisplay`, display only).
 * It is right-aligned so pills of different widths still end at the same edge and aisle
 * changes read as a column.
 * Neutral on purpose: `accent` stays reserved for actions.
 *
 * `editor` replaces the whole line while a row is being edited (see `InlineRowEditor`)
 * so the row *becomes* the editor rather than growing a stacked form beneath it.
 * `footer` renders inside the row above its divider, for per-row detail lines.
 *
 * `onLocation` (#102) adds a pin before the "×" (it replaced the pencil). `onRemove`
 * adds a "×" as the last sibling, so it sits on the main row instead of behind the editor. It is never inside the tick `Pressable`. `confirm`
 * (see `RowConfirm`) replaces the whole line the same way `editor` does; `editor` wins if
 * a caller ever passes both, though the screens keep the two mutually exclusive.
 *
 * `leading` (#102 slice 3) renders first on the main line, before the circle: the drag
 * handle of a reorderable list. Like the other controls it is a sibling of the tick
 * targets, and it is not shown while the row is an editor or a confirmation.
 *
 * `stepper` (#111) is the quantity control (`QuantityControl`): a small "+" at quantity 1
 * and a "×N" chip above it. It renders after the pill and before the pin, as a sibling of
 * the tick targets so it never toggles check, and like the other controls it is hidden
 * while an editor or confirmation replaces the line (the quantity editor,
 * `QuantityEditor`, arrives through the `editor` slot).
 *
 * Item catalog exception (#148): `checked`/`onToggle` are an optional pair. Without them
 * the row is display-only (no check circle, plain name text, a divider flush to the left
 * edge, `onRename` and `disabled` ignored) and `onEdit` adds an edit icon before the pin. This widens a
 * shared primitive for one caller on purpose, as decided in #114/#148, rather than
 * forking a second row component.
 */
export function CompactItemRow({
  name,
  checked,
  onToggle,
  disabled = false,
  pill,
  stepper,
  leading,
  onRename,
  renameLabel,
  onEdit,
  editLabel,
  editDisabled = false,
  onLocation,
  locationLabel,
  locationDisabled = false,
  onRemove,
  removeLabel,
  removeDisabled = false,
  editor,
  confirm,
  footer,
}: ({ checked: boolean; onToggle: () => void } | { checked?: undefined; onToggle?: undefined }) & {
  name: string;
  disabled?: boolean;
  pill?: string | null;
  stepper?: ReactNode;
  leading?: ReactNode;
  onRename?: () => void;
  renameLabel?: string;
  onEdit?: () => void;
  editLabel?: string;
  editDisabled?: boolean;
  onLocation?: () => void;
  locationLabel?: string;
  locationDisabled?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
  removeDisabled?: boolean;
  editor?: ReactNode;
  confirm?: ReactNode;
  footer?: ReactNode;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const displayOnly = onToggle === undefined;

  return (
    <View>
      {editor || confirm ? (
        <View style={styles.compactLine}>{editor ?? confirm}</View>
      ) : (
        <View style={styles.compactLine}>
          {leading}
          {displayOnly ? (
            <Text numberOfLines={2} style={[styles.compactName, styles.compactNameStatic]}>
              {name}
            </Text>
          ) : onRename ? (
            <>
              <Pressable
                {...ringInner}
                accessibilityRole="checkbox"
                accessibilityLabel={name}
                // Both spellings — see CheckTarget for why react-native-web 0.21 needs both.
                aria-checked={checked}
                accessibilityState={{ checked, disabled }}
                disabled={disabled}
                onPress={onToggle}
                style={({ pressed }) => [
                  styles.compactCircleTarget,
                  pressed && styles.rowPressed,
                  disabled && styles.buttonInactive,
                ]}
              >
                <View style={[styles.checkCircle, checked && styles.checkCircleChecked]}>
                  {checked ? <Text style={styles.checkGlyph}>✓</Text> : null}
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={renameLabel ?? `Rename ${name}`}
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={onRename}
                style={({ pressed }) => [
                  styles.compactNameTarget,
                  pressed && styles.rowPressed,
                  disabled && styles.buttonInactive,
                ]}
              >
                <Text
                  numberOfLines={2}
                  style={[styles.compactNameText, checked && styles.checkRowLabelChecked]}
                >
                  {name}
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              aria-checked={checked}
              accessibilityState={{ checked, disabled }}
              disabled={disabled}
              onPress={onToggle}
              style={({ pressed }) => [
                styles.compactCheck,
                pressed && styles.rowPressed,
                disabled && styles.buttonInactive,
              ]}
            >
              <View style={[styles.checkCircle, checked && styles.checkCircleChecked]}>
                {checked ? <Text style={styles.checkGlyph}>✓</Text> : null}
              </View>
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.compactName,
                  styles.compactNameShopping,
                  checked && styles.checkRowLabelChecked,
                ]}
              >
                {name}
              </Text>
            </Pressable>
          )}

          {pill ? (
            <View style={[styles.compactPill, stepper ? styles.compactPillWithStepper : null]}>
              <Text numberOfLines={1} ellipsizeMode="tail" style={styles.compactPillLabel}>
                {pillDisplay(pill)}
              </Text>
            </View>
          ) : null}

          {stepper}

          {onEdit && editLabel ? (
            <IconButton
              icon={(color) => <EditIcon color={color} />}
              accessibilityLabel={editLabel}
              onPress={onEdit}
              disabled={editDisabled}
            />
          ) : null}

          {onLocation && locationLabel ? (
            <IconButton
              icon={(color) => <PinIcon color={color} />}
              accessibilityLabel={locationLabel}
              onPress={onLocation}
              disabled={locationDisabled}
            />
          ) : null}

          {onRemove && removeLabel ? (
            <IconButton
              icon={(color) => <CloseIcon color={color} />}
              accessibilityLabel={removeLabel}
              onPress={onRemove}
              disabled={removeDisabled}
            />
          ) : null}
        </View>
      )}
      {footer}
      <View style={[styles.compactDivider, displayOnly && styles.compactDividerFlush]} />
    </View>
  );
}

/**
 * The quantity control on a `CompactItemRow` (#111), passed as its `stepper` slot.
 *
 * At quantity 1 it is only a small "+" (a 44pt button), so the everyday row stays as
 * roomy as before. At 2 or more it is a neutral "×N" chip (a real 44pt-tall box, tabular
 * figures so digits do not jitter) that opens `QuantityEditor`. Inline "− 2 +" on every
 * row would leave the name about 38pt on a 390pt iPhone, hence chip-then-editor.
 *
 * Neutral on purpose, like the section pill: accent stays reserved for actions. The
 * chip's width is a minimum, not fixed, so "×99" still fits. Touch boxes are real, no
 * `hitSlop` (react-native-web ignores it).
 */
export function QuantityControl({
  name,
  quantity,
  onIncrement,
  onOpenEditor,
  disabled = false,
}: {
  name: string;
  quantity: number;
  onIncrement: () => void;
  onOpenEditor: () => void;
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  if (quantity < 2) {
    return (
      <IconButton
        glyph="+"
        accessibilityLabel={`Increase quantity of ${name}`}
        onPress={onIncrement}
        disabled={disabled}
      />
    );
  }

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={`Quantity ${quantity} of ${name}, change`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onOpenEditor}
      style={({ pressed }) => [
        styles.quantityChipTarget,
        pressScale(pressed, reduceMotion),
        disabled && styles.buttonInactive,
      ]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.quantityChip,
            pressed && styles.accentFilledSurface,
            pressFill(pressed, reduceMotion),
          ]}
        >
          <Text
            style={[
              styles.quantityChipLabel,
              pressed && styles.accentFilledLabel,
              pressFill(pressed, reduceMotion),
            ]}
          >{`×${quantity}`}</Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * The line a `CompactItemRow` shows (via its `editor` slot) while its quantity is being
 * changed (#111): the item name (muted, one line), "−", the number, "+", and the tick
 * (Done). Same row-becomes-editor pattern as `InlineRowEditor` and `RowConfirm`, one row
 * tall, no field and no keyboard. "−" at 2 goes to 1 and the editor stays open; only Done
 * closes it. "−" is disabled at 1 and "+" at `max`. The steppers are never
 * busy-disabled: each tap is its own relative write and none may be dropped (see
 * `useQuantityStepper`).
 */
export function QuantityEditor({
  name,
  quantity,
  max,
  onIncrement,
  onDecrement,
  onDone,
  disabled = false,
}: {
  name: string;
  quantity: number;
  max: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onDone: () => void;
  /** Holds the steppers (not Done) while the screen is finishing a shop. */
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={styles.quantityEditor}>
      <Text numberOfLines={1} style={styles.quantityEditorName}>
        {name}
      </Text>
      <IconButton
        glyph="−"
        accessibilityLabel={`Decrease quantity of ${name}`}
        onPress={onDecrement}
        disabled={disabled || quantity <= 1}
      />
      <Text accessibilityLabel={`Quantity ${quantity}`} style={styles.quantityEditorValue}>
        {quantity}
      </Text>
      <IconButton
        glyph="+"
        accessibilityLabel={`Increase quantity of ${name}`}
        onPress={onIncrement}
        disabled={disabled || quantity >= max}
      />
      <TickCircle accessibilityLabel="Done" onPress={onDone} />
    </View>
  );
}

/**
 * The line a `CompactItemRow` shows (via its `confirm` slot) after "×" is tapped (#102):
 * "Remove {item}?" in muted text, then the shared `ConfirmActions` pair (#245): X, and the
 * tick on the far right where the "×" was, so the second tap lands under the first.
 * In-flow, one row tall, no field and no `autoFocus`: nothing here opens the keyboard,
 * which is the point, because a tap that closes the keyboard and shifts the layout is the
 * leading guess for #102. `confirmLabel` is the tick's accessible name and must differ
 * from the row's own "×" label ("Confirm remove {item}").
 */
export function RowConfirm({
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
}: {
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View accessibilityRole="alert" style={styles.rowConfirm}>
      <Text numberOfLines={2} style={styles.rowConfirmMessage}>
        {message}
      </Text>
      <ConfirmActions
        confirmLabel={confirmLabel}
        onConfirm={onConfirm}
        onCancel={onCancel}
        busy={busy}
      />
    </View>
  );
}

/**
 * The in-row editor: a small field with the shared `ConfirmActions` pair beside it, X
 * (cancel) on the left and tick (save) on the right (#245). Used by `CompactItemRow`'s
 * rename and by `ListNameHeading`. No `keepFocus`: a rename closes on submit, so there is
 * no keep-typing field to protect. `busy` freezes the whole line while a write is in
 * flight, so neither button can double-submit.
 */
export function InlineRowEditor({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  onSubmit,
  onCancel,
  busy = false,
  submitDisabled = false,
  maxLength,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  accessibilityLabel: string;
  onSubmit: () => void;
  onCancel: () => void;
  busy?: boolean;
  submitDisabled?: boolean;
  maxLength?: number;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={styles.inlineEditor}>
      <View style={styles.inlineEditorLine}>
        <TextInput
          accessibilityLabel={accessibilityLabel}
          placeholder={placeholder}
          placeholderTextColor={tokens.color.textSecondary}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize="sentences"
          autoFocus
          maxLength={maxLength}
          editable={!busy}
          onSubmitEditing={onSubmit}
          returnKeyType="done"
          blurOnSubmit={false}
          style={[styles.inlineInput, busy && lockedField(tokens)]}
        />
        <ConfirmActions
          confirmLabel="Save"
          onConfirm={onSubmit}
          onCancel={onCancel}
          busy={busy}
          confirmDisabled={busy || submitDisabled}
        />
      </View>
    </View>
  );
}

/**
 * The second line a `CompactItemRow` shows (via its `footer` slot) when someone has
 * proposed a new location for the item: small muted "Proposed: X" and a single neutral
 * tick circle on its right (#78, #245) that accepts it. Only rendered on affected rows,
 * so everyday rows stay one line. Inset to the row's text edge, like the divider.
 *
 * The line is a real `minTouchTarget` tall (not `hitSlop`, which react-native-web 0.21
 * ignores), so a row with a pending proposal grows by about 20pt and the tick never
 * overlaps the next row. No X: there is nothing to cancel, a proposal stays until it is
 * accepted or outvoted.
 */
export function PendingCorrectionLine({
  proposedSection,
  itemName,
  onConfirm,
  busy = false,
}: {
  proposedSection: string;
  itemName: string;
  onConfirm: () => void;
  busy?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={styles.pendingLine}>
      <Text numberOfLines={2} style={styles.pendingLabel}>
        {`Proposed: ${proposedSection}`}
      </Text>
      <TickCircle
        accessibilityLabel={acceptLocationLabel(itemName)}
        onPress={onConfirm}
        busy={busy}
      />
    </View>
  );
}

/**
 * What a list shows before it has anything in it.
 *
 * The action is typed as a pair: either both `actionLabel` and `onAction` or neither.
 * A label with no handler is a button that does nothing, and a handler with no label
 * is a button nobody can see — both are compile-time avoidable.
 */
export function EmptyState({
  heading,
  body,
  ...action
}: {
  heading: string;
  body: string;
} & (
  | { actionLabel: string; onAction: () => void }
  | { actionLabel?: undefined; onAction?: undefined }
)) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={styles.emptyState}>
      <Heading>{heading}</Heading>
      <Body>{body}</Body>
      {action.actionLabel ? (
        <PrimaryButton label={action.actionLabel} onPress={action.onAction} />
      ) : null}
    </View>
  );
}

/**
 * An in-place confirmation, rendered as part of the screen rather than over it.
 *
 * Not `Alert.alert`, and this is not a style preference: react-native-web does not
 * implement `Alert`, so on the Vercel build — the only surface this project has ever
 * verified anything on — the call is a silent no-op. A confirmation that silently
 * does not appear is worse than none, because the code reads as if it asked.
 *
 * The sentence, then `ConfirmActions`: a right-aligned X (cancel) and tick (confirm) pair
 * (#245), or, when `destructive` (a permanent action, #287), a Cancel pill and a red button
 * that names the action. `confirmLabel` is the confirm control's accessible name ("Confirm
 * remove list"); it differs from the label of the circle that opened the panel ("Remove
 * list"), so VoiceOver never hears the same name twice. `confirmText` is the red button's
 * visible words, when they differ from `confirmLabel`.
 */
export function Confirm({
  message,
  confirmLabel,
  confirmText,
  onConfirm,
  onCancel,
  busy = false,
  destructive = false,
}: {
  message: string;
  confirmLabel: string;
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  destructive?: boolean;
}) {
  return (
    <View accessibilityRole="alert">
      <Card>
        <Body>{message}</Body>
        <ConfirmActions
          confirmLabel={confirmLabel}
          confirmText={confirmText}
          onConfirm={onConfirm}
          onCancel={onCancel}
          busy={busy}
          destructive={destructive}
        />
      </Card>
    </View>
  );
}

/**
 * The red button that confirms a permanent action (#287), only drawn by `ConfirmActions`.
 * The outer Pressable is the 44pt hit box; the pill inside is drawn 36pt. `busy` hides the
 * words but keeps their room, with a spinner over them, so the button keeps its width.
 * Pressed only scales: no colour or opacity change.
 */
function DangerButton({
  label,
  accessibilityLabel,
  onPress,
  busy = false,
  disabled = false,
}: {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const inactive = busy || disabled;
  const reduceMotion = useReduceMotion();

  return (
    <Pressable
      {...ringInner}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactive, busy }}
      aria-busy={busy}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.buttonTarget,
        styles.dangerTarget,
        pressScale(pressed, reduceMotion),
        inactive && styles.buttonInactive,
      ]}
    >
      <View style={styles.dangerButton}>
        <Text style={[styles.dangerButtonLabel, busy && styles.dangerButtonLabelHidden]}>
          {label}
        </Text>
        {busy ? (
          <View style={styles.dangerButtonSpinner}>
            <Spinner label={null} size="small" color={tokens.color.accentContrast} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * The X and tick circle pair that closes every confirm panel that is not permanent, and every
 * form dialog (#245): X (cancel) on the left, tick (confirm) on the right, right-aligned,
 * each a 44pt target around a 36pt circle with a full accessible name. "Cancel" is fixed copy: the one word a
 * reader never has to read twice. `destructive` (a permanent action, #287) replaces the
 * circles with a "Cancel" pill and a `DangerButton` showing `confirmText` (spoken as
 * `confirmLabel`), right-aligned and wrapping; `keepFocus` and `extraAction` do not apply
 * to it. `extraAction` is a third choice an icon cannot carry (Finish
 * shopping's "Continue at another store", shown as "Another store" with the full accessible
 * name): a neutral pill on the same right-aligned row, before the pair; if the label ever
 * cannot fit it wraps rather than pushing the pair down. No `alignSelf` or
 * margins, so the parent decides where it sits. `confirmDisabled` blocks only the tick;
 * `keepFocus` is for a pair beside a keep-typing field (see `PrimaryButton`).
 */
export function ConfirmActions({
  confirmLabel,
  confirmText = confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
  confirmDisabled = false,
  destructive = false,
  keepFocus = false,
  extraAction,
}: {
  confirmLabel: string;
  /** Visible words of the red button when `destructive`; defaults to `confirmLabel`. */
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  confirmDisabled?: boolean;
  destructive?: boolean;
  keepFocus?: boolean;
  extraAction?: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    accessibilityLabel?: string;
  };
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  if (destructive) {
    return (
      <View style={styles.confirmActionsDanger}>
        <SecondaryButton label="Cancel" onPress={onCancel} disabled={busy} />
        <DangerButton
          label={confirmText}
          accessibilityLabel={confirmLabel}
          onPress={onConfirm}
          busy={busy}
          disabled={confirmDisabled}
        />
      </View>
    );
  }

  return (
    <View style={extraAction ? styles.confirmActionsRow : null}>
      {extraAction ? (
        <View style={styles.confirmActionsExtra}>
          <SecondaryButton
            label={extraAction.label}
            onPress={extraAction.onPress}
            disabled={busy || extraAction.disabled}
            accessibilityLabel={extraAction.accessibilityLabel}
          />
        </View>
      ) : null}
      <View style={[styles.confirmActionsPair, extraAction ? styles.confirmActionsPairFixed : null]}>
        <HeaderCircleButton
          icon={(color) => <CloseIcon color={color} />}
          accessibilityLabel="Cancel"
          onPress={onCancel}
          disabled={busy}
          keepFocus={keepFocus}
        />
        <TickCircle
          accessibilityLabel={confirmLabel}
          onPress={onConfirm}
          busy={busy}
          disabled={confirmDisabled}
          keepFocus={keepFocus}
        />
      </View>
    </View>
  );
}

/**
 * A high-visibility, in-flow confirmation — deliberately not an overlay, for the
 * same reason Confirm above isn't one: react-native-web has no Alert, so anything
 * that isn't rendered as part of the document never appears on the one verified
 * surface. "Hard to miss" here comes from weight (icon, bold text, border,
 * elevation), not from floating above the content.
 *
 * Two tones. The default is a success confirmation (check glyph, `positive` accent).
 * `note` (#287 slice 6) is for something that did not happen but is not an error (a shared
 * list cannot go back, a quantity already at its ceiling): an "i" and the neutral border.
 * Color is never the only signal, matching ErrorNote's own rule: the glyph carries the
 * meaning, the colour just accents it, and neither is a text-bearing fill (tokens.ts has
 * no measured positiveWash to fill with).
 *
 * Dismiss is local-only and never wired back to caller state: tapping the "x"
 * hides this instance for the rest of its mount but does not touch anything the
 * caller passed in. No auto-dismiss timer: a confirmation that must not be missed
 * persists until the caller replaces or clears it (ShoppingScreen clears its banner
 * when the next tick is made; Home clears its own when it loses focus, #103) or the user
 * dismisses it. A caller that shows
 * different messages over one mount should give each a distinct `key`, so a
 * dismissal of the old one does not hide the new one.
 */
export function Banner({ message, tone = 'success' }: { message: string; tone?: 'success' | 'note' }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <View accessibilityRole="alert" style={[styles.banner, tone === 'note' && styles.bannerNote]}>
      <Text style={[styles.bannerGlyph, tone === 'note' && styles.bannerGlyphNote]}>
        {tone === 'note' ? 'i' : '✓'}
      </Text>
      <Text style={styles.bannerText}>{message}</Text>
      <IconButton
        icon={(color) => <CloseIcon color={color} />}
        accessibilityLabel={tone === 'note' ? 'Dismiss note' : 'Dismiss confirmation'}
        onPress={() => setDismissed(true)}
      />
    </View>
  );
}

/**
 * A small scope marker. The wash is decoration and the text is the information —
 * `accentWash` is too pale to carry meaning on its own, which is what its own token
 * comment says, so the label is ordinary primary text that happens to sit on it.
 */
export function Badge({ label }: { label: string }) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeLabel}>{label}</Text>
    </View>
  );
}

/**
 * A bordered track of mutually-exclusive options. Not a button — three
 * PrimaryButtons side by side would violate the app's "one accent, one
 * primary button per screen" rule (see PrimaryButton's own comment); this is
 * the standard idiom for a bounded exclusive choice instead. The selected
 * segment uses accentWash + accent text, deliberately not a solid accent
 * fill, so it reads as a state marker (like Badge) rather than a second
 * primary action.
 */
export function SegmentedControl<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  return (
    <View style={styles.segmentedWrap}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View accessibilityRole="radiogroup" style={styles.segmentedTrack}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.segment,
                selected && styles.segmentSelected,
                pressed && !selected && styles.accentFilledSurface,
                pressScaleFill(pressed, reduceMotion),
              ]}
            >
              {({ pressed }) => (
                <Text
                  style={[
                    styles.segmentLabel,
                    selected && styles.segmentLabelSelected,
                    pressed && !selected && styles.accentFilledLabel,
                    pressFill(pressed, reduceMotion),
                  ]}
                >
                  {option.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * A single-select dropdown: a Field-shaped trigger showing the current value,
 * opening a Modal list of options on tap. A `Modal` rather than an
 * absolutely-positioned `View`: it renders as its own top-level layer on every
 * platform, over the native-stack header.
 * Used instead of `SegmentedControl`, which stays reserved for a bounded 2-3
 * option exclusive choice shown inline (Light/Dark/System, the chain
 * picker). This is for a caller that wants the choice to read as a real
 * dropdown/picker, closed until tapped.
 *
 * Centred on screen rather than anchored under the trigger — this dropdown
 * can open from anywhere in a scrolling form, so there's no one corner to
 * hang it from.
 */
export function Select<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const reduceMotion = useReduceMotion();
  const fadeRef = usePopupFade(open);

  return (
    <View style={styles.field}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selectTriggerLabel(label, selected?.label)}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.input,
          styles.selectTrigger,
          pressed && styles.rowPressed,
        ]}
      >
        <Text style={styles.selectValue}>{selected?.label ?? ''}</Text>
        <Text style={styles.selectChevron}>▾</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={() => setOpen(false)}
      >
        <View ref={fadeRef} style={styles.selectScreen}>
          <View style={styles.selectPopover}>
            {/* Not `Row`: these need their own corners, and `Row` is shared. */}
            {options.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityLabel={selectOptionLabel(option.label, option.value === value)}
                onPress={() => {
                  setOpen(false);
                  onChange(option.value);
                }}
                style={({ pressed }) => [
                  styles.row,
                  styles.selectOption,
                  pressed && styles.rowPressed,
                ]}
              >
                <Text numberOfLines={1} style={styles.rowLabel}>
                  {option.label}
                </Text>
                {option.value === value ? <Text style={styles.iconGlyph}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
          {/* After the popover in the DOM so focus starts on the first option; painted under it
              by the popover's zIndex. A pointer and VoiceOver reach it, the keyboard never does
              (Escape closes). */}
          <Pressable
            {...noTabStopButton}
            accessibilityLabel="Close"
            onPress={() => setOpen(false)}
            style={styles.selectScrim}
          />
        </View>
      </Modal>
    </View>
  );
}

// The visible circle of an `IconButton`, inside its 44pt hit box.
const ICON_CIRCLE_SIZE = 36;

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    ground: {
      flex: 1,
      backgroundColor: tokens.color.ground,
    },
    content: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: tokens.space.lg,
      gap: tokens.space.md,
      maxWidth: 480,
      width: '100%',
      alignSelf: 'center',
    },
    contentTop: {
      justifyContent: 'flex-start',
    },
    // The width cap belongs to the scroller, not its contents: put it on the content
    // container instead and the scrollbar ends up 480pt from the edge of the window.
    scrollFrame: {
      flex: 1,
      width: '100%',
      maxWidth: 480,
      alignSelf: 'center',
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: tokens.space.lg,
      // Vertical padding matches the gap, so the first and last rows sit the same
      // distance from the edges as they do from each other. The non-scrolling layout
      // needs none of this: centring keeps its content off both edges for free.
      paddingVertical: tokens.space.md,
      gap: tokens.space.md,
    },
    scrollContentCentred: {
      justifyContent: 'center',
    },
    heading: {
      fontSize: tokens.fontSize.display,
      fontWeight: '700',
      color: tokens.color.textPrimary,
    },
    body: {
      fontSize: tokens.fontSize.body,
      lineHeight: tokens.fontSize.body * 1.5,
      color: tokens.color.textSecondary,
    },
    card: {
      backgroundColor: tokens.color.surface,
      ...cardCorners(tokens.radius.lg),
      padding: tokens.space.lg,
      gap: tokens.space.sm,
      ...tokens.elevation.card,
    },
    chipTarget: {
      flexShrink: 1,
      minWidth: 0,
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
      borderRadius: tokens.radius.pill,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
      minHeight: tokens.control.pillHeight,
      paddingHorizontal: tokens.space.md,
      paddingVertical: tokens.space.xs,
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
    },
    chipLabel: {
      flexShrink: 1,
      fontSize: tokens.fontSize.control,
      fontWeight: '600',
    },
    disclosure: {
      borderRadius: tokens.radius.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.sm,
      minHeight: tokens.minTouchTarget,
    },
    disclosureTint: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: -tokens.space.xs,
      right: -tokens.space.xs,
      borderRadius: tokens.radius.sm,
      backgroundColor: tokens.color.border,
    },
    disclosureTitle: {
      flex: 1,
      fontSize: tokens.fontSize.body,
      fontWeight: '600',
      color: tokens.color.textPrimary,
    },
    disclosureCount: {
      fontSize: tokens.fontSize.body,
      color: tokens.color.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // The outer Pressable is the 44pt hit box; the pill inside is drawn 36pt (#245 slice 3c).
    buttonTarget: {
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
      borderRadius: tokens.radius.pill,
    },
    primaryButton: {
      backgroundColor: tokens.color.accent,
      borderRadius: tokens.radius.pill,
      minHeight: tokens.control.pillHeight,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: tokens.control.pillPaddingX,
    },
    buttonContent: {
      alignSelf: 'flex-start',
    },
    buttonFullWidth: {
      alignSelf: 'stretch',
    },
    buttonPillFullWidth: {
      // Less side padding than the content-sized pill, so a label fits in a half-width slot (#213).
      paddingHorizontal: tokens.space.sm,
    },
    buttonRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'flex-start',
      gap: tokens.space.sm,
    },
    primaryButtonPressed: {
      backgroundColor: tokens.color.accentPressed,
    },
    primaryButtonLabel: {
      color: tokens.color.accentContrast,
      fontSize: tokens.fontSize.control,
      textAlign: 'center',
      fontWeight: '600',
    },
    secondaryButton: {
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface,
      minHeight: tokens.control.pillHeight,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: tokens.control.pillPaddingX,
    },
    secondaryButtonPressed: {
      backgroundColor: tokens.color.accent,
      borderColor: tokens.color.accent,
    },
    // A disabled ghost pill is drawn dashed so it reads as unavailable by shape, not
    // only by fading (#156, call D).
    secondaryButtonDisabled: {
      borderStyle: 'dashed',
    },
    // Press state shared by every pill-shaped or circular control that fills with the
    // accent: the surface gets the fill, its label gets the contrast colour.
    accentFilledSurface: {
      backgroundColor: tokens.color.accent,
      borderColor: tokens.color.accent,
    },
    accentFilledLabel: {
      color: tokens.color.accentContrast,
    },
    secondaryButtonLabel: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.control,
      textAlign: 'center',
      fontWeight: '600',
    },
    buttonInactive: {
      opacity: 0.5,
    },
    field: {
      gap: tokens.space.xs,
    },
    fieldLabel: {
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
      fontWeight: '600',
    },
    requiredMark: {
      color: tokens.color.negative,
      fontWeight: '700',
    },
    input: {
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.md,
      borderWidth: 1,
      borderColor: tokens.color.border,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.md,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    retryNote: {
      gap: tokens.space.sm,
    },
    // `pendingLine`'s left and bottom padding: the Compact row's text edge.
    retryNoteInset: {
      paddingLeft: tokens.space.lg + tokens.space.md,
      paddingBottom: tokens.space.sm,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: tokens.space.sm,
    },
    errorMark: {
      color: tokens.color.negative,
      fontSize: tokens.fontSize.body,
      fontWeight: '700',
    },
    errorText: {
      flex: 1,
      color: tokens.color.negative,
      fontSize: tokens.fontSize.caption,
      lineHeight: tokens.fontSize.caption * 1.5,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.md,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.md,
      paddingVertical: tokens.space.xs,
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.md,
    },
    rowPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    // CheckRow: no gap, so the words start where the circle's 44pt box ends.
    checkRow: {
      gap: 0,
    },
    checkRowText: {
      flex: 1,
      minWidth: 0,
      lineHeight: tokens.minTouchTarget,
      paddingLeft: tokens.space.md,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    rowLabel: {
      flex: 1,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    // ListSummaryRow's name-over-secondary column. `rowLabel` is `flex: 1` so it
    // fills a plain row; the name here has its own style so it can't grow vertically.
    summaryRow: {
      paddingHorizontal: 0,
      paddingRight: tokens.space.sm,
      gap: tokens.space.sm,
    },
    summaryPress: {
      flex: 1,
      minWidth: 0,
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
      paddingHorizontal: tokens.space.md,
      borderRadius: tokens.radius.md,
    },
    summaryText: {
      flex: 1,
      paddingVertical: tokens.space.xs,
    },
    summaryName: {
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    summarySecondary: {
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
    },
    // Shared by every glyph-only control here. The box is the 44pt floor; what gets
    // drawn inside it is the component's business and is always smaller.
    touchTarget: {
      width: tokens.minTouchTarget,
      height: tokens.minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: tokens.radius.pill,
    },
    touchTargetPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    // IconButton: the visible circle inside the 44pt hit box. Transparent at rest.
    iconCircle: {
      width: ICON_CIRCLE_SIZE,
      height: ICON_CIRCLE_SIZE,
      borderRadius: tokens.radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconCirclePressed: {
      backgroundColor: tokens.color.accent,
    },
    // HeaderCircleButton: ringed at rest, unlike `iconCircle`.
    headerCircle: {
      width: ICON_CIRCLE_SIZE,
      height: ICON_CIRCLE_SIZE,
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
      borderColor: tokens.color.border,
      backgroundColor: tokens.color.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkCircle: {
      width: tokens.space.lg,
      height: tokens.space.lg,
      borderRadius: tokens.radius.pill,
      borderWidth: 2,
      borderColor: tokens.color.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkCircleChecked: {
      backgroundColor: tokens.color.accent,
      borderColor: tokens.color.accent,
    },
    checkGlyph: {
      color: tokens.color.accentContrast,
      fontSize: tokens.fontSize.caption,
      fontWeight: '700',
      lineHeight: tokens.fontSize.caption,
    },
    checkRowLabelChecked: {
      color: tokens.color.textSecondary,
      textDecorationLine: 'line-through',
    },
    // Compact item row (#77). Shared by Shopping Mode and the add-to-list screen.
    // `compactDivider` is inset past the circle (24) and its gap (16) so the hairline
    // starts at the text edge, not the screen edge.
    compactDivider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: tokens.space.lg + tokens.space.md,
      backgroundColor: tokens.color.border,
    },
    compactDividerFlush: {
      marginLeft: 0,
    },
    compactLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
      minHeight: 52,
    },
    compactCheck: {
      flex: 1,
      minWidth: 0, // lets the name Pressable shrink so the one-line name ellipsises on web
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.md,
      minHeight: 52,
      paddingVertical: tokens.space.sm,
    },
    // List detail (#102): the circle is its own 44pt target. The box starts xs left of the
    // circle, in compactLine's empty gap, and its padding puts the circle back; it ends where
    // the name begins, at the divider's inset (24 + 16 = 40), so the name does not cover it.
    compactCircleTarget: {
      width: tokens.minTouchTarget,
      minHeight: 52,
      justifyContent: 'center',
      alignItems: 'flex-start',
      marginLeft: -tokens.space.xs,
      paddingLeft: tokens.space.xs,
      marginRight: -tokens.space.xs,
    },
    compactNameTarget: {
      flex: 1,
      minHeight: 52,
      justifyContent: 'center',
      paddingVertical: tokens.space.sm,
    },
    // Shopping Mode (#245 slice 4d): one line, and `minWidth: 0` lets the flex child shrink
    // below its text so the ellipsis shows instead of pushing the pill and stepper out.
    compactNameShopping: {
      minWidth: 0,
    },
    compactName: {
      flex: 1,
      fontSize: tokens.fontSize.body,
      lineHeight: tokens.fontSize.body * 1.35,
      color: tokens.color.textPrimary,
    },
    // Display-only name (#148): no Pressable around it, so it supplies its own padding.
    compactNameStatic: {
      paddingVertical: tokens.space.sm,
    },
    // Same text without `flex: 1`: inside the rename target (a column) it would collapse.
    compactNameText: {
      fontSize: tokens.fontSize.body,
      lineHeight: tokens.fontSize.body * 1.35,
      color: tokens.color.textPrimary,
    },
    // RowConfirm (#102): one row-height line. Buttons are real `minTouchTarget` boxes.
    rowConfirm: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
      minHeight: 52,
    },
    rowConfirmMessage: {
      flex: 1,
      fontSize: tokens.fontSize.caption,
      lineHeight: tokens.fontSize.caption * 1.5,
      color: tokens.color.textSecondary,
    },
    // QuantityControl chip (#111): the Pressable is the 44pt box, the chip is drawn smaller.
    quantityChipTarget: {
      minWidth: tokens.minTouchTarget,
      minHeight: tokens.minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: tokens.radius.pill,
    },
    quantityChip: {
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
      borderColor: tokens.color.border,
      paddingHorizontal: tokens.space.sm,
      paddingVertical: 2,
    },
    quantityChipLabel: {
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      color: tokens.color.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    // QuantityEditor (#111): one row-height line, like rowConfirm.
    quantityEditor: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
      minHeight: 52,
    },
    quantityEditorName: {
      flex: 1,
      minWidth: 0,
      fontSize: tokens.fontSize.caption,
      lineHeight: tokens.fontSize.caption * 1.5,
      color: tokens.color.textSecondary,
    },
    quantityEditorValue: {
      minWidth: tokens.space.xl,
      textAlign: 'center',
      fontSize: tokens.fontSize.body,
      fontWeight: '600',
      color: tokens.color.textPrimary,
      fontVariant: ['tabular-nums'],
    },
    compactPill: {
      maxWidth: '40%',
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
      borderColor: tokens.color.border,
      paddingHorizontal: tokens.space.sm,
      paddingVertical: tokens.space.xs,
    },
    // With a quantity control on the line the pill gives up room so the name keeps it.
    compactPillWithStepper: {
      maxWidth: '24%',
    },
    compactPillLabel: {
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
      textAlign: 'center',
    },
    pendingLine: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: tokens.minTouchTarget,
      gap: tokens.space.sm,
      // Text edge of a CompactItemRow (circle 24 + gap 16), matching compactDivider.
      paddingLeft: tokens.space.lg + tokens.space.md,
      paddingBottom: tokens.space.sm,
    },
    pendingLabel: {
      flex: 1,
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
    },
    inlineEditor: {
      flex: 1,
      gap: tokens.space.xs,
    },
    inlineEditorLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
    },
    inlineInput: {
      flex: 1,
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.md,
      borderWidth: 1,
      borderColor: tokens.color.border,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.md,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    iconGlyph: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.title,
      lineHeight: tokens.fontSize.title,
    },
    emptyState: {
      paddingVertical: tokens.space.xl,
      gap: tokens.space.md,
    },
    // ConfirmActions when `destructive` (#287): Cancel pill and red button, wrapping.
    confirmActionsDanger: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: tokens.space.sm,
    },
    dangerTarget: {
      maxWidth: '100%',
      flexShrink: 1,
    },
    dangerButton: {
      backgroundColor: tokens.color.negative,
      borderRadius: tokens.radius.pill,
      minHeight: tokens.control.pillHeight,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: tokens.control.pillPaddingX,
    },
    dangerButtonLabel: {
      color: tokens.color.accentContrast,
      fontSize: tokens.fontSize.control,
      textAlign: 'center',
      fontWeight: '600',
    },
    dangerButtonLabelHidden: {
      opacity: 0,
    },
    dangerButtonSpinner: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // ConfirmActions (#245): with an extra pill, pill and X/tick pair share one right-aligned
    // row (the short label fits on one line); if it ever cannot, the pill shrinks and wraps
    // and the pair never does.
    confirmActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: tokens.space.sm,
    },
    confirmActionsExtra: {
      flexShrink: 1,
      minWidth: 0,
    },
    confirmActionsPairFixed: {
      flexShrink: 0,
    },
    confirmActionsPair: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap: tokens.space.sm,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: tokens.space.sm,
      backgroundColor: tokens.color.surface,
      ...cardCorners(tokens.radius.lg),
      borderWidth: 2,
      borderColor: tokens.color.positive,
      padding: tokens.space.lg,
      ...tokens.elevation.card,
    },
    bannerGlyph: {
      color: tokens.color.positive,
      fontSize: tokens.fontSize.title,
      fontWeight: '700',
      lineHeight: tokens.fontSize.title,
    },
    bannerNote: {
      borderColor: tokens.color.border,
    },
    bannerGlyphNote: {
      color: tokens.color.textSecondary,
    },
    bannerText: {
      flex: 1,
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.body,
      fontWeight: '600',
      lineHeight: tokens.fontSize.body * 1.5,
    },
    badge: {
      alignSelf: 'flex-start',
      backgroundColor: tokens.color.accentWash,
      borderRadius: tokens.radius.pill,
      paddingHorizontal: tokens.space.sm,
      paddingVertical: tokens.space.xs,
    },
    badgeLabel: {
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      color: tokens.color.textPrimary,
    },
    segmentedWrap: {
      gap: tokens.space.xs,
    },
    segmentedTrack: {
      flexDirection: 'row',
      backgroundColor: tokens.color.surfaceSunken,
      borderRadius: tokens.radius.pill,
      borderWidth: 1,
      borderColor: tokens.color.border,
      padding: 4,
      gap: 4,
    },
    segment: {
      flex: 1,
      minHeight: tokens.minTouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: tokens.radius.pill,
      paddingHorizontal: tokens.space.sm,
    },
    segmentSelected: {
      backgroundColor: tokens.color.accentWash,
    },
    segmentLabel: {
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      color: tokens.color.textSecondary,
    },
    segmentLabelSelected: {
      color: tokens.color.accent,
    },
    selectTrigger: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    selectValue: {
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    selectChevron: {
      fontSize: tokens.fontSize.body,
      color: tokens.color.textSecondary,
    },
    selectScreen: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: tokens.space.lg,
    },
    selectScrim: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: scrimColor,
    },
    selectPopover: {
      zIndex: 1,
      width: '100%',
      maxWidth: 400,
      backgroundColor: tokens.color.surface,
      ...cardCorners(tokens.radius.lg),
      padding: tokens.space.sm,
      gap: tokens.space.xs,
      ...tokens.elevation.card,
    },
    // A box inside a box: the popover's radius less its padding.
    selectOption: {
      ...cardCorners(tokens.radius.lg - tokens.space.sm),
    },
  });
}
