import { useCallback, useState } from 'react';

import type { ItemsView } from './useListItems';

/**
 * Where an error note belongs (#287 slice 6): at the top of the page, under the list name
 * editor, or under one item's row.
 */
export type ErrorAt = 'page' | 'listName' | { itemId: string; kind: 'rename' | 'quantity' };

/** `retry` false means the note offers no "Try again" (a name clash). */
export type ScreenError = { message: string; at: ErrorAt; retry: boolean };

/**
 * The one write error of list detail and Shopping Mode, with its place. A newer error, or
 * `setError(null)` at the start of the next write, replaces it, so there is only ever one.
 */
export function useScreenError() {
  const [error, setState] = useState<ScreenError | null>(null);

  const setError = useCallback(
    (message: string | null, at: ErrorAt = 'page', retry = true) => {
      setState(message === null ? null : { message, at, retry });
    },
    [],
  );

  /** For the name editor closing: its note goes with it. */
  const clearListNameError = useCallback(() => {
    setState((current) => (current?.at === 'listName' ? null : current));
  }, []);

  /** Clears only if no newer error has replaced `shown`. */
  const clearIfSame = useCallback((shown: ScreenError | null) => {
    setState((current) => (current === shown ? null : current));
  }, []);

  return { error, setError, clearListNameError, clearIfSame };
}

/** The error belonging under this item's row, or null. */
export function rowErrorFor(error: ScreenError | null, itemId: string) {
  if (!error || typeof error.at !== 'object' || error.at.itemId !== itemId) {
    return null;
  }
  return { message: error.message, kind: error.at.kind, retry: error.retry };
}

/** True for a page error, and for a row error whose row is no longer on screen. */
export function isPageError(error: ScreenError, view: ItemsView): boolean {
  const { at } = error;
  if (typeof at !== 'object') {
    return at === 'page';
  }
  return !(view.status === 'loaded' && view.items.some((item) => item.id === at.itemId));
}
