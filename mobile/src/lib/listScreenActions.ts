/**
 * Pure rules for the list screen's scope toggle, panels and labels (#245 slice 3c). No React,
 * no imports, so `scripts/check-list-screen-actions.mjs` can run it directly.
 */

/** The confirm controls carry their own labels so VoiceOver does not hear a control's name twice. */
export const CONFIRM_REMOVE_LIST_LABEL = 'Confirm remove list';
/** The visible words on the red button; its spoken name stays the label above. */
export const REMOVE_LIST_BUTTON_TEXT = 'Remove list';
export const CONFIRM_SHARE_LIST_LABEL = 'Confirm share with household';
export const STORE_OPTIONS_LABEL = 'Store options';
export const CLOSE_STORE_OPTIONS_LABEL = 'Close store options';
export const START_SHOPPING_LABEL = 'Start shopping';
export const PERSONAL_SEGMENT_LABEL = 'Personal';

/** Shown when someone taps the person side of a shared list: sharing cannot be undone (ADR 0006). */
export const SHARED_IS_ONE_WAY_NOTE =
  "A shared list can't be made personal again. To keep a personal copy, duplicate it from your Lists.";

/** The list-level panels that open under the heading, one at a time. */
export const LIST_PANELS = ['share', 'storeOptions'] as const;
export type ListPanel = (typeof LIST_PANELS)[number];

export function sharedSegmentLabel(householdName: string | null): string {
  return `Shared with ${householdName ?? 'your household'}`;
}

export type ScopeToggleState =
  | { show: false }
  | {
      show: true;
      selected: 'personal' | 'shared';
      sharedAction: 'confirmShare' | 'none';
      personalAction: 'explainOneWay' | 'none';
      disabled: boolean;
    };

/**
 * The house/person switch. A personal list with no household has nothing to switch to, so
 * the screen shows the static person icon instead. The switch only goes one way: personal to
 * shared, behind a confirm; the person side of a shared list explains why not.
 */
export function scopeToggle({
  shared,
  inHousehold,
  busy,
}: {
  shared: boolean;
  inHousehold: boolean;
  busy: boolean;
}): ScopeToggleState {
  if (!inHousehold && !shared) {
    return { show: false };
  }

  return {
    show: true,
    selected: shared ? 'shared' : 'personal',
    sharedAction: shared ? 'none' : 'confirmShare',
    personalAction: shared ? 'explainOneWay' : 'none',
    disabled: busy,
  };
}
