import type { TextStyle } from 'react-native';

import type { Tokens } from './tokens';

/**
 * The look of a text box that cannot be typed in while a write is in flight (#287): sunken
 * background, quieter text and a dashed outline, so it reads as locked by shape as well as
 * colour. Applied when `editable` is false, after the input's base style.
 */
export function lockedField(tokens: Tokens): TextStyle {
  return {
    backgroundColor: tokens.color.surfaceSunken,
    color: tokens.color.textSecondary,
    borderStyle: 'dashed',
    borderColor: tokens.color.textSecondary,
  };
}
