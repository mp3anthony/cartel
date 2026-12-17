# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-17, session 79)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slices 1, 1b, 2 and 3a are built, reviewed and checked on Ant's iPhone (passed). Slice 3b was built (ade109f) and checked; it asked for changes, which became slice 3c.
- **Slice 3c is built, independently reviewed (approve after one fix: a stale error after Cancel on a Lists row) and its docs checked against the code; pushed to draft PR #258. NOT yet checked on Ant's iPhone.** Scope: house/person scope toggle (one-way, tick and X before sharing), Duplicate and Bin circles on Lists rows, collapsible Shared and Personal sections, equal Start shopping and Store options pair, Store options row with X top right, smaller pills app-wide (36 drawn, 44 hit, label 15, Finish shopping included). Plan and decisions: #245 body. Docs updated (`lists.md`, `brand.md`, `conventions.md`, `02-DESIGN-REFERENCE.html`).
- Version still 0.0.76 (bump once, at the end of the epic PR). `main` stays at 0.0.76; production holds real user data.
- Nits carried: `ListNameHeading` `trailing` prop is now unused (kept, Shopping Mode shares the component); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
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
1. Ant checks slice 3c on his iPhone (PR #258 preview; checklist in the #245 body, "Ant's iPhone checks" under the 3c plan) and raises any problems.
2. Then plan and build 4b, 4a (Planner, Code Writer, separate Code Reviewer each), then one version bump and merge on Ant's go, after his iPhone sign-off.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
