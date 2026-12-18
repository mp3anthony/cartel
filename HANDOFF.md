# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-18, session 81)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slices 1, 1b, 2, 3a and 3c are built, reviewed and checked on Ant's iPhone (passed; 3b asked for changes, which became 3c).
- **Slice 4b is built, independently reviewed (approve, nits only), docs updated; pushed to draft PR #258. NOT yet checked on Ant's iPhone.** Shared `Chip` and `DisclosureRow` in `ui.tsx` replace the picker and History chips and the Lists, History "Not bought" and Store catalog folding headers. TextLink deliberately not built (one caller; rejected alternative recorded in `docs/conventions.md`). Visible changes: Lists section count on the right at body size, folding headers dim on press and now announce expanded or collapsed, "Not bought" shows its count on the right. Plan and iPhone checklist: #245 body, "Slice 4b reviewed plan". Ant keeps VoiceOver in the checklist but may skip testing it.
- **Slice 4c (the two 4b iPhone fixes) is built, independently reviewed (approve, nits only), docs updated; pushed to draft PR #258 (6313f71). NOT yet checked on Ant's iPhone.** Shopping Mode row pill now wraps to two lines ("Health & Beauty" was truncating). The Finish shopping card shows the "Continue at another store" pill, cross and tick on one row (Ant reversed the stacked layout; the pill label is expected to wrap at 375pt; wrapping was reasoned, not rendered, so check it). To check: other confirm panels (e.g. Reset list) look unchanged; both themes. Not fixed, out of scope: the item name ("Make up") stays squeezed in Shopping Mode rows by the stepper, pin and x (suggested as its own issue, Ant has not said yes).
- 4a is split: 4a-i (Report issue pill at the standard size, QuantityEditor Done as a tick, Save/Cancel grep check) is planned and reviewed; 4a-ii (Stores screen tidy) is blocked because Ant has not said what it means. Open questions for Ant before 4a-i: Report issue ghost pill vs filled (recommend ghost); Done as a tick vs the word (recommend tick).
- Version still 0.0.76 (bump once, at the end of the epic PR). `main` stays at 0.0.76; production holds real user data.
- Nits carried: unevenly wrapped doc comment at `HistoryScreen.tsx` ~70; `DisclosureRow` title truncates at one line; `ListNameHeading` `trailing` prop is unused (kept, Shopping Mode shares the component); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
- Decided: red tick for permanent actions only; #259 stays separate; list names stay non-unique; "Personal" not "Private".
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
## Carry-over
- Bump the patch version once at the end of the epic PR. Settled: Finish shopping stays full width, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.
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
1. Ant checks slice 4c and the rest of 4b on his iPhone (PR #258 preview; 4b checklist in the #245 body under the 4b plan) and raises any problems.
2. Ant answers the 4a-i questions (and says what "Stores screen tidy" means). Then build 4a-i (the plan was reviewed this session, in the conversation only; re-plan with the Planner from the answers, it is short), Code Writer, separate Code Reviewer. Then one version bump and merge on Ant's go, after his iPhone sign-off.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
