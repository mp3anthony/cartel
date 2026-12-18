# Shopping

The act of shopping: walking a store with a list, finishing the shop, and looking back at it.

## Language

### In the store

**Shopping Mode**:
The screen opened by "Start shopping" on a list detail, where items are checked off in **Layout order** (built in #153, 0.0.63), with larger touch targets and type than the rest of the app. The list's name is the heading at the top (tap it to rename, as on the list screen; built in draft PR #258, not on `main`). The add-item composer sits at the top, where attention is while shopping.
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

### Looking back

**Shop history**:
The household's record of finished shops, on the History screen (menu item "History"). _Redesign decided with Ant (session 54) and built in #229 (0.0.70); replaced the card-and-expand layout:_ shops are compact rows in the Stores-row style: a chain-coloured Store badge (neutral when no Store is attached), the Store name wrapping in full, "date · list name" underneath (the list name is the title when no Store was attached) and a chevron. Shows the 20 most recent shops. The cap limits the display only: older shops stay stored and still count toward "Where you shop". Under a **History filter** the cap is lifted and every matching shop shows (built in #216, 0.0.69). A row tap opens a pop-up card following the Home graph pop-up pattern (closed by the close circle, the scrim or Escape, not by browser Back). Its pinned header shows the Store name, "date · list name" and the **Items located** line; its scrolling body lists the items bought, in check-off order, each with its Quantity when above 1 (for example "Milk ×2"), followed by a collapsed "Not bought" group, expandable, holding the items left unchecked in that shop, which show their Quantity the same way. Its pinned footer holds "Reuse list" and "Delete", the same size and side by side ("Reuse list" was "Start new list from this"); both behave as before and the pop-up closes after either. "Clear all history" stays at the top of the screen and removes every entry. Empty state: "No shops recorded yet". Leaving the household (#90) leaves the history with the household; the leaver no longer sees it.
_Avoid_: Receipts, past lists, trips

**Items located**:
_Decided with Ant (session 54) and built in #229 (0.0.70)._ The line in a Shop history pop-up header, "N items located" ("No items located" when 0, hidden when the shop has no Store): how many Item locations at that Store were created after the household's previous shop at that Store and up to this shop's finish; for the first shop there, everything created before it. An approximation by design: a shop records only its finish time and an Item location records no creator, so tags another household member added at that Store in the window are counted too. "Previous shop" is per Store and among the shops the user can see, so a Continue shop at another Store does not count. Computed when the pop-up opens, never stored. _Planner's choices, not Ant's:_ the row title reads "Unknown store" when neither a Store nor a list name is found; the line reads "Counting items located…" while loading and "Couldn’t count items located" on failure; both footer buttons are secondary; the "New list name" composer opens at the top of the scrolling body, not in the footer.
_Avoid_: Tagged items, located count

**History filter**:
_Built in #216 (0.0.69):_ in the "How often you shop" pop-up, tapping a bar column opens History filtered to that week or month, and tapping a Store's slice of it filters to that Store too (the grey "Other stores" slice to every Store outside the top 5). A legend row opens History for that Store over all time ("Other stores": every Store outside the top 5). The filter lifts the Shop history display cap (5 when built; 20 after #229) so all matching shops show. A chip such as "Week of 6 Oct · Clear" shows the filter ("October 2026 · Clear"; with a Store, "Week of 6 Oct · PAK'nSAVE Papanui · Clear"; several tail Stores read "Other stores") and clears it. No match shows "No matching shops" with "Nothing recorded for this filter. Clear it to see all your shops." The filter lives in the History route params (`period`, `start` as a local YYYY-MM-DD, `stores` as comma-separated Store ids), so a link can carry it; bad parts are ignored and never break the screen. History has no back circle (Ant, #216): it stays a bottom-nav destination, and browser Back or the Home pill returns Home with the pop-up closed. The pop-up closes before History opens. _Touch-target exception (Ant, #216):_ bar columns are under 44pt wide and slices a few points tall; the whole column is the tap area, a slice tap is a pointer shortcut, and the accessible routes are the column and the legend rows (see `docs/conventions.md`). _Planner's choices, accepted by Ant:_ the chip and empty-state wording, and legend rows opening all-time Store history.
_Avoid_: Drill-down, search

**Dashboard**:
The home screen (menu item "Home"). Built in #144 (0.0.58), #145 (0.0.59) and #214 (0.0.65). Top to bottom, every section but the hero hidden when empty:
- **Hero**: a card per shop in progress (at least one item checked, not yet finished) with the Store badge and name ("No store" when none), the list name with its scope icon, a progress ring (ticked out of total) and a content-sized Resume button; several shops sit in a horizontally swipeable row with the next card peeking. With none, the hero is "Start a shop" with a New list button and a Nearby stores button. Nearby stores are checked only when the user taps the button, never on load. Home never has an empty hero. New list and Nearby stores are equal-width buttons that together fill the card (#213); the Nearby check uses the same 2 km radius as the Stores page (one shared constant, `NEARBY_RADIUS_M`) and shows distances rounded to the nearest 10 m. The Nearby button stays in place, results sit below it.
- **Stores row**: circular Store badges in chain colours, labelled "Stores", scrolling sideways with no cap. Membership: the Stores in the user's shop history, most-shopped first, then any Store attached to one of their lists, in list order (most recent activity first). A tap starts or continues a shop there, exactly as a donut legend tap does; it does not open the Store's own page. Store names wrap in full, never truncated (#214).
- **Graphs**: two tiles side by side, "Where you shop" (a donut of shops per Store) and "How often you shop" (bars of shops per week over the last 8 weeks; weeks start Monday). Built in #215 (0.0.68), replacing the old inline detail card: tiles do not expand inline; each opens a pop-up card. The "Where you shop" tile keeps its title and "N shops" figure and shows only the donut; its pop-up pins the donut at the top and scrolls only the Store list (full names wrapping, shops and percentage per row; a row tap still starts or continues a shop). The "How often you shop" bars are stacked per Store on the tile and in the pop-up; the pop-up shows 8 weeks plus 6 months, with a legend (full names). One colour rule serves the donut, the bars and the legend: the top 5 Stores by lifetime shops get a colour (chain brand colour, else the accent at falling strength), every other Store merges into a neutral "Other stores". The legend lists the Stores that have a shop in the 6-month window. The pop-up is dismissed by the close circle, the scrim or Escape, not by the browser Back button. PAK'nSAVE yellow has no outline (Ant accepted the default). Known limit: same-chain Stores share one colour, and the New World, Four Square and FreshChoice reds are near-identical, so colour alone cannot tell them apart (the legend names them). _Planner's choices, not Ant's decisions:_ no chevron or selected border on the tiles; weekly labels show the day of the month, with the short month on the first column and wherever the month changes. Bars, segments and legend rows open the **History filter** (#216). Both are hidden when there is no shop history. Motion: about 250ms on mount (rings fill, the donut sweeps, numbers count up), once per mount and never on a refresh; nothing moves under Reduce Motion.
- **Confirmation banner** (#103): at the top, above any error note, shown once after Done shopping, Reset list, or a Continue at another store that has picked or kept a Store. Cleared when Home loses focus, never in the URL, gone after a reload. Decided with Ant (session 57): land on Home, not Lists, because the finished shop's card drops off Home's hero by itself (the ticks are cleared). The message is held in memory, not passed as a route param, because linking turns route params into URLs, so a reload or shared link would replay the banner.
- **Recent activity is removed from Home** (#214). History stays in the nav; Lists is unchanged.
- **Pending corrections is removed from Home.** It lives only in the Store's Item catalog, where corrections show as "Proposed: X".
- **Limits on graphs:** Cartel stores no prices and has no item categories (Item locations are per-Store tags, not categories), so spending or category graphs are not possible yet and are not in v1 (see `CHANGE-LOG.md`). v1 uses existing data only.
_Avoid_: Overview, feed
