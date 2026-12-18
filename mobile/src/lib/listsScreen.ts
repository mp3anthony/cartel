/**
 * Pure rules for the Lists screen: the Shared and Personal sections and each row's Duplicate
 * and Bin circles (#245 slice 3c). No runtime imports, so `scripts/check-lists-screen.mjs`
 * can run it directly.
 */

export type SectionKind = 'shared' | 'personal';

export const SECTION_TITLES: Record<SectionKind, string> = {
  shared: 'Shared',
  personal: 'Personal',
};

/** Splits lists by `householdId`, keeping the incoming order within each group. */
export function groupListsByScope<T extends { householdId: string | null }>(
  lists: T[],
): { shared: T[]; personal: T[] } {
  const shared: T[] = [];
  const personal: T[] = [];

  for (const list of lists) {
    (list.householdId === null ? personal : shared).push(list);
  }

  return { shared, personal };
}

export type RowAction = {
  key: 'duplicate' | 'remove';
  label: string;
  disabled: boolean;
};

/** The circles on a row, left to right. Duplicate is also disabled for an empty list. */
export function listRowActions({
  name,
  itemCount,
  busy,
}: {
  name: string;
  itemCount: number;
  busy: boolean;
}): RowAction[] {
  return [
    { key: 'duplicate', label: `Duplicate list ${name}`, disabled: busy || itemCount === 0 },
    { key: 'remove', label: `Remove list ${name}`, disabled: busy },
  ];
}

/** The section header's spoken label, for example "Shared lists, 3". */
export function sectionHeaderLabel(kind: SectionKind, count: number): string {
  return `${SECTION_TITLES[kind]} lists, ${count}`;
}

export function sectionEmptyText(kind: SectionKind, inHousehold: boolean): string {
  if (kind === 'personal') {
    return 'No personal lists yet.';
  }

  return inHousehold ? 'No shared lists yet.' : 'Lists you share with a household show here.';
}

/** Shared is hidden for someone with no household and no shared lists. */
export function showSharedSection(inHousehold: boolean, sharedCount: number): boolean {
  return inHousehold || sharedCount > 0;
}

export type RowPanel = { listId: string; kind: 'duplicate' | 'remove' };

/** A row panel closes itself when its list is gone (removed, or a refresh dropped it). */
export function rowPanelStillValid(panel: RowPanel | null, listIds: string[]): boolean {
  return panel === null || listIds.includes(panel.listId);
}
