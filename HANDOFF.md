# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-16, session 73)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slice 1 is done (Ant's iPhone check passed 12 Dec). Slice 1b is complete and pushed (aisle editor and item location picker X plus tick pair, picker top-right Close removed, "Accept location for {item}" label). Version still 0.0.76 (bump once, at the end of the epic PR).
- Session 73: Ant reverted the Lists screen "New list" from the circle plus label row back to the labelled pill, same as Home's (16 Dec). Built, independently reviewed (approve), pushed as 5c86f27. True revert to main's shape: empty Lists shows the pill in the empty state, with lists one standalone content-sized pill; dead label code and `flushBottom` removed. Docs and the epic body updated. Ant checks it on iPhone (pill at content width, empty Lists screen).
- Slice 2 is planned and independently reviewed, NOT built. The reviewed plan is in the epic #245 body under "Slice 2 reviewed plan". Ant builds it in a fresh session: Code Writer on that plan, then a separate Code Reviewer.
- Decided with Ant (13 Dec): the picker's top-right Close is removed now it has its own X and tick pair; the proposed-location accept label is "Accept location for {item}" (a bare "Accept location" rejected).
- Decided: "Share with household" stays a neutral tick; red tick for permanent actions only (built); #259 stays separate.
- Dimmed-tick option (a) was built without Ant explicitly confirming it: pair always visible, X always works, tick dimmed until the aisle panel is open with a valid number, chips save on tap (detail in `docs/context/brand.md`). Ant confirms or overrules it on the iPhone check.
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
- `main` stays at 0.0.76; production holds real user data.
## Carry-over
- On-iPhone checks pending (Ant): Lists "Create list" tick keeps keyboard focus; History delete pair not clipped in the popup footer; Finish card at 375pt; proposed-location row is 44pt. Lists "New list" pill at content width, and the empty Lists screen. 1b remainder: no top-right X in the picker; X and tick sit bottom right; tick dimmed until a valid aisle number; tick reachable with the number pad up (#259 still open); picker row about 24pt taller at 375pt with a long name; VoiceOver reads "Save aisle, dimmed", "Save Aisle 12" and "Accept location for {item}".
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
1. Ant checks the 1b remainder on iPhone and confirms or overrules the dimmed-tick rule.
2. Build slice 2 from the reviewed plan in the #245 body (first fix the `InlineRowEditor` order to X left, tick right via the shared `ConfirmActions`, no `keepFocus`; plain-text tappable list name heading on the list screen and Shopping Mode; unchanged name closes silently). Planner's seven defaults and Ant's iPhone checks are in the plan. Then 3a, 3b, 4b, 4a, then one version bump and merge on Ant's go.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
