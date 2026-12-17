# Brand

How Cartel looks and sounds, plus the app shell that frames every screen. Colour values live in `mobile/src/theme/tokens.ts` and `mobile/src/theme/chainColors.ts`, never here.

## Language

### Palette and theme

**Burnt orange**:
The light-theme accent, the single accent of the palette.
_Avoid_: Orange, brand red

**Gold**:
The dark-theme accent, paired with the app icon's dark ground.
_Avoid_: Yellow, amber

**Ground**:
The page background colour of each theme. The dark ground is locked to the app icon's dark ground.
_Avoid_: Background colour, canvas

**Theme**:
The Light, Dark or System choice, labelled "Appearance" on Settings (see `household.md`). System follows the device live. Light is the default and the design baseline; Dark is a user option, never the starting point for design. The installed-PWA status bar follows the resolved theme.
_Avoid_: Mode, skin, night mode

**Chain colours**:
Per-chain brand colours used on the dashboard donut, the Home Stores row, the stacked "How often you shop" bars and their legend (#215), and location badges. The same in light and dark, and kept apart from the palette so "one accent only" stays true. The "Other stores" tail of the donut never uses one.
_Avoid_: Store colours, accent variants

### Marks and voice

**App icon**:
A cart with a C monogram and a dotted route, glyph only. The "Cartel" wordmark (in a blackletter face) appears on the splash and in the header, never in the icon.
_Avoid_: Logo (for the icon)

**Voice**:
Warm and friendly: rounded geometry, soft shadows over hard borders, approachable copy. Human, not clinical; friendly, not childish.
_Avoid_: Clinical, childish, playful-quirky

**Anti-references**:
The rejected directions in `02-DESIGN-REFERENCE.html`: neon or glow accents, dark-first theming, illustration-led onboarding, gradients on list or shopping surfaces, and dense analytics-style dashboards. The ring or donut progress shape is the one motif kept. How the Home graphs reconcile with the dashboard rejection (decided in #110, not built yet) is in `02-DESIGN-REFERENCE.html`.
_Avoid_: Competitor styling

### App shell

**Bottom nav**:
The floating pill at the bottom of every screen (built in #158, replacing the hamburger): Home, Lists, Stores, History and the Settings gear (icon only) as its last item. The current section is ringed, the gear included on Settings (Feedback rings nothing). The pill hides while the on-screen keyboard is up and in Shopping Mode, which keeps only the back circle. The dashboard is called "Home" here.
_Avoid_: Tab bar, menu, drawer, sidebar

**Settings gear**:
The icon-only fifth item in the bottom nav (accessibility label "Settings"); a nav link like the others, ringed while Settings is open. Hides with the bottom nav. It opens Settings, see `household.md`.
_Avoid_: Menu, cog

**Back circle**:
The circular chevron button at the header's left, before the wordmark (accessibility label "Back"), built in #157. Shown on drill-down screens only: list detail, Shopping Mode, a Store's item catalog, Feedback, Store missing, household setup (reached from Settings), and the Stores picker when opened to attach a store to a list. Not on Home, Lists, plain Stores, History or Settings (the bottom-nav destinations, the gear's screen included). It does what the browser Back does.
_Avoid_: Back arrow, back chevron

**Close circle**:
The same ringed circle with an X (label "Close"), for dialogs that need a close control. Built in #157 as a shared component; first caller is the Home graph pop-ups (#215).
_Avoid_: Dismiss button

**Add circle**:
_Decided in #245; built in draft PR #258, not on `main`._ A shared circle-plus component in the same family as the Back and Close circles. Used for add-item beside the add field. The Lists screen "New list" was briefly a circle plus label row (draft PR #258) and was reverted to the Home pill by Ant on 16 Dec 2026; the header keeps no right control. Rule: a circle-plus only when it adds one more of something to a list already in view. Where an action needs a word to be understood it stays a labelled pill: Home's and Lists' "New list", Home's "Nearby stores", Create / Join household, Invite someone, History's "Reuse list".
_Avoid_: Plus button, FAB

**List header circles**:
_Decided in #245 (grilled 17 Dec 2026); built in draft PR #258 (slice 3b), not on `main`._ Three ringed circles beside the list name, left to right: Duplicate (two overlapping squares), Share with household (a house with a plus, the shared marker; the iOS share glyph was rejected because it means send to another app; personal lists in a household only) and Remove list (bin). All neutral: the bin is not red, the red is on the confirm tick only. Duplicate is dimmed on an empty list. The row is top-aligned, so a long wrapped name keeps the circles beside its first lines, not centred on the whole name. They open one panel in one slot under the heading, one panel at a time (Duplicate dialog, Remove and Share confirms, Store options). Store options is an inline panel opened by a labelled pill beside the accent "Start shopping" pill, not a modal.
_Avoid_: red bin, overflow menu, modal

**Confirm actions**:
_Decided in #245 (session 68); built in draft PR #258, not on `main`._ The pair that closes every confirm panel: an X circle (cancel, left) and a tick circle (confirm, right), right-aligned under the sentence, each with an accessibility label naming the action. One shared component, so Save, Create and every confirm look alike. The in-row rename editors (an item's name, and the list name heading) use the same pair, X left and tick right, with the tick labelled "Save" (built in draft PR #258, not on `main`). A labelled neutral pill is used only where a third choice cannot be an icon (Finish shopping: Continue at another store). Destructive tint (decided 2026-12-05): the tick on a permanent action (remove list, clear all history, delete a shop, leave household) takes `palette.negative` on ring and glyph; the X stays neutral and every other tick stays normal. No new colour; the sentence alone was judged not enough warning. Finish shopping three-way card: tick is "Done shopping", the neutral pill reads "Continue at another store", X cancels; "Keep shopping" and "Move to another store" were rejected wordings. **Share with household** stays a neutral tick (decided, not destructive). A pressed red tick keeps the normal accent fill (built). Accepting a proposed item location (the pending-correction line in Shopping and the Location catalog) is a single tick circle, no X, on a row that grows to 44pt (built); a tick plus X pair and keeping the text "Confirm" were rejected. The label is "Accept location for {item}" (decided with Ant, 13 Dec 2026; built in draft PR #258, not on `main`, replacing the old "Confirm {section}" wording). A bare "Accept location" was rejected: ambiguous for VoiceOver when several rows have proposals. The aisle editor ("Save {aisle}") and the item location picker take the full X (cancel, left) plus tick (save, right) pair, for consistency (decided 12 Dec 2026; built in draft PR #258, not on `main`); a lone tick with the picker's top-right X as cancel was rejected. The picker's top-right Close is removed once it has its own X and tick pair (decided with Ant, 13 Dec 2026; built in draft PR #258, not on `main`); two cancels were rejected as one too many. _Built as recommended, awaiting Ant's confirmation on his iPhone (not decided):_ the picker's pair is always visible and the X always works; the tick is dimmed until the aisle panel is open and holds a valid number, while chips still save on tap; the picker's bottom row holds "Missing one? Tell us" on the left and the pair on the right. Rejected: hiding the pair until the aisle panel opens, because the X must exist once the top-right Close is gone. Finish shopping reasoning: the user chooses whether the list goes to history and off their lists, stays and resets for next week, or shopping continues at another store.
_Avoid_: full-width verb button on a confirm panel, text Cancel pill

**Version footer**:
The Settings footer: two lines, `Cartel. v<version> · Live | Preview | Dev` then the copyright. See `docs/environment.md` and Settings footer in `household.md`.
_Avoid_: Build stamp, About page

**Feedback**:
The "Report issue" screen, entered from the single "Report issue" control on Settings and from the Item location picker's "Missing one? Tell us" link (#154: title "Item location missing" pre-filled and still editable, a cleared title falling back to it, and a read-only "Store: ..." line sent as the report's first line, shown only once the Store's name is known). No type choice and no "what should happen" field; Device / OS is captured automatically; name, title and screenshot are optional. On success a plain "thanks" banner (no issue number); on failure the form is kept. See Report issue in `household.md`.
_Avoid_: Support, contact us, ticket
