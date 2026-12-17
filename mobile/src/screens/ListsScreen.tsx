import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  Body,
  CheckTarget,
  Confirm,
  ConfirmActions,
  EmptyState,
  ErrorNote,
  Field,
  HeaderCircleButton,
  ListSummaryRow,
  NAVIGATOR_EDGES,
  PrimaryButton,
  Row,
  Screen,
  SecondaryButton,
} from '../components/ui';
import { BinIcon, DuplicateIcon } from '../components/HeaderIcons';
import { ChevronIcon } from '../components/ScopeIcon';
import { useLocations } from '../hooks/useLocations';
import type { ListsView } from '../hooks/useLists';
import type { Household } from '../lib/household';
import { duplicateListName } from '../lib/duplicateName';
import { LIST_NAME_MAX_LENGTH } from '../lib/listName';
import { CONFIRM_REMOVE_LIST_LABEL } from '../lib/listScreenActions';
import {
  SECTION_TITLES,
  groupListsByScope,
  listRowActions,
  rowPanelStillValid,
  sectionEmptyText,
  sectionHeaderLabel,
  showSharedSection,
  type RowPanel,
  type SectionKind,
} from '../lib/listsScreen';
import {
  addItems,
  attachLocation,
  createList,
  listSecondaryText,
  loadItems,
  removeList,
  type ListRow,
} from '../lib/lists';
import type { RootStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Lists'> & {
  client: SupabaseClient;
  view: ListsView;
  refresh: () => Promise<void>;
  household: Household | null;
};

/**
 * The lists index. Its own standalone page as of #22 — it was home for every
 * user from Slice 2 through Slice 9, but the Dashboard screen took that over,
 * and every navigation surface that used to reach this screen's siblings
 * from its header (Locations/History/Household) now goes through the global
 * bottom nav (#158, the hamburger menu of #24 before it) instead. `household` stays a prop here regardless: the
 * "share with {household}" checkbox in the composer below still needs it.
 *
 * #245 slice 3c: the lists show in two collapsible sections, Shared and Personal (both open
 * on mount, not remembered; Shared is hidden with no household and no shared lists). Each
 * row carries the Duplicate and Bin circles (moved off the list screen); one `rowPanel` at
 * a time opens under its row, never beside the New list composer. Duplicate shares the
 * composer's `busy` and `busyRef`.
 */
export function ListsScreen({
  client,
  household,
  navigation,
  refresh,
  view,
}: Props) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const { view: locationsView } = useLocations(client);
  const [composing, setComposing] = useState(false);
  const [name, setName] = useState('');
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The one row's Duplicate or Remove panel, and Duplicate's fields (#245 slice 3c).
  const [rowPanel, setRowPanel] = useState<RowPanel | null>(null);
  const [copyName, setCopyName] = useState('');
  const [copyShared, setCopyShared] = useState(false);
  const [open, setOpen] = useState<Record<SectionKind, boolean>>({ shared: true, personal: true });
  // `busy` is React state, batched: several keydown-triggered `submit()` calls fired
  // in the same synchronous burst (a fast typist double-hitting Return) all read the
  // same stale `busy === false` from their closures before any render flushes, so a
  // state check alone never trips. This ref is set synchronously inside `submit()`
  // itself, before anything async happens, purely for that re-entrancy guard — `busy`
  // state stays the source of truth for everything UI-facing (button disabling).
  const busyRef = useRef(false);

  function closeRowPanel() {
    setRowPanel(null);
    setCopyName('');
    setCopyShared(false);
  }

  // The user's own X: closes the panel and drops its error (the partial-failure paths close
  // the panel with `closeRowPanel` instead, so their error survives).
  function cancelRowPanel() {
    setError(null);
    closeRowPanel();
  }

  function beginComposing() {
    setError(null);
    closeRowPanel();
    setName('');
    setShared(false);
    setComposing(true);
  }

  function cancelComposing() {
    setError(null);
    setComposing(false);
  }

  async function submit() {
    // The button is disabled on an empty name, but the keyboard's return key is not.
    // `lists.name` carries a length check, and an empty one comes back as raw
    // constraint prose that `humanise` has no mapping for.
    if (name.trim().length === 0 || busy || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);

    const outcome = await createList(
      client,
      name,
      shared && household ? household.id : null,
    );

    if (!outcome.ok) {
      busyRef.current = false;
      setBusy(false);
      setError(outcome.message);
      return;
    }

    // Awaited before navigating, not after. The detail screen reads its list's name
    // and scope out of this same loaded index, so a list that is not in it yet reads
    // there as a list that does not exist.
    await refresh();

    busyRef.current = false;
    setBusy(false);
    setComposing(false);
    setName('');
    setShared(false);
    navigation.navigate('ListDetail', { listId: outcome.value });
  }

  function openRowPanel(list: ListRow, kind: RowPanel['kind']) {
    // A re-tap on the open panel's circle does nothing, so a typed name survives.
    if (rowPanel?.listId === list.id && rowPanel.kind === kind) {
      return;
    }

    setError(null);
    setComposing(false);
    setCopyShared(false);
    setCopyName(
      kind === 'duplicate'
        ? duplicateListName(
            list.name,
            view.status === 'loaded' ? view.lists.map((candidate) => candidate.name) : [],
            LIST_NAME_MAX_LENGTH,
          )
        : '',
    );
    setRowPanel({ listId: list.id, kind });
  }

  function toggleSection(kind: SectionKind, groupLists: ListRow[]) {
    setError(null);
    if (open[kind] && rowPanel && groupLists.some((list) => list.id === rowPanel.listId)) {
      closeRowPanel();
    }
    setOpen({ ...open, [kind]: !open[kind] });
  }

  async function submitDuplicate(list: ListRow) {
    if (copyName.trim().length === 0 || busy || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {
      const loaded = await loadItems(client, list.id);

      if (!loaded.ok) {
        setError(loaded.message);
        return;
      }

      // The index count can be stale (another member removed the last item): nothing to copy.
      if (loaded.value.length === 0) {
        setError('That list has nothing on it to copy.');
        return;
      }

      const created = await createList(
        client,
        copyName,
        copyShared && household ? household.id : null,
      );

      if (!created.ok) {
        setError(created.message);
        return;
      }

      const newListId = created.value;
      const added = await addItems(
        client,
        newListId,
        loaded.value.map((item) => ({ name: item.name, quantity: item.quantity })),
        null,
      );

      if (!added.ok) {
        // The new, empty list exists: show it, with the error.
        setError(added.message);
        closeRowPanel();
        await refresh();
        return;
      }

      if (list.locationId !== null) {
        const attached = await attachLocation(client, newListId, list.locationId);

        if (!attached.ok) {
          setError(attached.message);
          closeRowPanel();
          await refresh();
          return;
        }
      }

      await refresh();
      closeRowPanel();
      navigation.navigate('ListDetail', { listId: newListId });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function confirmRemove(list: ListRow) {
    if (busy || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {
      const outcome = await removeList(client, list.id);

      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }

      await refresh();
      closeRowPanel();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  // Lists are reusable (#89), so every loaded list shows, in `loadLists()`'s order
  // (most recently touched first).
  const lists = view.status === 'loaded' ? view.lists : [];

  const listIds = lists.map((list) => list.id);
  const listIdsKey = listIds.join(',');

  // The panel's list is gone (removed, or a refresh dropped it): close the panel.
  useEffect(() => {
    if (!rowPanelStillValid(rowPanel, listIdsKey === '' ? [] : listIdsKey.split(','))) {
      closeRowPanel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowPanel, listIdsKey]);

  const grouped = groupListsByScope(lists);
  const inHousehold = household !== null;

  const storeNames = useMemo(
    () =>
      new Map(
        locationsView.status === 'loaded'
          ? locationsView.locations.map((location) => [location.id, location.name] as const)
          : [],
      ),
    [locationsView],
  );

  function renderRowPanel(list: ListRow) {
    if (rowPanel === null || rowPanel.listId !== list.id) {
      return null;
    }

    return (
      <View style={styles.panel}>
        {rowPanel.kind === 'duplicate' ? (
          <>
            <Field
              label="New list name"
              value={copyName}
              onChangeText={setCopyName}
              autoCapitalize="sentences"
              autoFocus
              maxLength={LIST_NAME_MAX_LENGTH}
              editable={!busy}
              onSubmitEditing={() => void submitDuplicate(list)}
              returnKeyType="done"
            />
            {household ? (
              <Row
                label={`Share with ${household.name}`}
                leading={
                  <CheckTarget
                    checked={copyShared}
                    onToggle={() => setCopyShared(!copyShared)}
                    accessibilityLabel={`Share with ${household.name}`}
                    disabled={busy}
                  />
                }
              />
            ) : null}
            {error ? <ErrorNote message={error} /> : null}
            <ConfirmActions
              confirmLabel="Create list"
              onConfirm={() => void submitDuplicate(list)}
              onCancel={cancelRowPanel}
              busy={busy}
              confirmDisabled={copyName.trim().length === 0}
            />
          </>
        ) : (
          <>
            {error ? <ErrorNote message={error} /> : null}
            <Confirm
              message="Removing this list takes it off your Lists screen for good, along with everything on it. This can’t be undone."
              confirmLabel={CONFIRM_REMOVE_LIST_LABEL}
              onConfirm={() => void confirmRemove(list)}
              onCancel={cancelRowPanel}
              busy={busy}
              destructive
            />
          </>
        )}
      </View>
    );
  }

  function renderSection(kind: SectionKind, groupLists: ListRow[]) {
    const expanded = open[kind];

    return (
      <View key={kind} style={styles.section}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sectionHeaderLabel(kind, groupLists.length)}
          accessibilityState={{ expanded }}
          onPress={() => toggleSection(kind, groupLists)}
          style={styles.sectionHeader}
        >
          <Text style={styles.sectionTitle}>{SECTION_TITLES[kind]}</Text>
          <Text style={styles.sectionCount}>{groupLists.length}</Text>
          <ChevronIcon expanded={expanded} />
        </Pressable>
        {expanded
          ? groupLists.length === 0
            ? <Body>{sectionEmptyText(kind, inHousehold)}</Body>
            : groupLists.map((list) => {
                const secondary = listSecondaryText(
                  list,
                  list.locationId ? (storeNames.get(list.locationId) ?? null) : null,
                );

                return (
                  <View key={list.id} style={styles.listBlock}>
                    <ListSummaryRow
                      name={list.name}
                      secondary={secondary}
                      accessibilityLabel={`${list.name}, ${secondary}`}
                      actions={
                        <View style={styles.rowActions}>
                          {listRowActions({
                            name: list.name,
                            itemCount: list.itemCount,
                            busy,
                          }).map((action) => (
                            <HeaderCircleButton
                              key={action.key}
                              icon={(color) =>
                                action.key === 'duplicate' ? (
                                  <DuplicateIcon color={color} />
                                ) : (
                                  <BinIcon color={color} />
                                )
                              }
                              accessibilityLabel={action.label}
                              disabled={action.disabled}
                              onPress={() => openRowPanel(list, action.key)}
                            />
                          ))}
                        </View>
                      }
                      onPress={() => navigation.navigate('ListDetail', { listId: list.id })}
                    />
                    {renderRowPanel(list)}
                  </View>
                );
              })
          : null}
      </View>
    );
  }

  return (
    <Screen edges={NAVIGATOR_EDGES} align="top" scroll>
      {view.status === 'loading' ? (
        <ActivityIndicator color={tokens.color.accent} size="large" />
      ) : null}

      {view.status === 'error' ? <ErrorNote message={view.message} /> : null}

      {view.status === 'error' ? (
        <SecondaryButton label="Try again" onPress={() => void refresh()} />
      ) : null}

      {lists.length > 0
        ? (['shared', 'personal'] as const).map((kind) =>
            kind === 'shared' && !showSharedSection(inHousehold, grouped.shared.length)
              ? null
              : renderSection(kind, grouped[kind]),
          )
        : null}

      {error && rowPanel === null ? <ErrorNote message={error} /> : null}

      {composing ? (
        <View style={styles.composer}>
          <Field
            label="List name"
            value={name}
            onChangeText={setName}
            placeholder="Weekly shop"
            autoCapitalize="sentences"
            autoFocus
            maxLength={60}
            onSubmitEditing={submit}
            returnKeyType="done"
            blurOnSubmit={false}
          />
          {household ? (
            // A checkbox rather than a pair of buttons: there are two scopes, one of
            // them is the default, and the difference between them is whether other
            // people can see the list. That is a thing you opt into, and saying so in
            // the household's own name is shorter than explaining what "Household"
            // would have meant.
            <Row
              label={`Share with ${household.name}`}
              leading={
                <CheckTarget
                  checked={shared}
                  onToggle={() => setShared(!shared)}
                  accessibilityLabel={`Share with ${household.name}`}
                  disabled={busy}
                />
              }
            />
          ) : null}
          <ConfirmActions
            confirmLabel="Create list"
            onConfirm={submit}
            onCancel={cancelComposing}
            busy={busy}
            confirmDisabled={name.trim().length === 0}
            keepFocus
          />
        </View>
      ) : view.status === 'loaded' && lists.length === 0 ? (
        <EmptyState
          heading="No lists yet."
          body={
            household
              ? 'Make one for yourself, or one the whole household can see.'
              : 'Make one for yourself. You can share it with a household later.'
          }
          actionLabel="New list"
          onAction={beginComposing}
        />
      ) : null}

      {view.status === 'loaded' && !composing && lists.length > 0 ? (
        // Same labelled pill as Home, under the lists (circle row reverted 16 Dec 2026).
        <PrimaryButton label="New list" onPress={beginComposing} />
      ) : null}
    </Screen>
  );
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    composer: {
      gap: tokens.space.sm,
    },
    section: {
      gap: tokens.space.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.sm,
      minHeight: tokens.minTouchTarget,
    },
    sectionTitle: {
      fontSize: tokens.fontSize.body,
      fontWeight: '600',
      color: tokens.color.textPrimary,
    },
    sectionCount: {
      flex: 1,
      fontSize: tokens.fontSize.caption,
      color: tokens.color.textSecondary,
    },
    listBlock: {
      gap: tokens.space.sm,
    },
    rowActions: {
      flexDirection: 'row',
      gap: tokens.space.sm,
    },
    panel: {
      gap: tokens.space.sm,
    },
  });
}
