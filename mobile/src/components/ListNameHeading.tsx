import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LIST_NAME_MAX_LENGTH, renameListLabel } from '../lib/listName';
import { pressScale, useReduceMotion } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';
import type { Tokens } from '../theme/tokens';
import { InlineRowEditor } from './ui';

/**
 * The list's name as the heading of the list screen and of Shopping Mode (#245 slice 2),
 * and the one place a list is renamed: tap the name, the in-row editor opens with the
 * shared X and tick pair (`InlineRowEditor`). Plain text, no pencil and no underline.
 *
 * Not editing: a header-role wrapper around a button Pressable labelled "Rename list
 * {name}" (the tap target is at least 44pt tall; a long name wraps in full). `trailing`
 * is an optional slot after the name (the list screen no longer fills it since slice 3c; the row is top-aligned so a long wrapped name keeps it beside its first lines). It is hidden
 * while editing, when the editor takes the whole row. The editor sits in a plain View so
 * its `flex: 1` root does not collapse in the scroll column. `error` is the failed rename's
 * note, drawn under the editor only (#287 slice 6).
 *
 * State lives in `useListNameEditor`; this component only draws it.
 */
export function ListNameHeading({
  name,
  editing,
  draft,
  onChangeDraft,
  onBegin,
  onSubmit,
  onCancel,
  busy = false,
  trailing,
  error,
}: {
  name: string;
  editing: boolean;
  draft: string;
  onChangeDraft: (text: string) => void;
  onBegin: () => void;
  onSubmit: () => void;
  onCancel: () => void;
  busy?: boolean;
  trailing?: ReactNode;
  error?: ReactNode;
}) {
  const tokens = useTheme();
  const styles = useMemo(() => createStyles(tokens), [tokens]);
  const reduceMotion = useReduceMotion();

  if (editing) {
    return (
      <View style={styles.editorArea}>
        <InlineRowEditor
          value={draft}
          onChangeText={onChangeDraft}
          accessibilityLabel="List name"
          onSubmit={onSubmit}
          onCancel={onCancel}
          busy={busy}
          submitDisabled={draft.trim().length === 0}
          maxLength={LIST_NAME_MAX_LENGTH}
        />
        {error}
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View accessibilityRole="header" style={styles.nameArea}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={renameListLabel(name)}
          onPress={onBegin}
          style={({ pressed }) => [styles.nameButton, pressScale(pressed, reduceMotion)]}
        >
          <Text style={styles.name}>{name}</Text>
        </Pressable>
      </View>
      {trailing}
    </View>
  );
}

function createStyles(tokens: Tokens) {
  return StyleSheet.create({
    editorArea: {
      gap: tokens.space.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: tokens.space.sm,
    },
    nameArea: {
      flex: 1,
      minWidth: 0,
    },
    nameButton: {
      minHeight: tokens.minTouchTarget,
      justifyContent: 'center',
    },
    name: {
      fontSize: tokens.fontSize.title,
      fontWeight: '700',
      color: tokens.color.textPrimary,
    },
  });
}
