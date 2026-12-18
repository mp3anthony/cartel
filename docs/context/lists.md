# Lists

The shopping lists and what you do on them: who can see a list, how items are added, checked, ordered and removed, and the reusable row and editor primitives.

## Language

### Lists

**List**:
A named, ordered set of items. Created on the Lists screen (the "New list" control there is the labelled "New list" pill, the same button as Home's, after the lists or in the empty state; a circle-plus row was tried in draft PR #258 and reverted by Ant on 16 Dec 2026); opened to a detail screen. Every list lasts until it is removed and can be shopped from again and again: Finish shopping resets its checks rather than ending it. There is no separate kind of "reusable" list and no finished or archived state.
_Avoid_: Basket, cart, reusable list, archived list, completed list

**Personal list**:
A list visible only to its owner. Marked everywhere by the person icon (spoken label "Personal"), never a text badge.
_Avoid_: Private list, my list

**Shared list**:
A list visible to every member of the owner's household. Marked everywhere by the house icon (spoken label "Shared with {household name}"), never a text badge. On the list screen the marker is the house/person scope toggle (see **List screen actions**). A new list can be created shared via the "Share with {household name}" checkbox.
When a member leaves the household (#90), shared lists stay with the household; the leaver may keep personal copies, which arrive as ordinary personal lists.
_Avoid_: Household list (older spec wording), team list

**Share with household**:
Turning a personal list into a shared list: the house side of the scope toggle on the list screen, behind a tick and X confirm (decided in #245, slice 3c; the Share circle of 3b was removed because Ant could not find a way to share). One-way: a shared list can never be made personal again. To get a personal version, copy the list instead (`docs/adr/0006-no-demotion-of-household-lists.md`).
_Avoid_: Promote (older spec wording), publish, unshare, demote

**Start new list from this** (copy):
_Decided with Ant (session 54, #229, not yet built):_ the History button for this action is relabelled "Reuse list" and moves into the shop pop-up; the term and behaviour here are unchanged.
_Decided in #245; slices 3a and 3b built in draft PR #258, not on `main`:_ this action is renamed **Duplicate list** and is a duplicate circle on each row of the Lists screen (slice 3c; 3b had it beside the list name on the list screen, reversed), dimmed when the list is empty. It opens an inline panel under that row with the name pre-filled and the X (cancel) and tick (reads "Create list") pair; no separate "are you sure". The name is the base name plus the lowest unused number, not the highest plus one: with "x", "x 1" and "x 3" present, duplicating "x" gives "x 2"; duplicating "x 1" strips the number, so the base is "x", and takes the lowest unused too. A name that already ends in a number has it stripped to find the base, so "Week 52" duplicates to "Week 1" (accepted edge; the user can rename). A bare name counts as 1, so "Weekly shop" suggests "Weekly shop 2"; a digits-only name such as "2024" suggests "1". Matching ignores case and repeated spaces, not accents. A long name is shortened so the number fits the 60 character cap. Never decimals, never "1 1". The numbering only fills in the suggestion: list names stay non-unique and nothing checks for a clash on create or rename. Duplicate stays because it lets you copy a generic staples list before a shop and remove the extras. The "Share with" choice in the copy dialog is unchanged.
Copies a finished shop or a current list into a new, unchecked list, with a prefilled name and the same "Share with" choice. Each item keeps its Quantity on both routes. From History it copies the full original snapshot of the shop and always attaches that shop's store; from the Lists screen it copies current items and attaches a store only if the source has one. The source is never changed. Copying from History folds items that are the same (per **Item**) into one, Quantities summed and clamped to 99; old snapshots are never rewritten.
_Avoid_: clone, template, re-shop (the label is "Duplicate list", decided in #245; never a bare "Duplicate")

**Remove list**:
Removes a list from view. The row is hidden, not destroyed. _Decided in #245; slice 3c built in draft PR #258, not on `main`:_ a bin circle on each row of the Lists screen opens the Confirm panel under that row (tick and X circles, see `brand.md`), and Ant stays on the Lists screen afterwards. It is gone from the list screen (3b had it beside the list name).
_Avoid_: Delete list (the list is not erased)

**List screen actions** (decided in #245; slice 3c built in draft PR #258, not on `main`; it reverses 3b's circles beside the name and its Share circle):
Top to bottom: the house/person scope toggle, the list name, "Shopping at {store}", then "Start shopping" and "Store options" as an equal-width pair. The toggle is one-way: the house side on a personal list opens a tick and X confirm and shares it; the person side on a shared list only shows a note that sharing cannot be undone and points to Duplicate on the Lists screen (ADR 0006 and the database stand, no schema or RLS change). With no household and a personal list there is nothing to switch to, so a static person icon shows instead. Store options opens an inline panel that replaces the pair (Start shopping is hidden while it is open): Change store, Remove store (immediate, no confirm: reversible by attaching again) and the X on one row, the X at the top right; with no store the pair is replaced by "Attach a store". The Share confirm and Store options share one slot under the heading, one open at a time, and never open beside an item or name editor. The confirm tick is labelled "Confirm share with household" so VoiceOver does not hear the name twice. Duplicate and Remove are not on this screen. Rejected: keeping a Share circle beside the name (Ant could not see how to share), a two-way toggle (the database forbids demotion). The separate "Rename list" button is gone (slice 2): the name is renamed by tap (see **Rename**).
**Lists screen rows and sections** (decided in #245, slice 3c): two collapsible sections, Shared then Personal, both open on mount and not remembered. Shared is hidden when there is no household and no shared lists; the no-lists empty message is unchanged. "Personal" was chosen over "Private". Each row carries Duplicate and Remove circles in place of the old scope icon, as siblings of the row's own tap target; one inline panel at a time opens under its row (Duplicate name field with the "Share with {household}" choice and Create list; Remove confirm with the red tick), and opening one closes the New list composer and vice versa.
_Avoid_: Action stack, list menu

### Items

**Item**:
One entry on a list, identified to the rest of the app by its normalised name. It carries a **Quantity**. "Same item" folds case, repeated inner spaces and accents ("jalapeno" = "jalapeño"), one definition used by lists, renames, copies and Item location matching. Names are stored with a leading capital (first letter upper-cased, the rest as typed), on add and rename. Only one live item per name per list, enforced by the database (`docs/adr/0008-item-name-fold-one-per-list.md`). _Decided in #106, location side not built:_ Item location matching and check-offs still move to the same fold in later migrations.
_Avoid_: Product, entry, row (for the data)

**Quantity**:
A whole number from 1 to 99 on an item, with no units ("2", not "2 litres"). Every item starts at 1, including all items that existed before quantities. Changed from the Compact row: the small "+" at 1, or the "×N" chip (for example "×2") from 2 up, which opens the quantity editor. Shared lists: quantity changes are adjustments, so two people tapping "+" at the same moment both count. Kept when a list is reset, recorded in Shop history, and brought back by both copy routes (see Finish shopping and Shop history).
_Avoid_: Count, amount, units

**Check off**:
On list detail the check circle ticks an item and tapping the name renames it; in Shopping Mode tapping the name ticks it. The pin, "×", the quantity "+", the "×N" chip, the quantity editor and Confirm never toggle check. One tick covers the whole quantity; there is no partial state.
_Avoid_: Tick, complete, mark done

**Manual order**:
The order the user arranged by dragging the handle on the left of a row (list detail only; Shopping Mode has no handle). Stored as a fractional key and only read-sorted; checking off never reorders (Shopping Mode's fixed Layout order is computed separately, #153; this manual order only places items with no Item location). On a list long enough to scroll, holding a drag near the top or bottom of the visible page scrolls it (faster the closer to the edge, #123) and the dragged row keeps following the finger.
_Avoid_: Sort, move up/down

**Remove** (item):
Removes one item from the list. A "×" on the row (list detail and Shopping Mode) swaps the row for an inline "Remove {item}?" with Cancel and Remove; nothing is removed until Remove is tapped. The row is hidden, not destroyed.
_Avoid_: Delete (for the user-facing action)

### Editing and rows

**Add-item composer**:
The one-line field at the top of a list: "Add an item" with a "+" button. _Decided in #245; built in draft PR #258, not on `main`:_ the "+" is the shared **Add circle** (see `brand.md`). Enter or "+" adds and keeps focus for the next item. Adding a name already on the list (same name matching as **Item**) does not create a second item: it raises that item's Quantity by 1 and shows a note under the composer ("Milk is now ×2", or "Milk is already ×99" at the ceiling) that stays until the next add or tick. If that item was ticked, it is unticked and raised. The same composer appears in Shopping Mode, at the top. The field uses iOS autocorrect and suggestions, and the name is capitalised on add.
_Avoid_: Quick add, input bar

**Rename**:
Tapping the name on list detail turns that row into a small field (Return or ✓ saves, ✕ cancels). One editor is open at a time, and dragging is off while it is open. Renaming onto another item's name on the list is rejected with a message and the editor stays open; a case-only change to the item's own name (bread to Bread) is allowed.
_Decided in #245; built in draft PR #258 (slice 2), not on `main`:_ this is the one rename pattern for the whole app: tap the name, inline editor with the X (cancel, left) and tick (save, right) pair, never a pencil (retired in #102). The list name, shown as plain text at the top of the list screen and in Shopping Mode, is renamed the same way in both. A long name wraps in full. Saving an unchanged name just closes the editor with no write (a case-only change still saves); an empty name keeps the tick dimmed; a failed save keeps the editor open with the error; with two members renaming at once, the last save wins. List names are not unique, so a rename does no duplicate check. Only one editor or confirm panel is open at a time, the name editor included.
_Avoid_: Edit mode, inline edit sheet

**Location pin**:
The pin on a row opens the same field for the item's Item location at the attached store (add it, or propose a correction when it already has one). Shown in Shopping Mode and, only when a store is attached, on list detail.
_Avoid_: Pencil, tag button

**Compact row**:
The one-line item row shared by Shopping Mode and list detail: check circle, name, then (all optional) a right-aligned neutral item location pill (Shopping Mode only), the quantity control, the pin and the "×". Checked items stay in place. The quantity control shows in list detail and Shopping Mode: at quantity 1 only a small "+" shows; at 2 or more it shows a "×N" chip (for example "×2"). Tapping the chip turns the row into the **quantity editor**, "− N +" then a tick circle (accessible name "Done"), the same row-becomes-editor pattern as Rename: one editor is open at a time, and dragging is off while it is open. "+" is disabled at 99 and "−" at 1. The "×" still removes the whole item, whatever its quantity. The Item catalog uses a display-only variant of the same row: no check circle, a plain name, an edit icon and, below it, "Proposed: X" lines (see `locations.md`).
_Avoid_: Item card, list cell
