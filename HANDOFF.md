# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-17, session 78)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slices 1, 1b, 2 and 3a are built, reviewed and checked on Ant's iPhone (passed). Slice 3b is built (ade109f) and reviewed. Version still 0.0.76 (bump once, at the end of the epic PR).
- Ant checked 3b on his iPhone and asked for changes. Grilled, planned and independently reviewed this session as **slice 3c**; NOT built. The full plan, the six review fixes and the decisions are in the #245 body (sections "Slice 3c decisions" and "Slice 3c reviewed plan"). Ant builds it in a fresh session when ready. Build order: Code Writer from the plan, separate Code Reviewer, then Ant's iPhone check.
- 3c decisions (Ant): list screen top to bottom is a house/person pill toggle, list name, "Shopping at X", then equal-size "Start shopping" and "Store options". The toggle is one-way (a shared list cannot go back to personal; the DB enforces it, ADR 0006, no schema or RLS change) and keeps a tick and X confirm before sharing. Duplicate and Bin leave the list screen and sit on each Lists row, replacing the icon. Lists screen has collapsible Shared and Personal sections, both open; Shared is hidden with no household and no shared lists; the no-lists empty message is unchanged. Store options open: Start shopping hidden, Change store, Remove store and X on one row, X top right. Smaller pills app-wide (36pt drawn in a 44pt tap area, label 15), Finish shopping included; this amends `02-DESIGN-REFERENCE.html` (approved by Ant).
- 3c reverses two 3b decisions (circles beside the name, the Share circle), so 3b's remaining iPhone checks are superseded where 3c replaces them. Docs still say 3b (`lists.md`, `brand.md`, `conventions.md`, design reference); the 3c build updates them.
- 3b nits that carry into 3c: VoiceOver does not announce an open panel; errors may be off-screen (#259).
- Decided: red tick for permanent actions only (built); #259 stays separate; list names stay non-unique (numbering only fills the Duplicate suggestion); "Personal" not "Private" for the section name.
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
- `main` stays at 0.0.76; production holds real user data.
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
1. Ant starts a fresh session to build 3c from the plan in the #245 body (Code Writer, then a separate Code Reviewer), then checks it on his iPhone (PR #258 preview).
2. Then plan and build 4b, 4a (Planner, Code Writer, separate Code Reviewer each), then one version bump and merge on Ant's go, after his iPhone sign-off.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
