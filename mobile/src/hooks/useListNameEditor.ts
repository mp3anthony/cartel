import { useEffect, useRef, useState } from 'react';

import { listRenameStep } from '../lib/listName';

/**
 * The open/draft/submit state of the list name editor, shared by the list screen and
 * Shopping Mode (#245 slice 2). The write itself is not here: each screen runs it through
 * its own existing mechanism (`mutate()` on the list screen, a local busy flag in Shopping
 * Mode) and calls `onSuccess` when it lands, so there is no second busy or error path.
 *
 * `sessionRef` counts editor sessions; a write that resolves after the editor was
 * cancelled, or reopened, must not close the newer session (same guard as
 * `finishEditing` for item rows). Unchanged names close silently with no write. The
 * editor closes by itself if the list disappears (removed by another member).
 * `onClose` runs on every close, so the screen can drop the note shown under the editor;
 * `isCurrent` lets a late failure tell that its editor has gone (#287 slice 6).
 *
 * Call it above every early return in the screen, like any hook.
 */
export function useListNameEditor({
  currentName,
  write,
  onClose,
}: {
  /** The list's name now, or null when the list is not loaded or is gone. */
  currentName: string | null;
  /** Runs the rename write; must call `onSuccess` only after it succeeded. */
  write: (name: string, onSuccess: () => void, isCurrent: () => boolean) => void;
  onClose?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const sessionRef = useRef(0);

  function cancel() {
    sessionRef.current += 1;
    setEditing(false);
    setDraft('');
    onClose?.();
  }

  function begin() {
    if (currentName === null) {
      return;
    }
    sessionRef.current += 1;
    setDraft(currentName);
    setEditing(true);
  }

  function submit() {
    if (currentName === null) {
      return;
    }

    const step = listRenameStep(draft, currentName);

    if (step === 'empty') {
      return;
    }

    if (step === 'unchanged') {
      cancel();
      return;
    }

    const session = sessionRef.current;

    const isCurrent = () => sessionRef.current === session;

    write(
      draft.trim(),
      () => {
        if (isCurrent()) {
          cancel();
        }
      },
      isCurrent,
    );
  }

  // The list was removed while the editor was open: nothing is left to rename.
  useEffect(() => {
    if (editing && currentName === null) {
      cancel();
    }
  }, [editing, currentName]);

  return { editing, draft, setDraft, begin, cancel, submit };
}
