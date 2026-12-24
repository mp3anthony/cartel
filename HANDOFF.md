# HANDOFF
> Current state and carry-over only. Rewritten at every wrap-up.
## State (2026-12-24)
- #285 (replace the HTML design page): slice 1 done, with the plan reviewed and Ant's answers recorded in the issue body. Slice 2 is the build; no code or design files changed yet.
- Docs strip-down done and checked in a fresh session (2026-12-23).
- `main` is 0.0.77; Vercel deploy of it unchecked. Production holds real user data.
- 8 local branches with unpushed commits are kept (names in #272).
## Carry-over
- Ant to decide on the Expo plugin skills (some run commands unasked; `eas-workflows` broadest: any `eas-cli` or `node` command). Off: `claude plugin disable expo@claude-plugins-official`. Auth Expo at first use.
- Ant: #266 root-session check (criteria in #266).
- `migration_106` schema drop is overdue (`docs/environment.md`); needs Ant's go.
- iPhone checks open: Shopping Mode tag saves; dimmed tick in the item location picker (`docs/context/brand.md`, Confirm actions); #123 drag auto-scroll; VoiceOver ("Done" / "Report issue" unconfirmed), 120 Hz, Safari touch while scrolling, keyboard open.
- Small app fixes not done: `mobile/package.json` 0.0.76 vs `app.json` 0.0.77 (#285 slice 2 fixes it); iOS location prompt still says adding a supermarket.
- Stubs to grill: #151 (parked), #253, #254, #255, #259, #264.
- `CHANGE-LOG.md` rows await triage (suggested: sign-in hardening, rename household, names, graphs).
- Test data: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Delete by id only.
- Unlogged lag issue: Ant will log it.
- The private Design Reference page still stores the old, unused reference images; removing them needs Ant's go.
Next: `cartel, #285 slice 2, build DESIGN-REFERENCE.md and remove the HTML page`; first command `gh issue view 285`. After that, Ant picks (suggest grilling #264).
