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
The Light, Dark or System choice, labelled "Appearance" on Settings (see `household.md`). System follows the device live. New users start on System. Light is the design baseline; Dark is never the starting point for design. The installed-PWA status bar follows the resolved theme.
_Avoid_: Mode, skin, night mode

**Chain colours**:
Per-chain brand colours used on the dashboard donut, the Home Stores row, the stacked "How often you shop" bars and their legend (#215), and location badges. The same in light and dark, and kept apart from the palette so "one accent only" stays true. The "Other stores" tail of the donut never uses one. A colour too pale for the theme (under 3:1 against the card or inset background) gets a thin outline in the main text colour.
_Avoid_: Store colours, accent variants

### Marks and voice

**App icon**:
A cart with a C monogram and a dotted route, glyph only. The "Cartel" wordmark (in a blackletter face) appears on the splash and in the header, never in the icon.
_Avoid_: Logo (for the icon)

**Voice**:
Warm and friendly: rounded geometry, soft shadows over hard borders, approachable copy. Human, not clinical; friendly, not childish.
_Avoid_: Clinical, childish, playful-quirky

**Anti-references**:
The rejected directions, with reasons, are listed under Rejected in `DESIGN-REFERENCE.md`, including why Home's graphs are not a dense dashboard. The ring or donut progress shape is the one motif kept from them.
_Avoid_: Competitor styling

### App shell

**Bottom nav**:
The floating pill at the bottom of every screen (built in #158, replacing the hamburger): Home, Lists, Stores, History and the Settings gear (icon only) as its last item. The current section is ringed, the gear included on Settings (Feedback rings nothing). The pill hides while the on-screen keyboard is up and in Shopping Mode, which keeps only the back circle. The dashboard is called "Home" here.
_Avoid_: Tab bar, menu, drawer, sidebar

**Focus ring**:
The accent ring round the control that has keyboard focus (web, #287), separate from the bottom nav's ring for the current section. It shows once Tab is pressed and goes on the next tap or click. Limit: the browser's own ring can still show when a text box is tapped, on the first Tab in from the address bar, and after Tab then a click on a button that leaves focus in the text box.
_Avoid_: Selection ring, highlight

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
_Decided in #245._ A shared circle-plus component in the same family as the Back and Close circles. Used for add-item beside the add field. The Lists screen "New list" was briefly a circle plus label row and was reverted to the Home pill by Ant on 16 Dec 2026; the header keeps no right control. Rule: a circle-plus only when it adds one more of something to a list already in view. Where an action needs a word to be understood it stays a labelled pill: Home's and Lists' "New list", Home's "Nearby stores", Create / Join household, Invite someone, History's "Reuse list".
_Avoid_: Plus button, FAB

**List row circles**:
_Decided in #245 (slice 3c, 17 Dec 2026)._ Two neutral ringed circles on each Lists screen row, in place of the old scope icon: Duplicate (two overlapping squares) and Remove (bin). The bin is not red; the red is on the confirm button only (#287). Duplicate is dimmed on an empty list. They are siblings of the row's tap target, never nested in it. Each opens one inline panel under its row, one at a time. Replaces 3b's three circles beside the list name (Duplicate, Share, Remove), which Ant rejected after his iPhone check.
_Avoid_: red bin, overflow menu, modal, circles beside the list name

**Scope toggle**:
_Decided in #245 (slice 3c)._ A two-segment pill at the top of the list screen, house on one side and person on the other, replacing the Share circle. Selected segment is `accentWash` with an accent glyph. Spoken as a radio pair: "Personal" and "Shared with {household}". One-way, see **List screen actions** in `lists.md`. Not used on rows or Home, which keep the plain scope icon.
_Avoid_: share circle, iOS share glyph (means send to another app)

**Pill size**:
_Decided in #245 (slice 3c, approved by Ant)._ Every labelled pill button is drawn 36pt tall with a 44pt hit area and a 15pt label, with 16pt side padding (8 when full width), app-wide, Finish shopping included; this matches the chips and the icon circles. Chosen over a compact size used only in the Store options panel, for one pill size everywhere. The 44pt touch floor still holds. The Shopping Mode row pill is one line, capped at about 24% of the row width, and ellipsises a long label (slice 4d; reverses 4c, whose two-line pill made rows uneven and squeezed the item name). "Health & Beauty" is displayed as "Health" there (display only). Stacked pills keep a 44pt layout box, so only the drawn height shrinks.

**Confirm actions**:
_Decided in #245 (session 68)._ The pair that closes every confirm panel that is not permanent: an X circle (cancel, left) and a tick circle (confirm, right), right-aligned under the sentence, each with an accessibility label naming the action. One shared component, so Save, Create and every confirm look alike. The in-row rename editors (an item's name, and the list name heading) use the same pair, X left and tick right, with the tick labelled "Save". A labelled neutral pill is used only where a third choice cannot be an icon (Finish shopping: Continue at another store, shown as "Another store"). _Permanent actions_ (decided in #287; replaces the 2026-12-05 red tick): remove list, clear all history, delete a shop and leave household confirm with a neutral "Cancel" pill and a red (`negative` fill) button naming the action, content-sized, right-aligned, wrapping if it must, with no X and tick. The visible words are "Remove list", "Clear all history", "Delete this shop", "Leave household" and, for the last member, "Leave and delete" (spoken "Leave and delete household": the full words do not fit beside Cancel at 375px). Busy keeps the button's width with a spinner over it; pressed only scales. No new colour; the sentence alone was judged not enough warning. Finish shopping three-way card: tick is "Done shopping", the neutral pill reads "Another store" (accessible name "Continue at another store"), X cancels; the pill, X and tick share one right-aligned row (Ant, 18 Dec 2026, slice 4d, after the slice 4c iPhone check). The long visible label wrapped to two lines and made the pill look swollen; a full-width pill on its own row above the pair was rejected, and the stacked layout before slice 4b stays rejected; "Keep shopping" and "Move to another store" were rejected wordings. **Share with household** stays a neutral tick (decided, not destructive). The quantity editor's Done is a lone tick circle labelled "Done" with no X, because there is nothing to cancel (each quantity step already saved), so the tick reads as close, not save (decided #245 slice 4a-i). Accepting a proposed item location (the pending-correction line in Shopping and the Location catalog) is a single tick circle, no X, on a row that grows to 44pt (built); a tick plus X pair and keeping the text "Confirm" were rejected. The label is "Accept location for {item}" (decided with Ant, 13 Dec 2026; built in PR #258, replacing the old "Confirm {section}" wording). A bare "Accept location" was rejected: ambiguous for VoiceOver when several rows have proposals. The aisle editor ("Save {aisle}") and the item location picker take the full X (cancel, left) plus tick (save, right) pair, for consistency (decided 12 Dec 2026); a lone tick with the picker's top-right X as cancel was rejected. The picker's top-right Close is removed once it has its own X and tick pair (decided with Ant, 13 Dec 2026); two cancels were rejected as one too many. _Built as recommended, awaiting Ant's confirmation on his iPhone (not decided):_ the picker's pair is always visible and the X always works; the tick is dimmed until the aisle panel is open and holds a valid number, while chips still save on tap; the picker's bottom row holds "Missing one? Tell us" on the left and the pair on the right. Rejected: hiding the pair until the aisle panel opens, because the X must exist once the top-right Close is gone. Finish shopping reasoning: the user chooses whether the list goes to history and off their lists, stays and resets for next week, or shopping continues at another store.
_Avoid_: full-width verb button on a confirm panel, text Cancel pill or verb button on a confirm that is not permanent, red tick

**Chip**:
_Decided in #245 (slice 4b)._ The one pill-shaped toggle or chooser: the item location picker's chips and the History filter chip. One look, so a chip in one place is a chip everywhere; pressed fills with the accent like every pill. A disabled chip only dims, with no dashed ring (the dashed ring stays a ghost pill's).
_Avoid_: tag, filter button

**Disclosure row**:
_Decided in #245 (slice 4b)._ The one folding header: Lists Shared and Personal, History "Not bought" and the Store catalog groups. Title on the left; the count on the right, next to the chevron, in normal text (the Lists count used to be a small caption beside the title, and History's was in brackets). It is a row, so it takes a tint on press, with no scale or accent fill. Spoken as a heading holding a button that reports expanded or collapsed.
_Avoid_: accordion, expander, collapsible bar

**Version footer**:
The Settings footer: two lines, `Cartel. v<version> · Live | Preview | Dev` then the copyright. See `docs/environment.md` and Settings footer in `household.md`.
_Avoid_: Build stamp, About page

**Feedback**:
The "Report issue" screen, entered from the single "Report issue" control on Settings and from the Item location picker's "Missing one? Tell us" link (#154: title "Item location missing" pre-filled and still editable, a cleared title falling back to it, and a read-only "Store: ..." line sent as the report's first line, shown only once the Store's name is known). No type choice and no "what should happen" field; Device / OS is captured automatically; name, title and screenshot are optional. On success a plain "thanks" banner (no issue number); on failure the form is kept. See Report issue in `household.md`.
_Avoid_: Support, contact us, ticket
