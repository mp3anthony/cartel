import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  Banner,
  Body,
  ErrorNote,
  NAVIGATOR_EDGES,
  RetryNote,
  Screen,
  SecondaryButton,
} from '../components/ui';
import type { DonutSegment } from '../components/DonutChart';
import { HomeGraphs } from '../components/HomeGraphs';
import { HomeHero } from '../components/HomeHero';
import { Spinner } from '../components/Spinner';
import { StoreBadge } from '../components/StoreBadge';
import { StoresRow, type StoresRowEntry } from '../components/StoresRow';
import type { ListsView } from '../hooks/useLists';
import { useLocations } from '../hooks/useLocations';
import { useShopSessions } from '../hooks/useShopSessions';
import { requestLocation } from '../lib/geolocation';
import type { Household } from '../lib/household';
import {
  clearHomeConfirmation,
  peekHomeConfirmation,
  type HomeConfirmation,
} from '../lib/homeConfirmation';
import { attachLocation, createList } from '../lib/lists';
import {
  findNearbyLocations,
  NEARBY_RADIUS_M,
  roundToNearest10,
  type LocationRow,
  type NearbyLocation,
} from '../lib/locations';
import { loadShopSessionStats, type ShopSessionStats } from '../lib/shopSessions';
import type { RootStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

type NearbyState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'denied' }
  | { status: 'error'; message: string }
  | { status: 'found'; results: NearbyLocation[] };

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'> & {
  client: SupabaseClient;
  listsView: ListsView;
  onListsChanged: () => Promise<void>;
  household: Household | null;
};

/**
 * Home, as the #110 dashboard (#144, #145): a hero, a Stores row, two graph tiles ("Where you
 * shop" and "How often you shop", `HomeGraphs`). Tapping a tile opens its graph in a
 * pop-up card (#215). The graphs animate on mount (each pop-up chart when it opens), once per
 * mount, never when the history is refetched. Recent activity was removed in #214; History
 * lives in the nav.
 *
 * Hero: one card per shop in progress (a list with at least one ticked item, #89), read
 * straight off `listsView`, whose counts stay live through the lists channel. With none, the
 * hero is a "Start a shop" card (New list and Nearby stores, an equal-width pair), so Home is never empty.
 *
 * Stores row: stores in the shop history, most-shopped first, then any store attached to one
 * of the user's lists, in list order. A tap does what "Start shopping here" in the "Where you
 * shop" pop-up does: start or continue a shop there. It does not open the Store page.
 *
 * Every section after the hero renders nothing (not an empty card) when it has nothing to
 * show: a dashboard that reserves space for every widget reads as broken on a fresh account.
 * `stats` is `null` while loading, not empty, so a not-yet-fetched result does not
 * briefly hide a section for a household with real data.
 *
 * Failed loads (#287 slice 6): if the lists fail, the page is the error and "Try again"
 * (under the confirmation banner), so nobody starts a second list for a store already being
 * shopped. If stores, shop history or its counts fail, one note with "Try again" sits under
 * the hero; while stores are failed the graphs are hidden (their rows would name a new list
 * after "a store").
 *
 * The nearby check is passive (the #23 Problem Agreement): it runs only on a tap, never on
 * mount or focus, because a location permission prompt on every cold open would surprise.
 * Its denied/error states stay scoped to the hero card and never touch `error`. The Nearby
 * button stays in place and reads "Check again" once a check has completed; the radius is
 * the shared `NEARBY_RADIUS_M` (2 km, #213).
 *
 * After a shop ends (#103) the user lands here with a one-time confirmation `Banner` above the
 * rest, read from `lib/homeConfirmation` on focus and cleared on blur, so it never reappears on
 * returning to Home or after a reload.
 *
 * Pending corrections no longer appear here; they live only in the Store's Item catalog
 * ("Proposed: X").
 */
export function DashboardScreen({
  client,
  navigation,
  listsView,
  onListsChanged,
  household,
}: Props) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const { view: locationsView, refresh: refreshLocations } = useLocations(client);
  const { view: shopSessionsView, refresh: refreshSessions } = useShopSessions(client);

  const [stats, setStats] = useState<ShopSessionStats | null>(null);
  // State is for the spinner only; the re-entry guard is the ref (set synchronously).
  const [busyLocationId, setBusyLocationId] = useState<string | null>(null);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  // The one-time confirmation after a shop ends (#103); null when there is none.
  const [confirmation, setConfirmation] = useState<HomeConfirmation | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  // Entirely separate from `error` on purpose: a denied location permission stays scoped
  // to the hero card and never touches any other section's state.
  const [nearbyState, setNearbyState] = useState<NearbyState>({ status: 'idle' });
  // Re-entry guard for the Nearby check (a ref, set synchronously) and whether a check has
  // completed once, which switches the button's label to "Check again".
  const nearbyBusyRef = useRef(false);
  const [hasChecked, setHasChecked] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const entry = peekHomeConfirmation();
      setConfirmation(entry);
      if (entry) {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      }
    }, []),
  );

  useEffect(() => {
    return navigation.addListener('blur', () => {
      clearHomeConfirmation();
      setConfirmation(null);
    });
  }, [navigation]);

  // Cleared only by a success, so the note stays up while "Try again" is waiting.
  const [statsFailed, setStatsFailed] = useState(false);
  // As in `useShopSessions`: an older, slower call must not overwrite a newer one.
  const statsSeq = useRef(0);
  const refreshStats = useCallback(async () => {
    const seq = ++statsSeq.current;
    const outcome = await loadShopSessionStats(client);
    if (seq !== statsSeq.current) {
      return;
    }
    if (outcome.ok) {
      setStats(outcome.value);
    }
    setStatsFailed(!outcome.ok);
  }, [client]);

  // Re-runs when the shop history changes (finishing a shop adds a session), so the Stores
  // row and donut update on returning to Home without a remount.
  const sessionsKey =
    shopSessionsView.status === 'loaded'
      ? shopSessionsView.sessions.map((s) => s.id).join(',')
      : null;

  useEffect(() => {
    if (sessionsKey !== null) {
      void refreshStats();
    }
  }, [refreshStats, sessionsKey]);

  // A failed shop-history load (the sessions or the counts) must not hide the Stores row for
  // stores on the user's lists: treat it as an empty history so they still appear.
  const sessionsFailed = shopSessionsView.status === 'error';
  const historyFailed = sessionsFailed || statsFailed;
  useEffect(() => {
    if (historyFailed) {
      setStats((prev) => prev ?? { locationCounts: [], shops: [] });
    }
  }, [historyFailed]);

  const storeById = useMemo(() => {
    const map = new Map<string, LocationRow>();
    if (locationsView.status === 'loaded') {
      for (const location of locationsView.locations) {
        map.set(location.id, location);
      }
    }
    return map;
  }, [locationsView]);

  const locationName = (locationId: string): string => storeById.get(locationId)?.name ?? 'a store';
  const locationChain = (locationId: string) => storeById.get(locationId)?.chain ?? null;

  // In progress = at least one ticked item, recorded or not (#89).
  const inProgressLists =
    listsView.status === 'loaded' ? listsView.lists.filter((list) => list.checkedCount > 0) : [];

  // Shop history first (most-shopped first), then stores on the user's lists in list order
  // (most recent activity first), deduped. Built once the counts have loaded, so the row
  // does not grow after first paint.
  const storesRowEntries = useMemo<StoresRowEntry[]>(() => {
    if (stats === null) {
      return [];
    }
    const ids: string[] = [];
    const seen = new Set<string>();
    const add = (id: string | null) => {
      if (id && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    };
    [...stats.locationCounts].sort((a, b) => b.count - a.count).forEach((entry) => add(entry.locationId));
    if (listsView.status === 'loaded') {
      [...listsView.lists]
        .sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt))
        .forEach((list) => add(list.locationId));
    }
    return ids.flatMap((id) => {
      const store = storeById.get(id);
      return store ? [{ id, name: store.name, chain: store.chain }] : [];
    });
  }, [stats, listsView, storeById]);

  // `storeName` is for a store the index does not hold (the stores failed to load).
  async function startOrContinueAtLocation(
    locationId: string,
    storeName: string = locationName(locationId),
  ) {
    if (busyRef.current) {
      return;
    }

    // Already shopping this store: go straight there rather than starting a second,
    // redundant list at the same location.
    const existing =
      listsView.status === 'loaded'
        ? listsView.lists.find((list) => list.locationId === locationId && list.checkedCount > 0)
        : undefined;

    if (existing) {
      navigation.navigate('ListDetail', { listId: existing.id });
      return;
    }

    busyRef.current = true;
    setBusyLocationId(locationId);
    setError(null);

    try {
      // Personal by default, matching the manual composer's own starting state
      // (ListsScreen's `beginComposing`); renameable/promotable afterward like any other.
      const name = `${storeName} · ${formatToday()}`;
      const createOutcome = await createList(client, name, null);

      if (!createOutcome.ok) {
        setError(createOutcome.message);
        return;
      }

      const newListId = createOutcome.value;
      const attachOutcome = await attachLocation(client, newListId, locationId);

      if (!attachOutcome.ok) {
        setError(attachOutcome.message);
        return;
      }

      await onListsChanged();
      navigation.navigate('ListDetail', { listId: newListId });
    } finally {
      busyRef.current = false;
      setBusyLocationId(null);
    }
  }

  /**
   * Runs only on a tap, never on mount, never on focus (see the header comment).
   */
  async function checkNearby() {
    if (nearbyBusyRef.current) {
      return;
    }
    nearbyBusyRef.current = true;
    setNearbyState({ status: 'checking' });

    try {
      const perm = await requestLocation();

      if (perm.status === 'denied') {
        setNearbyState({ status: 'denied' });
        return;
      }

      if (perm.status === 'error') {
        setNearbyState({ status: 'error', message: perm.message });
        return;
      }

      const nearby = await findNearbyLocations(client, perm.lat, perm.lng, NEARBY_RADIUS_M);

      if (!nearby.ok) {
        setNearbyState({ status: 'error', message: nearby.message });
        return;
      }

      setNearbyState({ status: 'found', results: nearby.value });
    } finally {
      nearbyBusyRef.current = false;
      setHasChecked(true);
    }
  }

  const chartSegments = useMemo<DonutSegment[]>(
    () =>
      (stats?.locationCounts ?? []).map((entry) => ({
        key: entry.locationId,
        label: storeById.get(entry.locationId)?.name ?? 'a store',
        value: entry.count,
        chain: storeById.get(entry.locationId)?.chain ?? null,
      })),
    [stats, storeById],
  );

  const loadingCore =
    listsView.status === 'loading' ||
    locationsView.status === 'loading' ||
    shopSessionsView.status === 'loading';

  if (loadingCore) {
    return (
      <Screen edges={NAVIGATOR_EDGES}>
        <Spinner size="large" label="Loading Home" />
      </Screen>
    );
  }

  const storesFailed = locationsView.status === 'error';

  // "Try again" after a failed load: one tap reloads everything here that is in error. A
  // successful history reload re-reads the counts itself (`sessionsKey`).
  const retryLoads = () =>
    Promise.all([
      listsView.status === 'error' ? onListsChanged() : null,
      storesFailed ? refreshLocations() : null,
      sessionsFailed ? refreshSessions() : statsFailed ? refreshStats() : null,
    ]);

  const banner = confirmation ? (
    <Banner key={confirmation.id} message={confirmation.message} />
  ) : null;

  // The banner stays, or "Shop recorded" would be lost after a finish.
  if (listsView.status === 'error') {
    return (
      <Screen edges={NAVIGATOR_EDGES}>
        {banner}
        <RetryNote message={listsView.message} onRetry={retryLoads} />
      </Screen>
    );
  }

  // Always rendered, in place: it reads "Check again" once a check has completed (also while
  // re-checking, so it does not flip back), and is disabled while a check runs.
  const nearbyButton = (
    <SecondaryButton
      fullWidth
      label={hasChecked ? 'Check again' : 'Nearby stores'}
      disabled={nearbyState.status === 'checking'}
      onPress={() => void checkNearby()}
    />
  );

  // The outer View is a polite live region so a screen reader hears the outcome.
  const nearbyResults = (
    <View style={styles.nearby} accessibilityLiveRegion="polite" aria-live="polite">
      {nearbyState.status === 'idle' ? null : nearbyState.status === 'checking' ? (
        <Spinner label="Checking for nearby stores" />
      ) : nearbyState.status === 'denied' ? (
        <Body>Location Services isn't available, so nearby stores can't be checked this session.</Body>
      ) : nearbyState.status === 'error' ? (
        <ErrorNote message={nearbyState.message} />
      ) : nearbyState.results.length === 0 ? (
        <Body>No stores nearby right now.</Body>
      ) : (
        nearbyState.results.map((result) => (
          <NearbyStoreRow
            key={result.id}
            chain={locationChain(result.id)}
            name={result.name}
            distance={`${roundToNearest10(result.distanceM)}m away`}
            onPress={() => void startOrContinueAtLocation(result.id, result.name)}
          />
        ))
      )}
    </View>
  );

  return (
    <Screen edges={NAVIGATOR_EDGES} align="top" scroll scrollRef={scrollRef}>
      {banner}
      {error ? <ErrorNote message={error} /> : null}

      <HomeHero
        inProgress={inProgressLists}
        storeFor={(locationId) => {
          if (!locationId) {
            return null;
          }
          const store = storeById.get(locationId);
          // An attached store the index does not hold is still a store, not "No store".
          return store ? { name: store.name, chain: store.chain } : { name: 'A store', chain: null };
        }}
        household={household}
        onResume={(listId) => navigation.navigate('ListDetail', { listId })}
        onNewList={() => navigation.navigate('Lists')}
        nearby={{ button: nearbyButton, results: nearbyResults }}
      />

      {storesFailed || historyFailed ? (
        <RetryNote
          message={
            storesFailed && historyFailed
              ? "Your stores and shop history couldn't load."
              : storesFailed
                ? "Your stores couldn't load."
                : "Your shop history couldn't load."
          }
          onRetry={retryLoads}
        />
      ) : null}

      {storesRowEntries.length > 0 ? (
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionLabel}>
            Stores
          </Text>
          <StoresRow
            stores={storesRowEntries}
            busyId={busyLocationId}
            onPress={(id) => void startOrContinueAtLocation(id)}
          />
        </View>
      ) : null}

      {!storesFailed && stats !== null && stats.shops.length > 0 ? (
        <HomeGraphs
          segments={chartSegments}
          shops={stats.shops}
          onStorePress={(locationId) => void startOrContinueAtLocation(locationId)}
          onShowHistory={(params) => navigation.navigate('History', params)}
        />
      ) : null}
    </Screen>
  );
}

/** A nearby store: the name wraps in full, with the distance underneath. */
function NearbyStoreRow({
  chain,
  name,
  distance,
  onPress,
}: {
  chain: string | null;
  name: string;
  distance: string;
  onPress: () => void;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${distance}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <StoreBadge chain={chain} />
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{name}</Text>
        <Text style={styles.rowSecondary}>{distance}</Text>
      </View>
    </Pressable>
  );
}

function formatToday(): string {
  return new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    section: {
      gap: tokens.space.sm,
    },
    sectionLabel: {
      color: tokens.color.textPrimary,
      fontSize: tokens.fontSize.body,
      fontWeight: '700',
    },
    nearby: {
      gap: tokens.space.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.md,
      minHeight: tokens.minTouchTarget,
      paddingHorizontal: tokens.space.md,
      paddingVertical: tokens.space.sm,
      backgroundColor: tokens.color.surface,
      borderRadius: tokens.radius.md,
    },
    rowPressed: {
      backgroundColor: tokens.color.surfaceSunken,
    },
    rowText: {
      flex: 1,
      minWidth: 0,
      gap: tokens.space.xs,
    },
    rowTitle: {
      fontSize: tokens.fontSize.body,
      color: tokens.color.textPrimary,
    },
    rowSecondary: {
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
    },
  });
}
