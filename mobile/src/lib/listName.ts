/**
 * Pure rules for renaming a list from its heading (#245 slice 2). No React, no imports, so
 * `scripts/check-list-name.mjs` can run it directly.
 *
 * List names are not unique (the numbering for new copies lives in `duplicateName.ts` and only
 * fills in a suggestion), so a rename does no clash check.
 */

/** The `lists.name` length cap the rename field enforces. */
export const LIST_NAME_MAX_LENGTH = 60;

/**
 * What submitting `draft` should do for a list currently called `current`: nothing yet
 * ('empty': the trimmed draft is blank, the tick stays dimmed), close without a write
 * ('unchanged': the trimmed draft equals the current name exactly, case-sensitive, so
 * "milk run" to "Milk Run" still saves), or write ('save').
 */
export function listRenameStep(draft: string, current: string): 'empty' | 'unchanged' | 'save' {
  const trimmed = draft.trim();

  if (trimmed.length === 0) {
    return 'empty';
  }

  return trimmed === current ? 'unchanged' : 'save';
}

/** The spoken name of the tappable list name: "Rename list {name}". */
export function renameListLabel(name: string): string {
  return `Rename list ${name}`;
}
