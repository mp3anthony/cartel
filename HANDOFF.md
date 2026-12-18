# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-19, session 85)
- Epic #245 (button cleanup and UI consistency) is DONE. Draft PR #258 was marked ready and squash-merged to `main` (01e4931). Version bumped once to 0.0.77. Issue #245 closed. A fresh Sonnet reviewer approved the whole PR.
- Slice 4a-i was committed (89fd2ea) and Ant's iPhone check passed. Slice 4a-ii (Stores screen tidy) is DROPPED (undefined); a later Stores finding gets its own issue.
- `main` is 0.0.77. Production holds real user data. Whether Vercel deployed `main` is unconfirmed.
- #264 raised: Shopping Mode item name still squeezed by stepper, pin and x. Needs a grill.
- Nits carried: unevenly wrapped doc comment at `HistoryScreen.tsx` ~70; `DisclosureRow` title truncates at one line; `ListNameHeading` `trailing` prop unused (kept, Shopping Mode shares it); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
- Decided: red tick for permanent actions only; #259 stays separate; list names stay non-unique; "Personal" not "Private"; Finish shopping stays full width; "Start shopping" stays hidden with no store (only "Attach a store"); Save/Cancel is the tick and cross pair everywhere.
- Still stubs pending a grill: #151, #253, #254, #255, #259, #264.
## Carry-over
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- Confirm the Vercel production deploy of 0.0.77 (not yet checked).
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- VoiceOver on slice 4a-i (reads "Done" and "Report issue") was not confirmed in the iPhone check; fold into the #123 VoiceOver pass below.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open.
- #151 (learned walking order) open and parked, needs its own grill.
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). Ant to confirm wording.
- Nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- `CHANGE-LOG.md` rows pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). Suggested order: captcha, rename household, names, spending graphs; rename household is the cheapest win.
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
1. Ant picks the next item. Suggest grilling #264, or triaging `CHANGE-LOG.md` (rename household is the cheapest win).
2. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259, #264.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
