# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-22, session 88)
- #272 (shared `core:wrap-up` skill, merge guard) is built and merged (PRs #273, #274) and the old branches are cleaned up. Only the planning-session check remains; results are in its body. 8 local branches with unpushed commits are kept (names in #272).
- #275 (split the three oversized glossary files) is open, `ready-for-agent`.
- `main` is 0.0.77. Production holds real user data. Vercel deploy of 0.0.77 is unconfirmed (not yet checked).
- Last active `03-SPEC.md` section: none this session (docs and tooling only).
- Library notice to raise (standing permission, do not ask): a shared tool entry changed, commits a079410 and 1284d3d. The next session that reads this raises it, or adds it to the open issue titled "Library: entry to check" (wrap-up skill, "Library notice"), deletes this line and says so in its first reply.
## Carry-over
- Ant to decide whether to keep the Expo skills that run commands without asking, and to auth Expo when he first uses it. `eas-workflows` is the broadest (any `eas-cli` and `node` command; can create or change files). `claude plugin details expo@claude-plugins-official` lists them; `claude plugin disable expo@claude-plugins-official` turns it off.
- #266 root-session fresh check (Ant), not yet confirmed (#266 stays closed): one session at the repo root (private plugin off, no `epic-add` in the skill list, all 8 deny rules shown, `mobile/.env.example` readable). Optional: a dummy `mobile/.env.test` read is refused, then delete it.
- `migration_106` schema drop is overdue (`docs/environment.md`, Migrations). Needs Ant's separate go.
- Ant to tag an item in Shopping Mode on his iPhone to confirm it saves.
- #123 drag auto-scroll and other shipped work still need an iPhone check: VoiceOver, 120 Hz, iOS Safari touch while scrolling, keyboard open. Fold in VoiceOver on slice 4a-i (reads "Done" and "Report issue"), not confirmed in its iPhone check.
- Stubs pending a grill: #151 (learned walking order, parked), #253, #254, #255, #259, #264 (Shopping Mode item name still squeezed by stepper, pin and x).
- `03-SPEC.md` still says learned route (Slice 7, `shop_sessions` line, Definition of Done). Ant to confirm wording.
- `CHANGE-LOG.md` rows pending Ant's triage (captcha, first name or nickname, rename household, category and spending graphs). Suggested order: captcha, rename household, names, spending graphs; rename household is the cheapest win.
- Decided: red tick for permanent actions only; #259 stays separate; list names stay non-unique; "Personal" not "Private"; Finish shopping stays full width; "Start shopping" stays hidden with no store (only "Attach a store"); Save/Cancel is the tick and cross pair everywhere; Stores tidy (old slice 4a-ii) is dropped, a later Stores finding gets its own issue.
- UI nits: unevenly wrapped doc comment at `HistoryScreen.tsx` ~70; `DisclosureRow` title truncates at one line; `ListNameHeading` `trailing` prop unused (kept, Shopping Mode shares it); ScopeToggle segments abut so the middle border may look doubled; VoiceOver does not announce an open panel; errors may be off-screen (#259); no "Confirm remove {name}" tick label on Lists rows.
- Other nits, verified real: uneven comment wraps in `mobile/src/navigation/types.ts` and `mobile/src/screens/FeedbackScreen.tsx`; `mobile/package-lock.json` says 0.0.36; iOS location permission string in `mobile/app.json` says "location".
- Known: after a reload, Back goes to Home.
- Test data on the shared Supabase project, anonymous and inert: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Clean up by id only, never a blanket wipe.
- Ant mentioned an unlogged lag issue; he will log it himself.
## Next
1. #275: split the oversized glossary files.
2. Planning session checks #272 against its "Done when" list.
3. Ant runs the #266 root-session fresh check when convenient.
4. After #275, Ant picks. Suggest grilling #264, or triaging `CHANGE-LOG.md`.
5. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.

Next: cartel, #275, split the oversized glossaries; first command `gh issue view 275`.
