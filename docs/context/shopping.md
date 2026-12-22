# Shopping

The act of shopping: walking a store with a list and finishing the shop.

## Language

### In the store

**Shopping Mode**:
The screen opened by "Start shopping" on a list detail, where items are checked off in **Layout order** (built in #153, 0.0.63), with larger touch targets and type than the rest of the app. The list's name is the heading at the top (tap it to rename, as on the list screen; built in PR #258). The add-item composer sits at the top, where attention is while shopping.
_Avoid_: Trip mode, store mode

**Route order**:
The order items are shown in Shopping Mode, computed when the screen is read and never stored. Observed check-off history at that store comes first; an untagged-in-history item falls back to its **Item location**; anything else keeps entry order. _Superseded, built in #153 (0.0.63):_ replaced by **Layout order**; the learned history sort is gone from Shopping Mode. Finish shopping still writes the Check-off record unchanged, so history keeps accumulating. The learned per-user walking order is parked as #151 (grill only, depends on #112).
_Avoid_: Aisle order, smart sort

**Layout order**:
_Built in #153 (0.0.63):_ the order of Shopping Mode, the same for every store and every list, following the standard sequence in `locations.md` (see **Layout order sequence**). Items with no Item location go last, in the list's own order (the manual order from list detail, so a newly added item stays at the end); within one department or aisle, items sort alphabetically. A free-text label that is not in the standard set sorts after Beer & Wine, grouped by label. Shopping Mode's only ordering until #151.
_Avoid_: Route order (the old learned ordering), smart sort

**Glanceability**:
The design test for Shopping Mode: one-handed, one look, large rows, nothing that needs thinking. Quick successive check-offs must never block each other.
_Avoid_: Simplicity, minimal mode

**Shop in progress**:
A list with at least one item checked that has not been finished yet. What Home's hero shows; a list row reads "3 of 12" while one is under way.
_Avoid_: Active list, open list (every list is active)

### Finishing

**Check-off record**:
The anonymous, global record written on Finish shopping: the ordered, normalised names of the checked items plus a completion time. It carries no household, list or user. It stays names-only: Quantity says nothing about store layout, so it is not recorded here. It no longer drives any order (#153 removed the learned sort); it keeps accumulating for #151 only.
_Avoid_: Shopping log, receipt

**Finish shopping**:
The confirm-gated button that ends a shop. It records the check-off record and a Shop history entry in one atomic step. The confirm offers two endings. **Done shopping** then resets the list for reuse: every item is unchecked and kept with its Quantity, nothing is removed. **Continue at another store** (the pill's visible label is "Another store") keeps the checks so bought items stay ticked; the store picker opens straight away (skippable, keeping the current store) and the user carries on, and the next finish records only the items checked since this one. Either way each store gets its own Shop history entry and check-off record. Lists are never archived. Finish is disabled when nothing is checked; when every check is already recorded it offers only **Reset list**. Done shopping lands on Home with a one-time "Shop recorded" confirmation (#103). **Continue at another store** keeps its in-flow "Shop recorded" banner on Shopping Mode while the picker opens; it lands on Home (same confirmation) only once a Store is picked or "Keep the current store" is tapped. Its ticks are kept, so the shop stays in progress on Home. Backing out of the picker returns to Shopping Mode with that banner and sets nothing for Home.
_Avoid_: Complete, checkout ("Done shopping" names only one of its two endings)

**Reset list**:
Offered in place of the two endings only when everything checked was already recorded by an earlier Continue. It unticks every item (Quantity is kept) and records nothing: no Shop history entry, no check-off record. It exists because recording again would double-count the same purchases. When someone else already reset or finished, it reports "Nothing is ticked anymore". On success it lands on Home with the "List reset" confirmation (#103).
_Avoid_: Finish, clear
