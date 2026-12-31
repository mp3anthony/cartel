import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { SupabaseClient } from '@supabase/supabase-js';

import {
  AddCircle,
  Banner,
  Body,
  ButtonRow,
  CompactItemRow,
  Confirm,
  EmptyState,
  ErrorNote,
  Field,
  HeaderCircleButton,
  InlineRowEditor,
  NAVIGATOR_EDGES,
  PrimaryButton,
  QuantityControl,
  QuantityEditor,
  RetryNote,
  RowConfirm,
  Screen,
  SecondaryButton,
} from '../components/ui';
import { CloseIcon } from '../components/HeaderIcons';
import { ItemLocationPicker } from '../components/ItemLocationPicker';
import { ListNameHeading } from '../components/ListNameHeading';
import { ReorderableList } from '../components/ReorderableList';
import { DragHandleIcon } from '../components/RowIcons';
import { ScopeIcon } from '../components/ScopeIcon';
import { ScopeToggle } from '../components/ScopeToggle';
import { Spinner } from '../components/Spinner';
import { useListItems } from '../hooks/useListItems';
import { useListNameEditor } from '../hooks/useListNameEditor';
import { useQuantityStepper } from '../hooks/useQuantityStepper';
import type { ListsView } from '../hooks/useLists';
import { useLocationItems } from '../hooks/useLocationItems';
import { useLocations } from '../hooks/useLocations';
import { usePageScroll } from '../hooks/usePageScroll';
import { isPageError, rowErrorFor, useScreenError, type ErrorAt } from '../hooks/useScreenError';
import type { Household, Outcome } from '../lib/household';
import { foldItemName } from '../lib/itemName';
import { MISSING_LOCATION_TITLE, usedAisleNumbers } from '../lib/itemLocationPicker';
import { parseLayoutLabel } from '../lib/layoutOrder';
import {
  CLOSE_STORE_OPTIONS_LABEL,
  CONFIRM_SHARE_LIST_LABEL,
  SHARED_IS_ONE_WAY_NOTE,
  START_SHOPPING_LABEL,
  STORE_OPTIONS_LABEL,
  scopeToggle,
  type ListPanel,
} from '../lib/listScreenActions';
import { sectionForItemName, tagItemLocation } from '../lib/locationItems';
import { voteLocationItemCorrection } from '../lib/locationItemVotes';
import {
  addOrBumpItem,
  attachLocation,
  findNameClash,
  MAX_QUANTITY,
  moveItem,
  promoteList,
  removeItem,
  renameItem,
  renameList,
  setChecked,
  type ListItemRow,
} from '../lib/lists';
import { backToLists } from '../navigation/backToLists';
import type { RootStackParamList } from '../navigation/types';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'ListDetail'> & {
  client: SupabaseClient;
  lists: ListsView;
  onListsChanged: () => Promise<void>;
  inHousehold: boolean;
  household: Household | null;
};

/**
 * One list, and everything you can do to it.
 *
 * The list's own name and scope come from the loaded index rather than a query of
 * their own, which is also what makes the not-found case answerable: RLS returns no
 * row for a list the caller cannot see, so a stale deep link, a foreign id and a
 * removed list are the same absence, and none of them can be told apart by asking
 * again.
 *
 * The list's own name is the heading (`ListNameHeading`, #245 slice 2): tap it to rename in
 * place through `useListNameEditor`. Above it sits the scope switch (#245 slice 3c,
 * `ScopeToggle`; a static person icon when there is no household): house side on a personal
 * list opens the Share confirm in the panel slot, person side on a shared list shows the
 * one-way note (a shared list cannot go back, ADR 0006). Under the name sit "Shopping at X"
 * and the equal-size "Start shopping" and "Store options" pair; Store options opens one panel
 * (`listPanel`, `lib/listScreenActions.ts`) with Change store, Remove store and an X on one
 * row. Only one panel is ever open, and never beside an open editor. Duplicate and Remove live
 * on the Lists screen's rows.
 *
 * Items render as `CompactItemRow`s (#80, under #76), the same density as Shopping
 * Mode. Issue #102 slice 2 retired the pencil: the check circle ticks, tapping the name
 * turns that one row into an `InlineRowEditor` (rename field, then the X and tick pair), and a pin, shown only
 * when a store is attached, opens the Item location picker (#154: chips, no typing; its
 * "Missing one? Tell us" link opens Feedback with the Store attached) in a location mode.
 * Only one row is edited at a time (`editingId` plus `editingMode`; `editingName` is the
 * rename draft only). A pick tags the item when it has no section at
 * this store yet and proposes a correction when it has, the same two writes Shopping
 * Mode makes. No section pill here, which keeps room for the quantity control (#111).
 * A rename onto another item's name (same fold) is refused in the error note and the
 * editor stays open with the draft (#106).
 *
 * Errors (#287 slice 6, `useScreenError`): a failed item rename or quantity change shows
 * under its row ("Try again" re-saves the name while that editor is open; "Reload" only
 * reads, a quantity change is never resent), a failed list rename under the name editor,
 * and every other write error above the items. A failed load has its own "Try again".
 *
 * Issue #111: each row carries a `QuantityControl` (a "+" at 1, a "×N" chip above it)
 * through the row's `stepper` slot; the chip opens `QuantityEditor` ("− N + tick") in the
 * row's `editor` slot. `quantityEditingId` is one more single slot, mutually exclusive
 * with `editingId` and `confirmingRemoveId`, and it turns dragging off like they do.
 * Quantity writes go through `useQuantityStepper`, deliberately not `mutate()`: that
 * guard drops a tap that lands during a write, and a quantity tap must never be lost.
 * The stepper never toggles check; one tick covers the whole quantity.
 *
 * Issue #102: "×" now sits on the row itself, in place of the old pencil position, and opens an inline
 * `RowConfirm` ("Remove {item}?") in that row's place. It used to live on the editor's
 * second line, whose field is `autoFocus`; the leading guess for "the x did nothing" is
 * that a tap there closed the iOS keyboard, the layout shifted and the tap was lost
 * (not reproduced, see docs/lessons.md). `confirmingRemoveId` is a single slot,
 * mutually exclusive with `editingId`, and a removal confirms through the same
 * `mutate()` as every other write. A confirm for an item that another member removed
 * meanwhile is dropped by the effect below.
 *
 * Issue #102 slice 3: a drag handle on each row (`ReorderableList`) replaces the ↑ ↓
 * buttons. A drop writes one `moveItem` between the neighbours' current positions.
 * `pendingOrder` holds the dropped order on screen for the round trip, so the row does
 * not snap back to its old slot before the reload lands; it is cleared once the write
 * settles, success or not. Dragging is off while a write is in flight, an editor is
 * open, or a removal is being confirmed.
 */
export function ListDetailScreen({
  client,
  household,
  inHousehold,
  lists,
  navigation,
  onListsChanged,
  route,
}: Props) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const { listId } = route.params;
  const { view, refresh } = useListItems(client, listId);
  // Resolves the attached location's display name only — attaching/detaching itself
  // is a plain write on the `lists` row via attachLocation(), not anything this hook
  // owns. No `refresh` taken from here: nothing on this screen creates a location.
  const { view: locationsView } = useLocations(client);

  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  // What the one open editor is for: the item's name, or its location at the attached
  // store. `editingName` holds the draft text for either.
  const [editingMode, setEditingMode] = useState<'rename' | 'location'>('rename');
  // The one list-level panel open under the heading, or null (#245 slice 3b).
  const [listPanel, setListPanel] = useState<ListPanel | null>(null);
  // The one-way note shown after tapping the person side of a shared list (#245 slice 3c).
  const [oneWayNote, setOneWayNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const { error, setError, clearListNameError, clearIfSame } = useScreenError();
  // The note under the composer after an add that bumped an existing item (#111), or null.
  // Kept until the next add or tick; no timer. `id` makes each note a fresh Banner.
  const [bumpNote, setBumpNote] = useState<{ id: number; text: string; capped: boolean } | null>(
    null,
  );
  // Quantity writes are their own optimistic, never-dropped path, not `mutate()` (#111).
  const { quantityOf, step } = useQuantityStepper({ client, view, refresh, setError });
  // The one row showing the quantity editor ("− N + tick"); mutually exclusive with
  // `editingId` and `confirmingRemoveId`.
  const [quantityEditingId, setQuantityEditingId] = useState<string | null>(null);
  // `busy` is React state, batched: several keydown-triggered `add()` calls fired in
  // the same synchronous burst (a fast typist double-hitting Return) all read the same
  // stale `busy === false` from their closures before any render flushes, so a state
  // check alone never trips. This ref is set synchronously inside `add()` itself,
  // before anything async happens, purely for that re-entrancy guard — `busy` state
  // stays the source of truth for everything UI-facing (button disabling, spinners).
  const busyRef = useRef(false);
  // Same idea for `mutate()` itself: the row editor's arrows and ✓ stay tappable
  // between a tap and the next render, so a fast double-tap on ↓ would otherwise fire
  // two moves computed from the same stale neighbours. Separate from `busyRef` so
  // `add()`, which holds that one across its own `mutate()` call, doesn't block itself.
  const mutatingRef = useRef(false);
  // Mirrors `editingId` synchronously so a write that resolves later can tell whether
  // its own row's editor is still the open one (see `finishEditing`).
  const editingIdRef = useRef<string | null>(null);
  // The one row showing "Remove {item}?", and its synchronous mirror for the same
  // stale-write guard as `editingIdRef`.
  const [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(null);
  const confirmingRemoveIdRef = useRef<string | null>(null);
  // Item ids in the order a drop has just asked for, until its write settles.
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null);

  // Page scroll tracking so a held drag can scroll the page near its edge (#123).
  const pageScroll = usePageScroll();

  const list =
    lists.status === 'loaded'
      ? lists.lists.find((candidate) => candidate.id === listId) ?? null
      : null;

  // The list name heading's editor (#245 slice 2). The write runs through `mutate()` like
  // every other write here, and reloads the index first: the name lives on the list row the
  // index loaded, not on anything `useListItems` reloads, so the header title and the Lists
  // screen behind it both need that index reloaded to agree with the database.
  const nameEditor = useListNameEditor({
    currentName: list?.name ?? null,
    write: (name, onSuccess, isCurrent) => {
      void mutate(
        () => renameList(client, listId, name),
        async () => {
          await onListsChanged();
          onSuccess();
        },
        () => (isCurrent() ? 'listName' : 'page'),
      );
    },
    onClose: clearListNameError,
  });

  // Another member removed the item this row was asking about: nothing is left to
  // confirm. Only reacts to a loaded view, so a reload in progress cannot clear it.
  useEffect(() => {
    if (
      confirmingRemoveId !== null &&
      view.status === 'loaded' &&
      !view.items.some((item) => item.id === confirmingRemoveId)
    ) {
      confirmingRemoveIdRef.current = null;
      setConfirmingRemoveId(null);
    }
  }, [view, confirmingRemoveId]);

  // Same for the quantity editor: its item was removed by another member.
  useEffect(() => {
    if (
      quantityEditingId !== null &&
      view.status === 'loaded' &&
      !view.items.some((item) => item.id === quantityEditingId)
    ) {
      setQuantityEditingId(null);
    }
  }, [view, quantityEditingId]);

  // The store was detached (here or by another member) while Store options was open: its
  // Change store and Remove store have nothing to act on. Only once the lists have loaded.
  useEffect(() => {
    if (lists.status === 'loaded' && !list?.locationId) {
      setListPanel((panel) => (panel === 'storeOptions' ? null : panel));
    }
  }, [lists.status, list?.locationId]);

  // The list was shared (here or elsewhere) or is no longer personal while its Share confirm
  // was open: the confirm would act on nothing.
  const stillShareable = list ? list.householdId === null && inHousehold : false;
  useEffect(() => {
    if (lists.status === 'loaded' && !stillShareable) {
      setListPanel((panel) => (panel === 'share' ? null : panel));
    }
  }, [lists.status, stillShareable]);

  // The scope changed under the note (shared here or elsewhere, or the household was left): it
  // no longer describes the list.
  useEffect(() => {
    setOneWayNote(false);
  }, [list?.householdId, inHousehold]);

  // The pin's data: sections already tagged at the attached store. Called unconditionally
  // (null until a store is attached), above this screen's early returns.
  const { view: locationItems, refresh: refreshLocationItems } = useLocationItems(
    client,
    list?.locationId ?? null,
  );

  // The store's aisle numbers already in use: the picker's quick chips (#154).
  const usedAisles = useMemo(
    () =>
      locationItems.status === 'loaded'
        ? usedAisleNumbers(
            locationItems.items.map((row) => row.section),
            (label) => parseLayoutLabel(label, foldItemName),
          )
        : [],
    [locationItems],
  );

  // The store was detached (here or by another member) while the location editor was
  // open: its ✓ would have nothing to write to, so close it.
  useEffect(() => {
    if (editingMode === 'location' && editingId !== null && !list?.locationId) {
      editingIdRef.current = null;
      setEditingId(null);
      setEditingName('');
    }
  }, [list?.locationId, editingMode, editingId]);

  useLayoutEffect(() => {
    // The header carries the list's name for the same reason it carries the
    // household's on the Settings screen: it is also what carries back, and naming
    // the same thing twice on one screen is what the header replaced.
    if (list) {
      navigation.setOptions({ title: list.name });
    }
  }, [list, navigation]);

  /**
   * Every write on this screen is the same four steps — mark busy, clear the last
   * error, write, reload — differing only in the write itself and in what gets
   * cleared afterwards. Spelled out this many times, the plumbing is what you read and
   * the write is what you skim past. `after` runs only on success, which is why the
   * caller's cleanup belongs there rather than below the await.
   */
  async function mutate(
    write: () => Promise<Outcome<unknown>>,
    after?: () => void | Promise<void>,
    // Where a failure shows; a function is asked at the moment it fails.
    at: ErrorAt | (() => ErrorAt) = 'page',
  ) {
    if (mutatingRef.current) {
      return;
    }

    mutatingRef.current = true;

    try {
      setBusy(true);
      setError(null);

      const outcome = await write();

      if (!outcome.ok) {
        setBusy(false);
        setError(outcome.message, typeof at === 'function' ? at() : at);
        return;
      }

      await refresh();
      await after?.();
      setBusy(false);
    } finally {
      mutatingRef.current = false;
    }
  }

  function beginRemoving(itemId: string) {
    setError(null);
    // One slot at a time with the editors: opening one closes the others.
    cancelEditing();
    setQuantityEditingId(null);
    nameEditor.cancel();
    closeListPanel();
    confirmingRemoveIdRef.current = itemId;
    setConfirmingRemoveId(itemId);
  }

  function cancelRemoving() {
    confirmingRemoveIdRef.current = null;
    setConfirmingRemoveId(null);
  }

  // Clears the confirmation only if it is still the one for `itemId`.
  function finishRemoving(itemId: string) {
    if (confirmingRemoveIdRef.current === itemId) {
      cancelRemoving();
    }
  }

  function beginQuantityEditing(itemId: string) {
    setError(null);
    cancelEditing();
    cancelRemoving();
    nameEditor.cancel();
    closeListPanel();
    setQuantityEditingId(itemId);
  }

  function beginEditing(item: ListItemRow) {
    setError(null);
    cancelRemoving();
    setQuantityEditingId(null);
    nameEditor.cancel();
    closeListPanel();
    editingIdRef.current = item.id;
    setEditingMode('rename');
    setEditingName(item.name);
    setEditingId(item.id);
  }

  function beginLocating(item: ListItemRow) {
    setError(null);
    cancelRemoving();
    setQuantityEditingId(null);
    nameEditor.cancel();
    closeListPanel();
    editingIdRef.current = item.id;
    setEditingMode('location');
    setEditingName('');
    setEditingId(item.id);
  }

  function cancelEditing() {
    editingIdRef.current = null;
    setEditingId(null);
    setEditingName('');
  }

  // Closes the editor only if it is still the one for `itemId`: the user may have
  // opened another row's editor while this row's write was in flight, and closing it
  // would lose their typing.
  function finishEditing(itemId: string) {
    if (editingIdRef.current === itemId) {
      cancelEditing();
    }
  }

  function add(items: ListItemRow[]) {
    // The Add button is disabled on an empty draft, but the keyboard's return key
    // reaches here regardless. `list_items.name` carries a length check, so without
    // this the round trip comes back as raw constraint prose that `humanise` has no
    // mapping for and shows the user the schema. The `busy` check exists because the
    // field itself no longer disables while a write is in flight — the keyboard stays
    // up between submits — so without it a fast double-Return could fire two writes.
    if (draft.trim().length === 0 || busy || busyRef.current) {
      return;
    }

    // New items append, so the lower bound is the last item the caller can see and
    // the upper bound is nothing at all.
    const last = items.length > 0 ? items[items.length - 1].position : null;

    busyRef.current = true;

    setBumpNote(null);

    // Never retried: a bump is a delta (see `addOrBumpItem`).
    let bump: { text: string; capped: boolean } | null = null;

    void mutate(
      async () => {
        const outcome = await addOrBumpItem(client, listId, draft, last);

        if (outcome.ok && outcome.value.bumped) {
          const { name, quantity, capped } = outcome.value;
          bump = {
            text: capped
              ? `${name} is already \u00D7${quantity}`
              : `${name} is now \u00D7${quantity}`,
            capped,
          };
        }

        return outcome;
      },
      () => {
        setDraft('');
        // Read through a cast: TypeScript cannot see the assignment made inside `write`.
        const note = bump as { text: string; capped: boolean } | null;
        if (note !== null) {
          setBumpNote({ id: Date.now(), ...note });
        }
      },
    ).finally(() => {
      busyRef.current = false;
    });
  }

  function commitRename() {
    const id = editingId;

    if (!id || editingName.trim().length === 0) {
      return;
    }

    const clash = findNameClash(view.status === 'loaded' ? view.items : [], id, editingName);
    if (clash) {
      // No "Try again": resending the same name would only be refused again.
      setError(`${clash.name} is already on this list.`, { itemId: id, kind: 'rename' }, false);
      return;
    }

    void mutate(
      () => renameItem(client, id, editingName),
      () => finishEditing(id),
      { itemId: id, kind: 'rename' },
    );
  }

  // The quantity note's "Reload": a read only. The note goes only if the read worked and
  // it is still the same error.
  async function reloadAfterQuantity() {
    const shownError = error;
    const outcome = await refresh({ keepLoaded: true });
    if (outcome.ok) {
      clearIfSame(shownError);
    }
  }

  // First tag for an item with no section at this store, a correction proposal for one
  // that has one: the same two writes Shopping Mode's editor makes. Copy and wording are
  // kept local to each screen (docs/conventions.md).
  // "Missing one? Tell us" in the picker: closes it and opens Feedback with the subject and
  // the Store filled in (#154).
  function reportMissingLocation() {
    if (!list || list.locationId === null) {
      return;
    }
    const storeName =
      locationsView.status === 'loaded'
        ? locationsView.locations.find((location) => location.id === list.locationId)?.name
        : undefined;
    cancelEditing();
    navigation.navigate('Feedback', {
      fromScreen: 'ListDetail',
      title: MISSING_LOCATION_TITLE,
      storeName,
      locationId: list.locationId,
    });
  }

  function commitLocation(item: ListItemRow, section: string | null, label: string) {
    if (!list || list.locationId === null) {
      return;
    }

    const locationId = list.locationId;

    void mutate(
      () =>
        section !== null
          ? voteLocationItemCorrection(client, locationId, item.name, label)
          : tagItemLocation(client, locationId, item.name, label),
      async () => {
        await refreshLocationItems();
        finishEditing(item.id);
      },
    );
  }

  // A drop lands between two neighbours, read from the order the list showed when the
  // drag began and excluding the moved item, exactly as moveItem() documents. Positions
  // come from the loaded rows by id; a neighbour another member has removed since reads
  // as the end of the list, which still lands the item somewhere sensible.
  function dropItem(
    itemId: string,
    beforeId: string | null,
    afterId: string | null,
    items: ListItemRow[],
  ) {
    if (mutatingRef.current) {
      return;
    }

    const position = (id: string | null) =>
      items.find((candidate) => candidate.id === id)?.position ?? null;
    const others = items.map((item) => item.id).filter((id) => id !== itemId);
    const at = beforeId === null ? 0 : others.indexOf(beforeId) + 1;

    others.splice(at, 0, itemId);
    setPendingOrder(others);

    void mutate(() =>
      moveItem(client, itemId, position(beforeId), position(afterId)),
    ).finally(() => setPendingOrder(null));
  }

  function share() {
    void mutate(
      () => promoteList(client, listId),
      async () => {
        // The scope lives on the list row, not on the items, so the index is what has
        // to be reloaded for this screen's badge — and the index's own — to agree
        // with the database. Both screens read the same loaded lists, so one reload
        // settles both.
        await onListsChanged();
        setListPanel((panel) => (panel === 'share' ? null : panel));
      },
    );
  }

  function removeLocation() {
    // `location_id` lives on the `lists` row the app-wide index holds, not on
    // anything useListItems reloads — same reasoning as share() and the list name editor above,
    // so onListsChanged is what settles this screen and the Lists screen behind it.
    // A failure keeps the panel open with the error; success closes it after the reload.
    void mutate(
      () => attachLocation(client, listId, null),
      async () => {
        await onListsChanged();
        setListPanel((panel) => (panel === 'storeOptions' ? null : panel));
      },
    );
  }

  // Opening the name editor closes every other open panel, and each of those openers
  // closes it, so only one is ever open (#245 slice 2).
  function beginRenamingList() {
    setError(null);
    cancelEditing();
    cancelRemoving();
    setQuantityEditingId(null);
    closeListPanel();
    nameEditor.begin();
  }

  // Panel helpers (#245 slice 3b). Opening a list panel closes every item-level slot and the
  // name editor, and replaces whichever list panel was open, so only one is ever open. Every
  // opener (item, name editor or panel) goes through here or `closeListPanel`, so the one-way
  // note is cleared with them.
  function closeListPanel() {
    setListPanel(null);
    setOneWayNote(false);
  }

  function closeItemPanels() {
    cancelEditing();
    cancelRemoving();
    setQuantityEditingId(null);
  }

  function openListPanel(panel: ListPanel) {
    setOneWayNote(false);
    if (listPanel === panel) {
      return;
    }
    setError(null);
    closeItemPanels();
    nameEditor.cancel();
    setListPanel(panel);
  }

  // The person side of a shared list: explain it cannot go back. Closes any open panel;
  // tapping it again dismisses the note.
  function toggleOneWayNote() {
    if (oneWayNote) {
      setOneWayNote(false);
      return;
    }
    setError(null);
    closeItemPanels();
    nameEditor.cancel();
    setListPanel(null);
    setOneWayNote(true);
  }

  if (lists.status === 'loading') {
    return (
      <Screen edges={NAVIGATOR_EDGES}>
        <Spinner size="large" label="Loading list" />
      </Screen>
    );
  }

  if (lists.status === 'error') {
    return (
      <Screen edges={NAVIGATOR_EDGES}>
        <RetryNote
          message={lists.message}
          onRetry={() =>
            Promise.all([onListsChanged(), view.status === 'error' ? refresh() : null])
          }
        />
      </Screen>
    );
  }

  if (!list) {
    return (
      <Screen edges={NAVIGATOR_EDGES}>
        <EmptyState
          heading="This list isn’t here"
          body="It may have been removed, or it may belong to someone else. Lists are private until they are shared with a household."
          actionLabel="Back to your lists"
          onAction={() => backToLists(navigation, listId)}
        />
      </Screen>
    );
  }

  const loadedItems = view.status === 'loaded' ? view.items : [];
  const items = pendingOrder
    ? [...loadedItems].sort((x, y) => pendingOrder.indexOf(x.id) - pendingOrder.indexOf(y.id))
    : loadedItems;
  const dragDisabled =
    busy ||
    editingId !== null ||
    confirmingRemoveId !== null ||
    quantityEditingId !== null ||
    nameEditor.editing;
  const canShare = list.householdId === null && inHousehold;
  const toggle = scopeToggle({
    shared: list.householdId !== null,
    inHousehold,
    busy,
  });
  const attachedLocation =
    list.locationId && locationsView.status === 'loaded'
      ? locationsView.locations.find((location) => location.id === list.locationId) ??
        null
      : null;

  return (
    <Screen edges={NAVIGATOR_EDGES} align="top" scroll pageScroll={pageScroll}>
      <View style={styles.scope}>
        {toggle.show ? (
          <ScopeToggle
            shared={list.householdId !== null}
            householdName={household?.name ?? null}
            disabled={toggle.disabled}
            onPressShared={() => {
              if (toggle.sharedAction === 'confirmShare' && canShare) {
                openListPanel('share');
              }
            }}
            onPressPersonal={() => {
              if (toggle.personalAction === 'explainOneWay') {
                toggleOneWayNote();
              }
            }}
          />
        ) : (
          <ScopeIcon shared={false} householdName={null} />
        )}
      </View>

      <ListNameHeading
        name={list.name}
        editing={nameEditor.editing}
        draft={nameEditor.draft}
        onChangeDraft={nameEditor.setDraft}
        onBegin={beginRenamingList}
        onSubmit={nameEditor.submit}
        onCancel={() => {
          setError(null);
          nameEditor.cancel();
        }}
        busy={busy}
        error={
          error?.at === 'listName' ? (
            // No button on an empty draft: submitting it does nothing.
            <RetryNote
              message={error.message}
              onRetry={nameEditor.draft.trim() ? nameEditor.submit : undefined}
            />
          ) : null
        }
      />

      {listPanel === 'share' && canShare ? (
        <Confirm
          message="Sharing puts this list, and everything on it, in front of everyone in your household. There is no way to make it private again."
          confirmLabel={CONFIRM_SHARE_LIST_LABEL}
          onConfirm={share}
          onCancel={closeListPanel}
          busy={busy}
        />
      ) : null}

      {oneWayNote ? <Banner message={SHARED_IS_ONE_WAY_NOTE} tone="note" /> : null}

      {list.locationId ? (
        <>
          <Body>
            {attachedLocation
              ? `Shopping at ${attachedLocation.name}`
              : 'Shopping at a store'}
          </Body>
          {listPanel !== 'storeOptions' ? (
            // Equal-size pair, each slot half the row (the HomeHero pattern).
            <View style={styles.actionPair}>
              <View style={styles.actionSlot}>
                <PrimaryButton
                  label={START_SHOPPING_LABEL}
                  fullWidth
                  onPress={() => {
                    closeListPanel();
                    navigation.navigate('Shopping', { listId });
                  }}
                  disabled={busy}
                />
              </View>
              <View style={styles.actionSlot}>
                <SecondaryButton
                  label={STORE_OPTIONS_LABEL}
                  fullWidth
                  onPress={() => openListPanel('storeOptions')}
                  disabled={busy}
                />
              </View>
            </View>
          ) : (
            // Start shopping is hidden while the panel is open. Change store, Remove store
            // and the X share one row, the X at the top right.
            <View style={styles.storePanel}>
              <View style={styles.storePanelButtons}>
                <ButtonRow>
                  <SecondaryButton
                    label="Change store"
                    onPress={() => {
                      closeListPanel();
                      navigation.navigate('Locations', { attachToListId: listId });
                    }}
                    disabled={busy}
                  />
                  <SecondaryButton
                    label="Remove store"
                    onPress={removeLocation}
                    disabled={busy}
                  />
                </ButtonRow>
              </View>
              <HeaderCircleButton
                icon={(color) => <CloseIcon color={color} />}
                accessibilityLabel={CLOSE_STORE_OPTIONS_LABEL}
                onPress={closeListPanel}
              />
            </View>
          )}
        </>
      ) : (
        <SecondaryButton
          label="Attach a store"
          onPress={() => {
            closeListPanel();
            navigation.navigate('Locations', { attachToListId: listId });
          }}
          disabled={busy}
        />
      )}

      <View style={styles.addComposer}>
        <View style={styles.addField}>
          <Field
            accessibilityLabel="Add an item"
            value={draft}
            onChangeText={setDraft}
            placeholder="Add an item"
            autoCapitalize="sentences"
            autoCorrect
            spellCheck
            maxLength={120}
            onSubmitEditing={() => add(items)}
            returnKeyType="done"
            submitBehavior="submit"
            blurOnSubmit={false}
          />
        </View>
        <AddCircle
          accessibilityLabel="Add item"
          onPress={() => add(items)}
          busy={busy}
          disabled={draft.trim().length === 0}
          keepFocus
        />
      </View>

      {bumpNote ? (
        <Banner
          key={bumpNote.id}
          message={bumpNote.text}
          tone={bumpNote.capped ? 'note' : 'success'}
        />
      ) : null}

      {error && isPageError(error, view) ? (
        // A quantity error whose row has gone keeps its "Reload".
        typeof error.at === 'object' && error.at.kind === 'quantity' ? (
          <RetryNote message={error.message} label="Reload" onRetry={reloadAfterQuantity} />
        ) : (
          <ErrorNote message={error.message} />
        )
      ) : null}

      {view.status === 'loading' ? (
        <Spinner label="Loading items" />
      ) : null}

      {view.status === 'error' ? (
        <RetryNote message={view.message} onRetry={() => refresh()} />
      ) : null}

      {view.status === 'loaded' && items.length === 0 ? (
        <EmptyState
          heading="Nothing on it yet"
          body="Whatever you add goes to the bottom of the list."
        />
      ) : null}

      <ReorderableList
        items={items}
        autoScroll={pageScroll}
        disabled={dragDisabled}
        dimmed={
          editingId !== null ||
          confirmingRemoveId !== null ||
          quantityEditingId !== null ||
          nameEditor.editing
        }
        handleIcon={<DragHandleIcon />}
        handleLabel={(item) => `Reorder ${item.name}`}
        onDrop={(itemId, beforeId, afterId) => dropItem(itemId, beforeId, afterId, loadedItems)}
        renderRow={(item, handle) => {
          // The section this item already has at the attached store, if any: only
          // decides tag vs. propose-a-correction for the pin. Never shown as a pill.
          const section =
            list.locationId && locationItems.status === 'loaded'
              ? sectionForItemName(locationItems.items, item.name)
              : null;
          const rowError = rowErrorFor(error, item.id);
          const renaming = item.id === editingId && editingMode === 'rename';

          return (
          <CompactItemRow
            name={item.name}
            leading={handle}
            checked={item.checkedAt !== null}
            onToggle={() => {
              setBumpNote(null);
              void mutate(() => setChecked(client, item.id, item.checkedAt === null));
            }}
            disabled={busy}
            stepper={
              <QuantityControl
                name={item.name}
                quantity={quantityOf(item)}
                onIncrement={() => void step(item, 1)}
                onOpenEditor={() => beginQuantityEditing(item.id)}
              />
            }
            onRename={() => beginEditing(item)}
            renameLabel={`Rename ${item.name}`}
            // Only once the store's tags have loaded: until then an already-tagged item
            // would look untagged and a correction would be written as a (rejected) tag.
            onLocation={
              list.locationId && locationItems.status === 'loaded'
                ? () => beginLocating(item)
                : undefined
            }
            locationLabel={
              section !== null
                ? `Propose a new item location for ${item.name}`
                : `Add an item location for ${item.name}`
            }
            locationDisabled={busy}
            editor={
              item.id === editingId && editingMode === 'location' ? (
                <ItemLocationPicker
                  itemName={item.name}
                  currentLabel={section}
                  usedAisles={usedAisles}
                  onPick={(label) => commitLocation(item, section, label)}
                  onCancel={() => {
                    setError(null);
                    cancelEditing();
                  }}
                  onReportMissing={reportMissingLocation}
                  busy={busy}
                />
              ) : item.id === editingId ? (
                <InlineRowEditor
                  value={editingName}
                  onChangeText={setEditingName}
                  accessibilityLabel={`Name for ${item.name}`}
                  onSubmit={commitRename}
                  onCancel={() => {
                    setError(null);
                    cancelEditing();
                  }}
                  busy={busy}
                  submitDisabled={editingName.trim().length === 0}
                  maxLength={120}
                />
              ) : item.id === quantityEditingId ? (
                <QuantityEditor
                  name={item.name}
                  quantity={quantityOf(item)}
                  max={MAX_QUANTITY}
                  onIncrement={() => void step(item, 1)}
                  onDecrement={() => void step(item, -1)}
                  onDone={() => setQuantityEditingId(null)}
                />
              ) : undefined
            }
            onRemove={() => beginRemoving(item.id)}
            removeLabel={`Remove ${item.name}`}
            removeDisabled={busy}
            footer={
              rowError?.kind === 'quantity' ? (
                <RetryNote
                  inset
                  message={rowError.message}
                  label="Reload"
                  onRetry={reloadAfterQuantity}
                />
              ) : rowError ? (
                <RetryNote
                  inset
                  message={rowError.message}
                  onRetry={
                    rowError.retry && renaming && editingName.trim() ? commitRename : undefined
                  }
                />
              ) : undefined
            }
            confirm={
              item.id === confirmingRemoveId ? (
                <RowConfirm
                  message={`Remove ${item.name}?`}
                  confirmLabel={`Confirm remove ${item.name}`}
                  onConfirm={() =>
                    void mutate(
                      () => removeItem(client, item.id),
                      () => finishRemoving(item.id),
                    )
                  }
                  onCancel={cancelRemoving}
                  busy={busy}
                />
              ) : undefined
            }
          />
          );
        }}
      />
    </Screen>
  );
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    scope: {
      alignSelf: 'flex-start',
    },
    editor: {
      gap: tokens.space.sm,
    },
    actionPair: {
      flexDirection: 'row',
      gap: tokens.space.sm,
    },
    actionSlot: {
      flex: 1,
      minWidth: 0,
    },
    storePanel: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: tokens.space.sm,
    },
    storePanelButtons: {
      flex: 1,
      minWidth: 0,
    },
    addComposer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: tokens.space.sm,
    },
    addField: {
      flex: 1,
    },
  });
}
