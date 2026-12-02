---
name: epic-add
description: Raise and track an epic, a parent GitHub issue for a large body of work, with native sub-issues and an optional draft PR. Use when Ant says "start an epic", "raise an epic", "make this an epic", or when a grilled idea produces more than one piece of work. Also use while an epic is in flight, when a slice lands and its issue, the draft PR and the epic need updating.
---

# Epic

An **epic** is a parent issue for a large section of work. It carries the `epic` label (so Ant can filter by it) and has one native GitHub sub-issue per task. Roles, labels, review and merge rules are in `docs/workflow.md`; this skill only adds the epic-specific steps and does not repeat them.

## Raising an epic

1. **Check for duplicates first.** Run the earlier-related-work lookup in `docs/workflow.md` (Flow step 3). If the work belongs to an existing epic, add sub-issues to it instead of filing a new one.
2. **Ask: "Is a draft PR intended?"** Always ask, before filing anything.
   - **Yes (draft-PR epic):** the bulk of the work lands on one milestone branch behind a draft PR, so the live site is untouched until Ant says merge.
   - **No (issue-by-issue epic):** the epic is just the parent that ties the issues together. Each sub-issue ships on its own through the normal flow and closes when merged.
3. **Propose the split (draft-PR epics only).** Sort the tasks into two groups and let Ant adjust:
   - **Before the draft PR:** anything better shipped to live first on its own PR, such as prerequisites, independent fixes and anything the bulk work depends on.
   - **In the draft PR:** the bulk work that should not touch live until it is all ready.
   Say why each task is in its group.
4. **Fan out.** One native sub-issue per task, in order, with dependencies stated. Each sub-issue is sized to fit one session within the token / context budget in `docs/workflow.md`, or says how it splits into sessions. (Cartel has no separate one-slice-per-session rule.)
5. **File the epic.** Labels `epic` plus the usual triage labels. Body: a short plain-terms section (what it is for, what is being done), the mode (draft PR or issue-by-issue), the two groups with order and dependencies, and a progress list of the sub-issues. Create the `epic` label first if the repo does not have it.
6. **Draft PR (draft-PR epics).** Open it when the first bulk slice is ready, not before. Its description carries the epic link and the same progress list.

## While the epic is in flight

When a sub-issue lands (live on `main`, or merged onto the draft branch):

- Close the sub-issue with a one-line comment saying where it landed. A `Closes #n` keyword only fires on a merge to `main`, so an issue that lands on the draft branch is closed by hand.
- Update the progress list in the draft PR description and in the epic body, so Ant can follow progress on GitHub.
- Keep the epic open until every sub-issue is closed or landed.

## Finishing

- **Draft-PR epic:** when every sub-issue is in the draft PR, close them and update the epic. The PR is the one that closes the epic when it merges (on Ant's word, per Review and merge approval), with one version bump.
- **Issue-by-issue epic:** the epic closes when its last sub-issue closes. Normal per-issue versioning applies.

## Notes

- Nested epics are fine: any parent issue with sub-issues carries the `epic` label.
- A progress list is a plain list of issues and their state. It is not a test checklist for Ant, which `docs/workflow.md` (Flow step 3) still forbids.
- The `needs-manual-test` label stays disabled by default; it may be used while a long-running draft-PR epic is in flight (see Labels in `docs/workflow.md`).
- Slices merged onto the draft branch do not bump the version; the epic's PR takes the one patch bump.
- The scope check (Flow step 2 in `docs/workflow.md`) still applies before filing an epic.
