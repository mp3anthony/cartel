# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-12, session 71)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258 holds slice 1 (Ant's iPhone check passed 12 Dec, including the empty Lists screen) and most of slice 1b (9d84179 is on origin; `main` is merged locally only, so 3280056 and 5e10568 are not pushed). Version still 0.0.76 (bump once, at the end of the epic PR).
- Slice 1b remainder: aisle editor and item location picker get the full X (cancel, left) plus tick (save, right) pair (decided 12 Dec, not built); the "Accept location for {item}" label; remove the picker's top-right Close. The docs flips are done in this pass.
- Decided with Ant (13 Dec): the item location picker's top-right Close is removed once it has its own X and tick pair; the proposed-location accept label is "Accept location for {item}" (a bare "Accept location" rejected).
- Decided: "Share with household" stays a neutral tick; red tick for permanent actions only (built); #259 stays separate.
- Slice 1b remainder is parked ready-for-agent (13 Dec). The reviewed plan is the #245 comment headed 'Slice 1b remainder, reviewed plan'. Ant parked it without explicitly confirming the dimmed-tick option: the builder uses (a) (pair always visible, X always works, tick dimmed until the aisle panel is open with a valid number, chips save on tap; detail in `docs/context/brand.md`), and Ant confirms or overrules it on the iPhone check.
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
- `main` stays at 0.0.76; production holds real user data.
## Carry-over
- On-iPhone checks pending (Ant): Lists "Create list" tick keeps keyboard focus; History delete pair not clipped in the popup footer; Finish card at 375pt; proposed-location row is 44pt; after the 1b remainder: aisle tick reachable with the number pad up (#259 still open), picker row about 24pt taller at 375pt, VoiceOver reads "Save aisle, dimmed", "Save Aisle 12" and "Accept location for {item}".
- Sidenotes for the build: add `scripts/check-duplicate-name.mjs` to the pre-PR list in `docs/conventions.md`; bump the patch version once at the end of the epic PR. Settled: Finish shopping stays full width, duplicate numbering is lowest unused, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open. Ant raises problems as normal reports.
- #151 (learned walking order) open and parked, needs its own grill.
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). A note; Ant to confirm wording.
- Nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- `CHANGE-LOG.md` rows still pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). A read-only triage suggested the order captcha, rename household, names, spending graphs; rename household is the cheapest win; names and spending need a short grill; captcha only if abuse is real.
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
0. Push the local `main` merge (3280056, 5e10568) and this docs pass to PR #258 when Ant says go.
1. Ant confirms the dimmed-tick rule; then Code Writer in a fresh session on the reviewed plan, then a separate Code Reviewer (aisle and picker pair, remove the picker Close, Accept location label).
2. Slice 2 (first fix the `InlineRowEditor` order, which is tick left and X right, to match the X-left, tick-right pair used everywhere else), then 3a, 3b, 4b, 4a. Then one version bump and merge on Ant's go.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
