# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-18, session 83)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258. Slices 1, 1b, 2, 3a and 3c are built, reviewed and checked on Ant's iPhone (passed).
- Slice 4b (Chip, DisclosureRow) is built and reviewed; its iPhone checklist is still mostly open. Slice 4c was built and reviewed, but **Ant's iPhone check of 4c FAILED** (18 Dec): the two-line row pill made rows uneven and squeezed the item name, and the two-line Finish pill looked swollen.
- **Slice 4d (rework of 4c) is BUILT** (59b265e, pushed to draft PR #258): row pill one line (24% cap, ellipsis), item name one line, "Health & Beauty" shown as "Health" (display only), Finish pill "Another store" (accessible name "Continue at another store") on one row with the X and tick. Code Writer built it, a separate Code Reviewer approved with changes (`minWidth: 0` on the name Pressable, applied), docs updated. Rendered at 375pt in both themes in a throwaway harness; the real Shopping screen and VoiceOver were not rendered. **Ant's iPhone check of 4d is still open** (preview). Plan is in the #245 body.
- Slice 4a-i: scope decided (Report issue ghost pill at standard size, QuantityEditor Done as a tick, Save/Cancel grep check). Needs a fresh Planner pass and review; recorded in the #245 body. Build it next (4d is done), one writer at a time.
- Slice 4a-ii (Stores screen tidy) is DROPPED (undefined). A later Stores finding gets its own issue.
- #264 raised: Shopping Mode item name still squeezed by stepper, pin and x (4d only partly fixes it). Needs a grill; not in this PR.
- Version still 0.0.76 (bump once, at the end of the epic PR). `main` stays at 0.0.76; production holds real user data.
- Nits carried: unevenly wrapped doc comment at `HistoryScreen.tsx` ~70; `DisclosureRow` title truncates at one line; `ListNameHeading` `trailing` prop unused (kept, Shopping Mode shares it); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
- Decided: red tick for permanent actions only; #259 stays separate; list names stay non-unique; "Personal" not "Private"; Finish shopping stays full width.
- Still stubs pending a grill: #253, #254, #255, #259, #264.
## Carry-over
- Bump the patch version once at the end of the epic PR. Settled: "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open.
- #151 (learned walking order) open and parked, needs its own grill.
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). Ant to confirm wording.
- Nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- `CHANGE-LOG.md` rows pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). Suggested order: captcha, rename household, names, spending graphs; rename household is the cheapest win.
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
1. Ant checks slice 4d on the preview (iPhone, both themes): one-line pill and name, equal row heights, "Another store" with X and tick on one row, VoiceOver name.
2. Fresh Planner pass for 4a-i, reviewed, then build the same way (Code Writer, separate Code Reviewer, Docs).
3. Ant checks 4b, 4c/4d and 4a-i on his iPhone, then one version bump and merge on his go.
4. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259, #264.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
