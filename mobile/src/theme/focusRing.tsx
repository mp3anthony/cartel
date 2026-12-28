import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useTheme } from './ThemeProvider';

/**
 * The keyboard focus ring (#287): one 2px accent ring on web, drawn by a stylesheet that
 * `FocusRing` adds, never by a component's own styles. It shows only once Tab has been used
 * and goes again on the next pointer press, so a tapped text box does not get it. Until
 * then the browser's own ring is left alone as the fallback: never add `outline: none` for
 * when the attribute is absent.
 *
 * The default ring sits 2px outside the element. Spread `ringInner` on a Pressable whose 44pt
 * hit box is larger than the shape drawn inside it (the ring goes round its first child), and
 * `ringFlush` where there is no room for the gap. A scroller that holds controls needs
 * `RING_SPACE` of padding, cancelled by an equal negative margin, or the ring is clipped.
 */
const web = Platform.OS === 'web';

export const RING_SPACE = 4;

export const ringInner: object = web ? { dataSet: { focusRing: 'inner' } } : {};
export const ringFlush: object = web ? { dataSet: { focusRing: 'flush' } } : {};

function removeTabIndex(node: unknown) {
  (node as Element | null)?.removeAttribute('tabindex');
}

function removeTabIndexAsButton(node: unknown) {
  removeTabIndex(node);
  (node as Element | null)?.setAttribute('role', 'button');
}

/**
 * For a pointer-only backdrop. Use only on a Pressable with no `accessibilityRole` or `role`
 * prop (a button role renders a native `<button>`, which stays focusable), and never with
 * `disabled`, which would write `tabindex` back. `tabIndex={-1}` is not enough because the
 * pop-up focus trap calls `.focus()`.
 */
export const noTabStop: object = web ? { ref: removeTabIndex } : {};

/**
 * `noTabStop` that is still announced as a button. Use only on a Pressable with no
 * `accessibilityRole` or `role` prop, and never with `disabled` (see `noTabStop`).
 */
export const noTabStopButton: object = web ? { ref: removeTabIndexAsButton } : {};

const TAB_STOPS =
  'button, input, textarea, select, a[href], [tabindex]';

function hasTabStop(node: Element) {
  return Array.from(node.querySelectorAll(TAB_STOPS)).some(
    (child) => child.getAttribute('tabindex') !== '-1' && !child.matches(':disabled'),
  );
}

function refuseFocusOverControls(node: unknown) {
  const scroller = node as HTMLElement | null;

  if (scroller) {
    scroller.focus = (options) => {
      if (!hasTabStop(scroller)) {
        HTMLElement.prototype.focus.call(scroller, options);
      }
    };
  }
}

/**
 * For a pop-up's ScrollView. Chrome lets `.focus()` land on any scroller, so the focus trap,
 * searching from the last element back, would stop on it instead of on the last control. This
 * applies Tab's own rule to `.focus()`: a scroller takes it only with no tab stop inside, so
 * long plain text can still be scrolled from the keyboard.
 */
export const noScrollerFocus: object = web ? { ref: refuseFocusOverControls } : {};

const STYLE_ID = 'cartel-focus-ring';
const KEYBOARD_ATTRIBUTE = 'data-keyboard-focus';

const CSS = `
html[data-keyboard-focus] :focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; z-index: 1; }
html[data-keyboard-focus] [data-focus-ring="flush"]:focus-visible { outline-offset: 0; }
html[data-keyboard-focus] [data-focus-ring="inner"]:focus-visible { outline: none; }
html[data-keyboard-focus] [data-focus-ring="inner"]:focus-visible > :first-child { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
[tabindex], input, textarea { scroll-margin: 4px; }
`;

/** Renders nothing: installs the ring's stylesheet and the Tab / pointer listeners on web. */
export function FocusRing() {
  const tokens = useTheme();

  useEffect(() => {
    if (!web || typeof document === 'undefined') {
      return;
    }

    let style = document.getElementById(STYLE_ID);

    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    const root = document.documentElement;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        root.setAttribute(KEYBOARD_ATTRIBUTE, '');
      }
    };
    const onPointerDown = () => root.removeAttribute(KEYBOARD_ATTRIBUTE);

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      root.removeAttribute(KEYBOARD_ATTRIBUTE);
      style.remove();
    };
  }, []);

  // Follows the in-app Light / Dark choice.
  useEffect(() => {
    if (!web || typeof document === 'undefined') {
      return;
    }

    document.documentElement.style.setProperty('--focus-ring', tokens.color.accent);
  }, [tokens]);

  return null;
}
