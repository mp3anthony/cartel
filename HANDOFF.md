# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-04, session 68)
- #245 (button cleanup and UI consistency) is being built. Slice 1 (circle family, SVG close/save icons, add-item circle, Lists "New list" circle plus label) is in draft PR #258 (`feat/245-slice-1-circle-family`): built, independently reviewed APPROVE through a8cac98, version still 0.0.76 (the bump happens once, at the end of the epic's PR). Ant checked it on his iPhone: the "New list" row (circle left, label after it, where the old pill was, never in the header) is right. On the empty Lists screen it sat too low; fixed in a8cac98 (EmptyState `flushBottom`), NOT yet re-checked on iPhone. Reviewer nits left: `ui.tsx` AddCircle doc comment over 100 chars; `HeaderCircleButton` doc comment covers only back and close.
- New decisions this session (docs PR, "decided in #245, not yet built"): confirm panels become the sentence plus one right-aligned row of X and tick circles (full accessibility labels); Finish shopping with new checked items is a three-way choice (tick, labelled "Continue at another store" pill, X); `RowConfirm` and the form dialogs use the same pair; one shared `ConfirmActions`, built as new slice 1b right after slice 1. Slice order: 1 (in PR #258), 1b, 2, 3a, 3b, 4b, 4a. Audit table and open questions are in the #245 issue body.
- New issue #259 (panels that open inline do not scroll into view, app-wide focus behaviour), stub, pending a grill with the docs session. Related to #245 and #255.
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency).
- Wrap-up checks: no issue closed so nothing to unblock; #245, #259 and PR #258 match reality; `CONTEXT-MAP.md` checked, no change needed (Confirm actions went into the existing `brand.md`); ambiguous words: "focus points" and the destructive tint are open, recorded in #259 and #245. `main` stays at 0.0.76; production holds real user data.
## Carry-over
- Open questions for Ant (all in #245): destructive tint (`palette.negative` exists, so it is a choice, not a new colour: tick for permanent actions only, ring and glyph, X neutral?); the accept control on a proposed item location (audit row 14, uncovered); wording of the three-way Finish card; whether #259 joins the epic (recommended: separate, but decide before slice 1b).
- Sidenotes for the build: add `scripts/check-duplicate-name.mjs` to the pre-PR list in `docs/conventions.md`; bump the patch version once at the end of the epic PR. Settled: Finish shopping stays full width, duplicate numbering is lowest unused, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open. Ant raises problems as normal reports.
- #151 (learned walking order) open and parked, needs its own grill.
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). A note; Ant to confirm wording.
- Nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- `CHANGE-LOG.md` rows still pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). A read-only triage suggested the order captcha, rename household, names, spending graphs; rename household is the cheapest win; names and spending need a short grill; captcha only if abuse is real. Not recorded elsewhere, ask for it again if wanted.
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
1. A fresh session continues draft PR #258: Ant re-checks the empty Lists screen on iPhone and answers the open questions above.
2. Slice 1b: shared `ConfirmActions` (Code Writer, then a separate reviewer).
3. The rest of the slice order: 2, 3a, 3b, 4b, 4a. Then one version bump and merge on Ant's go.
4. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
