# HANDOFF
> Current state and carry-over only. Rewritten at every wrap-up.
## State (2027-01-02)
- #310 (issue tidy-up) is done and closed: #254 merged into #253; the agreed changes to its checklist are at the end of its body.
- #287 ("Design clean-up") is finished and closed: all 8 slices merged (last: PR #307, charts).
- `main` is 0.0.87. Production holds real user data.
- In-app feedback issues now get `needs-triage` (PR #308; `report-feedback` version 6 deployed). No test report filed yet.
- 8 local branches with unpushed commits are kept (names in #272).
## Carry-over
- Ant to decide on the Expo plugin skills (some run commands unasked; `eas-workflows` broadest: any `eas-cli` or `node` command). Off: `claude plugin disable expo@claude-plugins-official`. Auth Expo at first use.
- Ant: #266 root-session check (criteria in #266).
- `migration_106` schema drop is overdue (`docs/environment.md`); needs Ant's go.
- iPhone checks open: slice 8 (7 checks at the end of "Slice 8 plan" in #287; if a double tap on a column does not open History in VoiceOver, the fallback is a labelled button over the number and date only); slice 7 (6 checks at the end of "Slice 7 plan" in #287; in dark, if the "Missing one? Tell us" press is too faint, use the `border` tint); slice 6 (7 checks at the end of "Slice 6 plan" in #287); slice 5 (list at the end of "Slice 5 plan" in #287); slice 4 (list in #287, "Slice 4 done"; if the VoiceOver handle swipe fails, add visible move buttons; if "Close" in "Chain" cannot be reached, a visible X is Ant's call); slice 3 (list in #287, "Slice 3 done"); slice 2 motion (list in #287, "Slice 2 done"); Cancel and red button on the four permanent confirms; keyboard stays open on the "Share with" words (History pop-up too); a fast double tap on Delete in the History pop-up does not hit the red button; Shopping Mode tag saves; dimmed tick in the item location picker (`docs/context/brand.md`, Confirm actions); #123 drag auto-scroll; VoiceOver (permanent action buttons; "Done" / "Report issue" unconfirmed), 120 Hz, Safari touch while scrolling, keyboard open.
- `npm ci` in `mobile/` reports audit advisories; not looked at.
- Small app fix not done: iOS location prompt still says adding a supermarket.
- Stubs to grill: #151 (parked), #253, #255, #259, #264.
- `CHANGE-LOG.md` rows await triage (suggested: sign-in hardening, rename household, names, graphs).
- Test data: lists "ZZ test 102" (59344e62-4855-4942-acda-d3d45f8fe244) and "ZZ test 111" (5a348252-1488-4cf2-9d02-a904ba20546a). Delete by id only.
- Unlogged lag issue: Ant will log it.
- The private Design Reference page (the published copy of the old HTML page) still exists and is no longer updated. The old reference images are still stored in it. Removing either needs Ant's go.
- Seen while planning slice 3, not in any issue: the Stores screen's "Find stores near me" rows can cut off the distance; duplicating a list named with a date suggests a wrong copy number in place of the year (`mobile/src/lib/duplicateName.ts`). The `Select` pop-up has no spoken title.
- Not in slice 6: a failed load can leave a store name missing (list detail, Lists, Shopping Mode) or a location pin missing (list detail) with no error; the household start-up error screen in `App.tsx` has no "Try again" waiting state; the session start-up error screen still shows the browser's error text; on the Home lists-error page a dismissed confirmation banner reappears after "Try again"; diagnostics log the friendly lost-connection sentence, not the browser's error.
- Charts, known limits: a store name of about 55 characters slightly overlaps the ring; a very long name could push the pop-up charts down (not measured).
- Follow-up: a shared tool entry needs updating (changed, 2026-12-31).
Next: `cartel, iPhone checks for #287`, first read: the iPhone checks line above, then `gh issue view 287`.
