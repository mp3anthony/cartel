# HANDOFF
> Current state and carry-over only. Rewritten at every wrap-up.
## State (2026-12-31)
- #287 ("Design clean-up"): slices 1 to 5 of 8 done (PRs #291, #293, #295, #299, #301). Slice 6 (errors) is planned, reviewed and has Ant's go (recommended choices; "Slice 6 plan" in #287). Not built.
- `main` is 0.0.83. Production holds real user data.
- 8 local branches with unpushed commits are kept (names in #272).
## Carry-over
- Ant to decide on the Expo plugin skills (some run commands unasked; `eas-workflows` broadest: any `eas-cli` or `node` command). Off: `claude plugin disable expo@claude-plugins-official`. Auth Expo at first use.
- Ant: #266 root-session check (criteria in #266).
- `migration_106` schema drop is overdue (`docs/environment.md`); needs Ant's go.
- iPhone checks open: slice 5 (list at the end of "Slice 5 plan" in #287); slice 4 (list in #287, "Slice 4 done"; if the VoiceOver handle swipe fails, add visible move buttons; if "Close" in "Chain" cannot be reached, a visible X is Ant's call); slice 3 (list in #287, "Slice 3 done"); slice 2 motion (list in #287, "Slice 2 done"); Cancel and red button on the four permanent confirms; keyboard stays open on the "Share with" words (History pop-up too); a fast double tap on Delete in the History pop-up does not hit the red button; Shopping Mode tag saves; dimmed tick in the item location picker (`docs/context/brand.md`, Confirm actions); #123 drag auto-scroll; VoiceOver (permanent action buttons; "Done" / "Report issue" unconfirmed), 120 Hz, Safari touch while scrolling, keyboard open.
- Small app fix not done: iOS location prompt still says adding a supermarket.
- Stubs to grill: #151 (parked), #253, #254, #255, #259, #264.
- `CHANGE-LOG.md` rows await triage (suggested: sign-in hardening, rename household, names, graphs).
- Test data: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Delete by id only.
- Unlogged lag issue: Ant will log it.
- The private Design Reference page (the published copy of the old HTML page) still exists and is no longer updated. The old reference images are still stored in it. Removing either needs Ant's go.
- Seen while planning slice 3, not in any issue: the Stores screen's "Find stores near me" rows can cut off the distance; duplicating a list named with a date suggests a wrong copy number in place of the year (`mobile/src/lib/duplicateName.ts`). Not in slice 5: the `Select` pop-up has no spoken title.
- Seen while planning slice 6, not in it: a failed load can leave a store name missing (list detail, Lists, Shopping Mode) or a location pin missing (list detail) with no error.
Next: `cartel, #287, slice 6 errors build`, first command `gh issue view 287`.
