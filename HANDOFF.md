# HANDOFF
> Where we left off: current state and carry-over only. Rewritten at every wrap-up.
## Current state (2026-12-05, session 70)
- #245 (button cleanup and UI consistency) is being built on the epic branch `feat/245-slice-1-circle-family`; draft PR #258 now holds slice 1 plus slice 1b. Version still 0.0.76 (bump once, at the end of the epic PR).
- Slice 1b (shared `ConfirmActions`, `TickCircle`, confirm panels, aisle, composer and proposed-location ticks, plus docs) is built in two local commits (9bdf10d, 374b494) and independently reviewed APPROVE. A follow-up commit fixed the review nits (accessibility label wording in `brand.md`, aisle Save label in `conventions.md`, a comment wrap in `SettingsScreen.tsx`). Nothing from 1b is pushed yet.
- Decided: "Share with household" stays a neutral tick (not destructive-tinted).
- Still stubs pending a grill: #253 (end of shop: archive the list and ask whether to keep it), #254 (Home complete-shop option, after #253), #255 (non-button UI consistency), #259 (panels that open inline do not scroll into view).
- `main` stays at 0.0.76; production holds real user data.
## Carry-over
- On-iPhone checks pending (Ant): empty Lists screen (a8cac98; Ant said OK to proceed, re-check not confirmed); Lists "Create list" tick keeps keyboard focus; History delete pair not clipped in the popup footer; Finish card at 375pt; proposed-location row is 44pt.
- Sidenotes for the build: add `scripts/check-duplicate-name.mjs` to the pre-PR list in `docs/conventions.md`; bump the patch version once at the end of the epic PR. Settled: Finish shopping stays full width, duplicate numbering is lowest unused, "Start shopping" stays hidden with no store (only "Attach a store"), Save/Cancel is the tick and cross pair everywhere.
- Decide whether #259 joins the epic (recommended: separate).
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
1. Push slice 1b to PR #258 when Ant says go; Ant runs the on-iPhone checks above.
2. Slice 2 (first fix the `InlineRowEditor` order, which is tick left and X right, to match the X-left, tick-right pair used everywhere else), then 3a, 3b, 4b, 4a. Then one version bump and merge on Ant's go.
3. `migration_106` drop and the Shopping Mode tag check, only on Ant's go.
- Not ready without a grill: #151, #253, #254, #255, #259.
## Where things live
- Vocabulary: `CONTEXT-MAP.md`, `docs/context/`. Decisions: `docs/adr/`.
- `docs/conventions.md`, `docs/lessons.md`, `docs/environment.md`, `docs/workflow.md`.
- `01-CRD.md`, `02-DESIGN-REFERENCE.html`, `03-SPEC.md`; out-of-spec inbox `CHANGE-LOG.md`.
- Rules: `CLAUDE.md`.
