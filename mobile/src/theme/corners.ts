import { Platform, type ViewStyle } from 'react-native';

/**
 * Apple-style corners for cards, sheets and large panels: the shared design rules' shape
 * (`conventions/design.md` in the `core` plugin). Native uses `borderCurve`. Web uses the
 * superellipse with a radius a quarter larger where the browser has `corner-shape`, and the
 * plain radius elsewhere. The check is made once here because react-native-web
 * `StyleSheet` cannot express `@supports`; it passes unknown properties through.
 */
const SHAPE = 'superellipse(1.4)';
const web = Platform.OS === 'web';
const supportsShape =
  web && typeof window !== 'undefined' && window.CSS?.supports?.('corner-shape', SHAPE) === true;

export function cardCorners(radius: number): ViewStyle {
  if (!web) {
    return { borderRadius: radius, borderCurve: 'continuous' };
  }
  if (supportsShape) {
    return { borderRadius: radius * 1.25, ...({ cornerShape: SHAPE } as object) };
  }
  return { borderRadius: radius };
}
