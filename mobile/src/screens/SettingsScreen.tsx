import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CommonActions,
  useFocusEffect,
  type NavigationProp,
  type NavigationState,
} from '@react-navigation/native';

import {
  Banner,
  Body,
  ButtonRow,
  Card,
  CheckTarget,
  ConfirmActions,
  ErrorNote,
  IconButton,
  NAVIGATOR_EDGES,
  PrimaryButton,
  Screen,
  RetryNote,
  SecondaryButton,
  SegmentedControl,
} from '../components/ui';
import { appVersion, buildChannel, buildChannelLabel } from '../lib/buildInfo';
import type { ListsView } from '../hooks/useLists';
import {
  createInvite,
  leaveHousehold,
  type HouseholdState,
  type Invite,
  type Outcome,
} from '../lib/household';
import { leaveConfirmText, leftBannerText } from '../lib/leaveHouseholdText';
import { planAfterLeave } from '../navigation/afterLeave';
import type { RootStackParamList } from '../navigation/types';
import { ringInner } from '../theme/focusRing';
import { pressFill, pressScale, useReduceMotion } from '../theme/motion';
import { useTheme, useThemeMode } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

/**
 * Settings (#109), the page the bottom pill's gear opens. It replaced the Household
 * screen and is registered whether or not the user is in a household, so everyone gets
 * Appearance and the report entry point, and the Household section shows whichever
 * state applies. Creating or joining a household happens on `HouseholdSetup`, which
 * this page links to; it stays an offer, never a gate.
 *
 * There is no "remove member" or "make admin" control, and that is not an omission:
 * every member is equal rank by spec, so there is no rank for a control to change. The
 * household name is read-only text for the same reason a rename is out of scope.
 *
 * The household is reloaded every time the page gains focus (`useFocusEffect`), so the
 * member count is never stale after someone joins; the round refresh button does the
 * same by hand. A failed reload keeps what is on screen and shows the error in place
 * (`useHousehold.reload`).
 *
 * Leave household (#90) is a button under the invite one that opens a confirm card in
 * place. A last member's card warns that leaving deletes the household. On success the
 * household and list index reload, the stack is reset to a fresh Home plus this page
 * (`planAfterLeave`), and a one-time banner here says what happened. The shared-list count
 * in the card comes from the list index and is only wording; the server decides what is
 * copied or deleted.
 *
 * "Report issue" (top right) is local to this page, replacing the floating pill
 * #69 first put here; it is a ghost pill at the standard size (#245 slice 4a-i). The
 * version and copyright footer is pinned to the bottom of the page, or sits under the
 * content when it is long enough to scroll; the strings come from `buildInfo.ts`, never
 * hardcoded.
 */
export function SettingsScreen({
  client,
  household,
  onReload,
  listsView,
  onListsChanged,
  navigation,
}: {
  client: SupabaseClient;
  household: HouseholdState;
  onReload: () => Promise<Outcome<void>>;
  listsView: ListsView;
  onListsChanged: () => Promise<void>;
  navigation: NavigationProp<RootStackParamList>;
}) {
  const tokens = useTheme();
  const reduceMotion = useReduceMotion();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const { mode, setMode } = useThemeMode();
  const [invite, setInvite] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const [reloadError, setReloadError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const reloadingRef = useRef(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [copyLists, setCopyLists] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [leftBanner, setLeftBanner] = useState<{ id: number; message: string } | null>(null);
  const leavingRef = useRef(false);

  const sharedListCount =
    listsView.status === 'loaded'
      ? listsView.lists.filter((list) => list.householdId !== null).length
      : null;

  const runReload = useCallback(async () => {
    if (reloadingRef.current) {
      return;
    }
    reloadingRef.current = true;
    setReloading(true);

    try {
      // Cleared only on success, so the note and its waiting "Try again" stay on screen.
      const outcome = await onReload();
      setReloadError(outcome.ok ? null : outcome.message);
    } finally {
      reloadingRef.current = false;
      setReloading(false);
    }
  }, [onReload]);

  useFocusEffect(
    useCallback(() => {
      void runReload();
    }, [runReload]),
  );

  // The banner is one-time: it goes when the page loses focus, like Home's (#103). A
  // leave in flight keeps its card open through a blur.
  useEffect(() => {
    return navigation.addListener('blur', () => {
      setLeftBanner(null);
      if (!leavingRef.current) {
        setLeaveOpen(false);
      }
    });
  }, [navigation]);

  function openLeave() {
    setLeaveError(null);
    setLeftBanner(null);
    setCopyLists(true);
    setLeaveOpen(true);
  }

  async function confirmLeave() {
    if (leavingRef.current || household.status !== 'member') {
      return;
    }
    const householdName = household.household.name;
    const lastMember = household.memberCount === 1;
    const text = leaveConfirmText({ householdName, sharedListCount, lastMember });
    leavingRef.current = true;
    setLeaving(true);
    setLeaveError(null);

    try {
      const outcome = await leaveHousehold(client, {
        copyLists: text.copyLabel !== null && copyLists,
        allowDelete: lastMember,
      });

      if (!outcome.ok) {
        setLeaveError(outcome.message);
        // The member count may be stale (household_would_be_deleted); refresh it.
        void runReload();
        return;
      }

      const [reloaded] = await Promise.all([onReload(), onListsChanged()]);
      if (!reloaded.ok) {
        // A second tap resolves as already_left.
        setLeaveError(reloaded.message);
        return;
      }

      if (navigation.isFocused()) {
        const message = leftBannerText({
          householdName,
          outcome: outcome.value.outcome,
          copiedLists: outcome.value.copiedLists,
        });
        // Reset first, then the banner and the card, so a blur fired synchronously by
        // the reset cannot clear a banner that is not set yet.
        const state = navigation.getState();
        const plan = planAfterLeave(state);
        if (plan) {
          navigation.dispatch(
            CommonActions.reset({
              ...state,
              routes: plan.routes,
              index: plan.index,
            } as NavigationState),
          );
        }
        setLeftBanner({ id: Date.now(), message });
        setLeaveOpen(false);
      }
    } finally {
      leavingRef.current = false;
      setLeaving(false);
    }
  }

  async function generate() {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {
      const outcome = await createInvite(client);

      if (outcome.ok) {
        setInvite(outcome.value);
      } else {
        setError(outcome.message);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen edges={NAVIGATOR_EDGES} align="top" scroll>
      <Pressable
        {...ringInner}
        accessibilityRole="button"
        accessibilityLabel="Report issue"
        onPress={() => navigation.navigate('Feedback', { fromScreen: 'Settings' })}
        style={({ pressed }) => [styles.reportTarget, pressScale(pressed, reduceMotion)]}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.reportPill,
              pressed && styles.reportPillPressed,
              pressFill(pressed, reduceMotion),
            ]}
          >
            <BugIcon
              size={18}
              color={pressed ? tokens.color.accentContrast : tokens.color.textPrimary}
            />
            <Text
              style={[
                styles.reportLabel,
                pressed && styles.reportLabelPressed,
                pressFill(pressed, reduceMotion),
              ]}
            >
              Report issue
            </Text>
          </View>
        )}
      </Pressable>

      {leftBanner ? <Banner key={leftBanner.id} message={leftBanner.message} /> : null}

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionLabel}>
          HOUSEHOLD
        </Text>

        {household.status === 'member' ? (
          <>
            <Text style={styles.householdName}>{household.household.name}</Text>

            <View style={styles.memberRow}>
              <Text style={styles.memberCount}>
                {household.memberCount === 1
                  ? 'Just you so far.'
                  : `${household.memberCount} members, all with equal access.`}
              </Text>
              <IconButton
                icon={(color) => <RefreshIcon color={color} />}
                accessibilityLabel="Refresh household"
                onPress={() => void runReload()}
                disabled={reloading}
              />
            </View>

            {reloadError ? <ErrorNote message={reloadError} /> : null}

            {invite ? (
              <Card>
                <Text accessibilityRole="header" style={styles.sectionLabel}>
                  INVITE CODE
                </Text>
                <Text
                  accessibilityLabel={`Invite code ${invite.code.split('').join(' ')}`}
                  style={styles.code}
                >
                  {invite.code}
                </Text>
                <Text style={styles.expiry}>
                  Works once, expires {formatExpiry(invite.expiresAt)}.
                </Text>
              </Card>
            ) : null}

            {error ? <ErrorNote message={error} /> : null}

            <PrimaryButton
              label={invite ? 'Generate another code' : 'Invite someone'}
              onPress={generate}
              busy={busy}
            />

            {leaveOpen ? (
              <LeaveCard
                text={leaveConfirmText({
                  householdName: household.household.name,
                  sharedListCount,
                  lastMember: household.memberCount === 1,
                })}
                copyLists={copyLists}
                onToggleCopy={() => setCopyLists((value) => !value)}
                leaving={leaving}
                error={leaveError}
                onConfirm={() => void confirmLeave()}
                onCancel={() => setLeaveOpen(false)}
                styles={styles}
              />
            ) : (
              <SecondaryButton label="Leave household" onPress={openLeave} />
            )}
          </>
        ) : (
          <>
            <Body>It’s just you for now. Your own lists work without a household.</Body>

            {reloadError ? <RetryNote message={reloadError} onRetry={runReload} /> : null}

            <ButtonRow>
              <PrimaryButton
                label="Create a household"
                onPress={() => navigation.navigate('HouseholdSetup', { mode: 'create' })}
              />
              <SecondaryButton
                label="Join household"
                onPress={() => navigation.navigate('HouseholdSetup', { mode: 'join' })}
              />
            </ButtonRow>
          </>
        )}
      </View>

      <SegmentedControl
        label="Appearance"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'system', label: 'System' },
        ]}
      />

      {/* `marginTop: 'auto'` inside the scroll content (which grows to the screen's
          height) pins this to the bottom on a short page and lets it follow the content
          on a long one. Non-interactive on purpose. */}
      <View style={styles.footer}>
        <Text style={styles.footerLine}>
          {`Cartel. v${appVersion} · ${buildChannelLabel[buildChannel]}`}
        </Text>
        <Text style={styles.footerLine}>
          {`© ${new Date().getFullYear()} HazardousSchematics.com`}
        </Text>
      </View>
    </Screen>
  );
}

/** The leave confirm card, composed here rather than widening `Confirm`: it needs a heading
 * and the optional copy tick, then the shared `ConfirmActions` in its `destructive` form. The
 * tick's words wrap, so they are not a `CheckRow` (one line, would clip at 375px): a 44pt
 * `Pressable` beside the circle toggles too, outside the tab order. */
function LeaveCard({
  text,
  copyLists,
  onToggleCopy,
  leaving,
  error,
  onConfirm,
  onCancel,
  styles,
}: {
  text: ReturnType<typeof leaveConfirmText>;
  copyLists: boolean;
  onToggleCopy: () => void;
  leaving: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View accessibilityRole="alert">
      <Card>
        <Text style={styles.leaveHeading}>{text.heading}</Text>
        <Body>{text.body}</Body>
        {text.copyLabel !== null ? (
          <View style={styles.copyRow}>
            <CheckTarget
              checked={copyLists}
              onToggle={onToggleCopy}
              accessibilityLabel={text.copyLabel}
              disabled={leaving}
            />
            <Pressable
              accessible={false}
              tabIndex={-1}
              disabled={leaving}
              onPress={onToggleCopy}
              style={styles.copyTarget}
            >
              <Text selectable={false} style={styles.copyLabel}>
                {text.copyLabel}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {error ? <ErrorNote message={error} /> : null}
        <ConfirmActions
          confirmLabel={text.confirmLabel}
          confirmText={text.confirmText}
          onConfirm={onConfirm}
          onCancel={onCancel}
          busy={leaving}
          destructive
        />
      </Card>
    </View>
  );
}

/** A plain outline glyph, single-use here (not a shared `ui.tsx` primitive, since
 * nothing else needs it). Stroke-only, never filled. */
function BugIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M9 4 L7 2 M15 4 L17 2" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx="12" cy="6" r="2.2" stroke={color} strokeWidth={1.6} />
      <Rect x="7" y="9" width="10" height="11" rx="5" stroke={color} strokeWidth={1.6} />
      <Path d="M12 9 V20" stroke={color} strokeWidth={1.6} />
      <Path
        d="M7 12 H3 M17 12 H21 M7 16 H3 M17 16 H21 M8 19 L5 21 M16 19 L19 21"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** The refresh glyph for the household's round button: an open circular arrow, drawn
 * at the weight of `HeaderIcons`. The button holds the accessible name. */
function RefreshIcon({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      accessible={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/**
 * Deliberately relative and coarse. An exact timestamp invites the reader to do
 * arithmetic; "in about 24 hours" is the only thing they actually need to know.
 */
function formatExpiry(expiresAt: string): string {
  const hours = Math.round(
    (new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60),
  );

  if (hours <= 0) {
    return 'shortly';
  }

  return hours === 1 ? 'in about an hour' : `in about ${hours} hours`;
}

// Local to this footer; `tokens.ts` has no monospace family and the palette file is not
// touched for one screen.
const footerFontFamily = Platform.select({
  web: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  ios: 'Menlo',
  default: 'monospace',
});

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    // Ghost pill at the standard size (#245 slice 4a-i), top right, matching
    // `SecondaryButton`. In flow, no elevation. The Pressable is the 44pt hit box; the
    // inner View is the drawn pill. The negative margin keeps the box from adding height.
    reportTarget: {
      alignSelf: 'flex-end',
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
      marginVertical: -tokens.space.xs,
      borderRadius: tokens.radius.pill,
    },
    reportPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.xs,
      minHeight: tokens.control.pillHeight,
      paddingHorizontal: tokens.control.pillPaddingX,
      borderWidth: 1,
      borderColor: tokens.color.border,
      borderRadius: tokens.radius.pill,
      backgroundColor: tokens.color.surface,
    },
    reportPillPressed: {
      backgroundColor: tokens.color.accent,
      borderColor: tokens.color.accent,
    },
    reportLabel: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.control,
      fontWeight: '600',
    },
    reportLabelPressed: {
      color: tokens.color.accentContrast,
    },
    section: {
      gap: tokens.space.sm,
    },
    sectionLabel: {
      fontSize: tokens.fontSize.caption,
      fontWeight: '600',
      letterSpacing: 1,
      color: tokens.color.textSecondary,
    },
    householdName: {
      fontSize: tokens.fontSize.title,
      fontWeight: '700',
      color: tokens.color.textPrimary,
    },
    leaveHeading: {
      fontSize: tokens.fontSize.body,
      fontWeight: '700',
      color: tokens.color.textPrimary,
    },
    copyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 0,
    },
    copyTarget: {
      flex: 1,
      minWidth: 0,
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
    },
    copyLabel: {
      paddingLeft: tokens.space.sm,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: tokens.space.sm,
    },
    memberCount: {
      flexShrink: 1,
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    code: {
      fontSize: tokens.fontSize.display,
      fontWeight: '700',
      letterSpacing: 4,
      color: tokens.color.accent,
    },
    expiry: {
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
    },
    footer: {
      marginTop: 'auto',
      paddingTop: tokens.space.md,
      alignItems: 'center',
      gap: tokens.space.xs,
    },
    footerLine: {
      fontFamily: footerFontFamily,
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
      textAlign: 'center',
    },
  });
}
