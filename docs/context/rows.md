# Rows

The reusable row and editor primitives: how items are added and renamed, and the row they sit in.

## Language

### Editing and rows

**Add-item composer**:
The one-line field at the top of a list: "Add an item" with a "+" button. _Decided in #245; built in PR #258:_ the "+" is the shared **Add circle** (see `brand.md`). Enter or "+" adds and keeps focus for the next item. Adding a name already on the list (same name matching as **Item** in `lists.md`) does not create a second item: it raises that item's Quantity by 1 and shows a note under the composer ("Milk is now ×2", or "Milk is already ×99" at the ceiling) that stays until the next add or tick. If that item was ticked, it is unticked and raised. The same composer appears in Shopping Mode, at the top. The field uses iOS autocorrect and suggestions, and the name is capitalised on add.
_Avoid_: Quick add, input bar

**Rename**:
Tapping the name on list detail turns that row into a small field (Return or ✓ saves, ✕ cancels). One editor is open at a time, and dragging is off while it is open. Renaming onto another item's name on the list is rejected with a message and the editor stays open; a case-only change to the item's own name (bread to Bread) is allowed.
_Decided in #245; built in PR #258 (slice 2):_ this is the one rename pattern for the whole app: tap the name, inline editor with the X (cancel, left) and tick (save, right) pair, never a pencil (retired in #102). The list name, shown as plain text at the top of the list screen and in Shopping Mode, is renamed the same way in both. A long name wraps in full. Saving an unchanged name just closes the editor with no write (a case-only change still saves); an empty name keeps the tick dimmed; a failed save keeps the editor open with the error; with two members renaming at once, the last save wins. List names are not unique, so a rename does no duplicate check. Only one editor or confirm panel is open at a time, the name editor included. _Built in #287 slice 6:_ the error sits under the field being renamed (the item's row, or under the list name editor) with "Try again", which saves again while that editor is open; there is no button while the field is empty, and the name-clash message never has one.
_Avoid_: Edit mode, inline edit sheet

**Location pin**:
The pin on a row opens the same field for the item's Item location at the attached store (add it, or propose a correction when it already has one). Shown in Shopping Mode and, only when a store is attached, on list detail.
_Avoid_: Pencil, tag button

**Compact row**:
The one-line item row shared by Shopping Mode and list detail: check circle, name, then (all optional) a right-aligned neutral item location pill (Shopping Mode only), the quantity control, the pin and the "×". Checked items stay in place. The quantity control shows in list detail and Shopping Mode: at quantity 1 only a small "+" shows; at 2 or more it shows a "×N" chip (for example "×2"). Tapping the chip turns the row into the **quantity editor**, "− N +" then a tick circle (accessible name "Done"), the same row-becomes-editor pattern as Rename: one editor is open at a time, and dragging is off while it is open. "+" is disabled at 99 and "−" at 1. The "×" still removes the whole item, whatever its quantity. The Item catalog uses a display-only variant of the same row: no check circle, a plain name, an edit icon and, below it, "Proposed: X" lines (see `locations.md`).
_Avoid_: Item card, list cell
