# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-03, session 67)
- #245 (button cleanup and UI consistency) grilled, audited and planned. Decisions are recorded as "decided in #245, not yet built" in `docs/context/lists.md`, `docs/context/brand.md`, `docs/conventions.md` and `02-DESIGN-REFERENCE.html` (docs PR from branch `docs/245-button-consistency-decisions`). The plan and slice order are in the #245 issue body. No code written; Ant has not given the build go. He checks UI and UX on his iPhone before anything merges to live (note on the issue).
- Parallel sessions rules and four wrap-up checks added to `docs/workflow.md` (#256, merged).
- New issues, all stubs pending a grill with docs session: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency).
- Last `03-SPEC.md` section active: none. `main` stays at 0.0.76; no app code touched. Production holds real user data. CONTEXT-MAP.md checked, no change needed (no new glossary files).
## Carry-over
- #245 build: slices 1, 2, 3a, 3b, then 4b and 4a (any time after 1). Start with the Code Writer on slice 1. Sidenotes for the build: update the `App.tsx` "no right control" comment in slice 1; fix the stale "household screen" comment in `ListDetailScreen.tsx`; add `scripts/check-duplicate-name.mjs` to the pre-PR list in `docs/conventions.md`; bump the patch version per code PR or once per draft-PR epic (orchestrator's call). Settled: Finish shopping stays full width (Shopping Mode exception), duplicate numbering is lowest unused, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel rule confirmed.
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open. Ant raises problems as normal reports.
- #151 (learned walking order) open and parked, needs its own grill.
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). A note; Ant to confirm wording.
- Nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- `CHANGE-LOG.md` rows still pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). A read-only triage was run this session: suggested order captcha, rename household, names, spending graphs; rename household is the cheapest win; names and spending need a short grill; captcha only if abuse is real. Not recorded elsewhere, ask for it again if wanted.
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
1. Ant's go on the #245 build (Code Writer, slice 1 first, in a fresh session).
2. Ant's iPhone tag check in Shopping Mode.
3. `migration_106` drop, only on Ant's separate go.
- Not ready without a grill: #151, #253, #254, #255.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
