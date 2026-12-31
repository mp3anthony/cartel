import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';

import { reducedPulse, useReduceMotion } from '../theme/motion';
import { useTheme } from '../theme/ThemeProvider';

/**
 * The only loading ring (#287). `label` is its spoken name; pass `null` inside a control that
 * already has a name, which hides it from screen readers. With Reduce Motion on the ring stays
 * still and fades gently (web; on native it is just still).
 */
export function Spinner({
  label,
  size,
  color,
}: {
  label: string | null;
  size?: ActivityIndicatorProps['size'];
  color?: string;
}) {
  const tokens = useTheme();
  const reduceMotion = useReduceMotion();

  return (
    <ActivityIndicator
      {...(label === null ? { 'aria-hidden': true } : { accessibilityLabel: label })}
      size={size}
      color={color ?? tokens.color.accent}
      animating={!reduceMotion}
      hidesWhenStopped={false}
      style={reducedPulse(reduceMotion)}
    />
  );
}
