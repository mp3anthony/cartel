# Stores

The stores themselves, global and shared by every household, and the seeded catalog they come from.

## Language

### Stores

**Store**:
A shop, global and shared across all households (old UI word: Location). Stores come only from the Store catalog; users cannot create, rename, move or edit one, and no code path deletes one.
_Avoid_: Shop, place. In the UI never "location" for a store; the code keeps `location`.

**Store location**:
Where a store is on the map (its GPS position), used for nearby-store wording.
_Avoid_: Address, position (in the UI)

**Location Services**:
The iPhone's own name for its GPS switch. Phone permission messages say this, never bare "location", so it cannot be confused with a Store location or an Item location. It is the phone's setting, not a Cartel concept.

**Chain**:
The brand a store belongs to: New World, PAK'nSAVE, Four Square, Woolworths or FreshChoice. Always set from the catalog row, never chosen by the user and never inferred from the name. There is no "Other". SuperValue is deliberately not offered; a new brand needs a migration.
_Avoid_: Brand, banner, franchise

**Merge prompt**:
Retired by #107 with user-created stores.
_Avoid_: Dedupe, duplicate warning

**Attach**:
Linking a list to a store (the list detail "Attach a store" control, and "Change store" / "Remove store" inside the "Store options" panel; built in PR #258 (#245 slice 3b)). Any household member may do so. Detaching is attaching nothing.
_Avoid_: Assign, link, select

### Store catalog

**Store catalog**:
Not the Item catalog (the per-store screen of items). The seeded, Cartel-maintained list of supermarket and grocery chain branches (New World, PAK'nSAVE, Four Square, Woolworths, FreshChoice, SuperValue if any remain) in Christchurch and surrounding area, roughly Rangiora to Lincoln and the coast. Compiled from the brands' own store locators and OpenStreetMap, never from Google Maps; Ant spot-checks it before seeding. No independents, dairies or other shop types. Users find a store from it by nearby (one shared 2 km radius, the same on Home and the Stores page) when Location Services is allowed, otherwise by name search with a brand filter. The picker's list puts the stores in the household's Shop history first (most visits first), then alphabetical; the nearby list stays ordered by distance. Staleness is accepted; Store missing reports and corrections are the freshness mechanism.
_Avoid_: Places search, maps integration, catalog (unqualified)

**Canonical name**:
The one agreed form of a catalog store's name: brand plus branch, e.g. "New World Riccarton", stored alongside its brand. Unique across the catalog. Exists to end differing spellings and duplicates. The brand also drives the badge (brand colour plus name text; New World is solid red; Four Square and FreshChoice show their red with a green or blue ring so the three reds can be told apart; real logos are a separate follow-up needing permission).
_Avoid_: Display name, nickname

**Store missing report**:
The only way a user adds a store: a report that a store is absent from the catalog. Report-only; Ant adds it. There is no temporary or custom store in the meantime.
_Avoid_: Add store, suggest a store
