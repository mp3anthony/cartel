# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-22, session 88)
- Issue #272 replaced this repo's own wrap-up text with the shared `core:wrap-up` skill and added the `.claude/code-repo` marker, which turns on the merge guard. Merged as PR #273 (adc229f); docs and tooling only, no version bump. Merge, guard and branch clean-up results are in the body of #272, which stays open for a planning session to check.
- #269 (private plugin off in `mobile/` settings) is done: PR #270, a079410. `main` is still 0.0.77. Production holds real user data. Vercel deploy unconfirmed.
- Ant's fresh-session check inside `mobile/` passed (Expo loads; the check passed overall). #269 is closed. #266 stays closed.
- The Expo install output flagged skills that can run commands without asking (`eas-workflows` is the broadest: any `eas-cli` and `node` command, and it can create or change files). Ant decides whether to keep them (`claude plugin details expo@claude-plugins-official` lists them; `claude plugin disable expo@claude-plugins-official` turns it off).
- Library notice to raise (standing permission, do not ask): a shared tool entry changed, commits a079410 and 1284d3d. The next session that reads this raises it, or adds it to the open issue titled "Library: entry to check" (wrap-up skill, "Library notice"), deletes this line and says so in its first reply.
- Earlier, from #266 (PR #267, `main` 1dd661b): harness tidy merged (settings baselines with Read deny rules; epic steps live in `docs/workflow.md`, Epics).
- Leftover branches deleted on Ant's go (8 on GitHub, 24 local); 8 local branches with unpushed commits are kept (names in #272).
- #264 raised: Shopping Mode item name still squeezed by stepper, pin and x. Needs a grill.
- Nits carried: unevenly wrapped doc comment at `HistoryScreen.tsx` ~70; `DisclosureRow` title truncates at one line; `ListNameHeading` `trailing` prop unused (kept, Shopping Mode shares it); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
- Decided: red tick for permanent actions only; #259 stays separate; list names stay non-unique; "Personal" not "Private"; Finish shopping stays full width; "Start shopping" stays hidden with no store (only "Attach a store"); Save/Cancel is the tick and cross pair everywhere; Stores tidy (old slice 4a-ii) is dropped, a later Stores finding gets its own issue.
- Still stubs pending a grill: #151, #253, #254, #255, #259, #264.
## Carry-over
- #266 root-session fresh check (Ant), not yet confirmed: one session at the repo root (private plugin off, no `epic-add` in the skill list, all 8 deny rules shown, `mobile/.env.example` readable). Optional: a dummy `mobile/.env.test` read is refused, then delete it.
- Ant to decide whether to keep the Expo skills that run commands without asking, and to auth Expo when he first uses it.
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
1. Planning session checks #272 against its "Done when" list.
2. Ant runs the #266 root-session fresh check when convenient.
3. Ant picks the next item. Suggest grilling #264, or triaging `CHANGE-LOG.md` (rename household is the cheapest win).
4. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259, #264.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.

Next: planning session, check #272 against its "Done when" list; first command `gh issue view 272`.
