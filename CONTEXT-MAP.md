# Context Map

Cartel is a shared shopping-list app for households: lists that live with a household, stores that are known to everyone, and a Shopping Mode that lists items in a fixed Layout order. Its vocabulary splits into eight contexts.

## Contexts

- [Household](./docs/context/household.md): who you shop with: the household, its members, invite codes and anonymous identity
- [Lists](./docs/context/lists.md): the lists themselves: personal and shared lists, items, check-off and copying
- [Rows](./docs/context/rows.md): the row and editor primitives: the add-item composer, rename, the location pin and the Compact row
- [Locations](./docs/context/locations.md): where items are inside a store: item locations, the Layout order sequence, corrections and the Item catalog
- [Stores](./docs/context/stores.md): the global, anonymous store layer: stores, chains, attaching a list to a store and the seeded Store catalog
- [Shopping](./docs/context/shopping.md): the act of shopping: Shopping Mode, Layout order and finishing a shop
- [History](./docs/context/history.md): looking back: Shop history, Items located, the History filter and the Dashboard
- [Brand](./docs/context/brand.md): palettes, theme, chain colours, the app icon and voice, plus the app shell (menu, version footer, feedback)

## Relationships

- **Brand → everything**: every context obeys the palette, touch-target and voice rules; a term elsewhere never overrides them.
- **Household → Lists**: a shared list is visible to every member of that household; a personal list is visible only to its owner.
- **Lists → Stores**: a list can be attached to a store.
- **Lists → Locations**: an item's Item location is found by matching its name against that store's Item locations.
- **Locations ↔ Shopping**: Shopping Mode reads Item locations to sort items into Layout order, and Finish shopping writes an anonymous check-off record (kept for #151, no longer drives the order).
- **Shopping → History**: Finish shopping writes a Shop history entry, which the History screen and the Dashboard read.
- **Rows → Lists, Shopping**: list detail and Shopping Mode share the add-item composer and the Compact row.
- **Hard boundary**: Locations and Stores never carry household or list knowledge. Location data is global and anonymous; list data is household-private; the two never share an access-control path (`docs/adr/0002-location-global-list-private.md`, `03-SPEC.md` section 0).

**Old words:** `03-SPEC.md` section 0, the ADRs and the code use pre-#94 words: location = Store, section = Item location. Mapping in `docs/context/locations.md`; read it before the spec.

Other knowledge: `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md` (process terms and roles); decisions in `docs/adr/`.
