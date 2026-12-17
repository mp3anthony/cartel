/**
 * Pure rules for the list screen's header circles and panels (#245 slice 3b). No React, no
 * imports, so `scripts/check-list-screen-actions.mjs` can run it directly.
 */

export const REMOVE_LIST_LABEL = 'Remove list';
export const SHARE_LIST_LABEL = 'Share with household';
/** The confirm ticks carry their own labels so VoiceOver does not hear the circle's name twice. */
export const CONFIRM_REMOVE_LIST_LABEL = 'Confirm remove list';
export const CONFIRM_SHARE_LIST_LABEL = 'Confirm share with household';
export const STORE_OPTIONS_LABEL = 'Store options';
export const CLOSE_STORE_OPTIONS_LABEL = 'Close store options';

/** The one list-level panel open under the heading at a time. */
export type ListPanel = 'duplicate' | 'remove' | 'share' | 'storeOptions';

export type ListHeaderAction = {
  key: 'duplicate' | 'share' | 'remove';
  label: string;
  disabled: boolean;
};

/**
 * The circles beside the list name, left to right: Duplicate, Share (personal lists in a
 * household only) and Bin. Duplicate is also disabled for an empty list.
 */
export function listHeaderActions({
  canShare,
  hasItems,
  busy,
}: {
  canShare: boolean;
  hasItems: boolean;
  busy: boolean;
}): ListHeaderAction[] {
  const actions: ListHeaderAction[] = [
    { key: 'duplicate', label: 'Duplicate list', disabled: busy || !hasItems },
  ];

  if (canShare) {
    actions.push({ key: 'share', label: SHARE_LIST_LABEL, disabled: busy });
  }

  actions.push({ key: 'remove', label: REMOVE_LIST_LABEL, disabled: busy });

  return actions;
}
