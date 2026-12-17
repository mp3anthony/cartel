# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-17, session 77)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slices 1, 1b, 2 and 3a are built, independently reviewed and checked on Ant's iPhone (all passed, 17 Dec). Version still 0.0.76 (bump once, at the end of the epic PR).
- Slice 3b is built (ade109f), independently reviewed (approve, no defects, nits only) and pushed to draft PR #258; NOT yet checked on Ant's iPhone. Plan and review fixes are in the #245 body. Q1 (confirm ticks "Confirm remove list", "Confirm share with household", docs updated) and Q2 (Start shopping accent `PrimaryButton`) are done. Ant's iPhone checks are listed in the #245 Log (session 77): wrapped-name circle alignment, Store options pill wrapping at 375pt, one panel at a time, panels closed after navigating, VoiceOver labels, glyphs in both themes.
- 3b nits left as is: Share panel closes if `inHousehold` briefly flips; VoiceOver does not announce an open panel; errors may be off-screen (#259).
- Slice 3b design, decided in a grill: circles Duplicate, Share (personal lists in a household only), Bin beside the list name; one panel slot under the heading, one panel open at a time; "Store options" pill opens an inline panel (Change store, Remove store immediate, cross); stacked bottom pills deleted; no #259 work.
- Slice 3a low notes: the plan folds in `setBusy(false)` in `finally` and the emoji surrogate cut; the loaded guard stays (TypeScript needs it) and internal double spaces stay.
- Decided: "Share with household" stays a neutral tick; red tick for permanent actions only (built); #259 stays separate; list names stay non-unique (numbering only fills the Duplicate suggestion).
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
- `main` stays at 0.0.76; production holds real user data.
## Carry-over
- Bump the patch version once at the end of the epic PR. Settled: Finish shopping stays full width, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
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
1. Ant checks 3b on his iPhone (PR #258 preview) and raises problems. Then plan and build 4b, 4a (Planner, Code Writer, separate Code Reviewer each), then one version bump and merge on Ant's go, after his iPhone sign-off.
2. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
