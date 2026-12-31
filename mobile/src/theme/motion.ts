import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  type StyleProp,
  type View,
  type ViewStyle,
} from 'react-native';

/**
 * Press feedback for controls (#156), in one place. The curves and durations below are the
 * shared design rules' values (`conventions/design.md` in the `core` plugin); every control
 * that scales or fills on press gets it from the helpers here, never from its own numbers.
 *
 * Curves and durations are *strings with units*, not numbers: they are CSS values that
 * react-native-web passes through to the DOM as `transition-*` properties. They do nothing
 * on native, where only the (instant) scale applies. Web-only properties are spread
 * `as object` only when `Platform.OS === 'web'`, the same pattern as the drag handle in
 * `ReorderableList.tsx`.
 *
 * Rules: scale is instant on press (0ms) and eases back on release (quiet, enter curve);
 * the accent fill eases in slowly (feedback, enter curve) and out quickly (quiet, exit
 * curve). Modal fades get the feedback duration and these curves from `usePopupFade`.
 * With Reduce Motion on, nothing scales and the fill is instant: the state still
 * changes, it just does not move. The transition is declared on the *destination* state
 * (CSS uses the new state's transition), which is why rest and pressed differ.
 */
// `mobile/public/index.html` copies these values (no script checks that page).
export const motion = {
  enter: 'cubic-bezier(.22,.31,0,1)',
  exit: 'cubic-bezier(.69,0,0,1)',
  quiet: '150ms',
  feedback: '300ms',
  structural: '550ms',
  pressScale: 0.97,
} as const;

const web = Platform.OS === 'web';

/** Web-only style properties; an empty object on native. */
function webOnly(style: Record<string, unknown>): object {
  return web ? style : {};
}

const FILL_PROPS = 'background-color, border-color, color';

const fx = StyleSheet.create({
  scaleRest: {
    ...webOnly({
      transitionProperty: 'transform',
      transitionDuration: motion.quiet,
      transitionTimingFunction: motion.enter,
    }),
  },
  scalePressed: {
    transform: [{ scale: motion.pressScale }],
    ...webOnly({
      transitionProperty: 'transform',
      transitionDuration: '0ms',
    }),
  },
  slide: {
    ...webOnly({
      transitionProperty: 'transform',
      transitionDuration: motion.feedback,
      transitionTimingFunction: motion.enter,
    }),
  },
  fillRest: {
    ...webOnly({
      transitionProperty: FILL_PROPS,
      transitionDuration: motion.quiet,
      transitionTimingFunction: motion.exit,
    }),
  },
  fillPressed: {
    ...webOnly({
      transitionProperty: FILL_PROPS,
      transitionDuration: motion.feedback,
      transitionTimingFunction: motion.enter,
    }),
  },
  fillInstant: {
    ...webOnly({
      transitionProperty: FILL_PROPS,
      transitionDuration: '0ms',
    }),
  },
  // The spinner under Reduce Motion (`components/Spinner.tsx`). The keyframes must be declared
  // inside `StyleSheet.create` for react-native-web to compile them.
  stillPulse: {
    ...webOnly({
      animationKeyframes: [{ '0%': { opacity: 1 }, '100%': { opacity: 0.35 } }],
      animationDuration: '1200ms',
      animationTimingFunction: 'ease-in-out',
      animationDirection: 'alternate',
      animationIterationCount: 'infinite',
    }),
  },
  // Scale and fill on one element share a single `transition-*` list: two separate
  // declarations would overwrite each other. Order: transform, then the three fill props.
  bothRest: {
    ...webOnly({
      transitionProperty: `transform, ${FILL_PROPS}`,
      transitionDuration: `${motion.quiet}, ${motion.quiet}, ${motion.quiet}, ${motion.quiet}`,
      transitionTimingFunction: `${motion.enter}, ${motion.exit}, ${motion.exit}, ${motion.exit}`,
    }),
  },
  bothPressed: {
    transform: [{ scale: motion.pressScale }],
    ...webOnly({
      transitionProperty: `transform, ${FILL_PROPS}`,
      transitionDuration: `0ms, ${motion.feedback}, ${motion.feedback}, ${motion.feedback}`,
      transitionTimingFunction: `${motion.enter}, ${motion.enter}, ${motion.enter}, ${motion.enter}`,
    }),
  },
});

/** Scale down to 0.97 on press. Nothing under Reduce Motion. */
export function pressScale(pressed: boolean, reduceMotion: boolean): StyleProp<ViewStyle> {
  if (reduceMotion) {
    return null;
  }
  return pressed ? fx.scalePressed : fx.scaleRest;
}

/** Fade colours in on press. Instant (but still changing) under Reduce Motion. */
export function pressFill(pressed: boolean, reduceMotion: boolean): StyleProp<ViewStyle> {
  if (reduceMotion) {
    return fx.fillInstant;
  }
  return pressed ? fx.fillPressed : fx.fillRest;
}

/** Both on one element (the scale and the fill need one shared transition list). */
export function pressScaleFill(pressed: boolean, reduceMotion: boolean): StyleProp<ViewStyle> {
  if (reduceMotion) {
    return fx.fillInstant;
  }
  return pressed ? fx.bothPressed : fx.bothRest;
}

/** The bottom nav ring's slide to the new link (feedback duration, enter curve); nothing under Reduce Motion. */
export function slideTransform(reduceMotion: boolean): StyleProp<ViewStyle> {
  return reduceMotion ? null : fx.slide;
}

/** A gentle fade in and out, for a spinner held still under Reduce Motion; nothing otherwise. Web only. */
export function reducedPulse(reduceMotion: boolean): StyleProp<ViewStyle> {
  return reduceMotion ? fx.stillPulse : null;
}

// One module-level subscription to the OS Reduce Motion setting, shared by every control
// (a long list mounts ~150 icon buttons; one listener each would be wasteful).
// On web the browser answers synchronously, so seed from it: a chart then mounts at its final
// values on the first frame under Reduce Motion instead of flashing through an animation.
// Native has no synchronous read and snaps to the end once the async answer arrives.
let reduceMotionEnabled =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
let started = false;
const listeners = new Set<() => void>();

function setReduceMotion(value: boolean) {
  if (value !== reduceMotionEnabled) {
    reduceMotionEnabled = value;
    listeners.forEach((listener) => listener());
  }
}

function start() {
  if (started) {
    return;
  }
  started = true;
  AccessibilityInfo.isReduceMotionEnabled()
    .then(setReduceMotion)
    .catch(() => undefined);
  AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReduceMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => reduceMotionEnabled,
    () => false,
  );
}

/**
 * Web: gives react-native-web's Modal fade our duration and curves. Put the ref on the Modal's
 * root child. Needed because react-native-web 0.21.2 `ModalAnimation.js` hard-codes 250ms and
 * its own curves with no prop. If its DOM changes, the fade falls back to those defaults.
 */
export function usePopupFade(visible: boolean): RefObject<View | null> {
  const ref = useRef<View>(null);
  const reduceMotion = useReduceMotion();
  useLayoutEffect(() => {
    if (!web || reduceMotion) return;
    let el = ref.current as unknown as HTMLElement | null;
    // Climb to the animated element: the only child of the Modal's portal, which sits in <body>.
    while (el?.parentElement && el.parentElement.parentElement !== document.body) {
      el = el.parentElement;
    }
    if (!el || el.parentElement?.parentElement !== document.body) return;
    el.style.animationDuration = motion.feedback;
    el.style.animationTimingFunction = visible ? motion.enter : motion.exit;
  }, [visible, reduceMotion]);
  return ref;
}

/** Length of on-mount motion (#110, #145): within the decided 200-300ms. */
export const MOUNT_MOTION_MS = 250;

// cubic-bezier(.22,.31,0,1), the same curve as `motion.enter`, evaluated in JS because
// charts animate numbers, not CSS properties.
const EASE_X1 = 0.22;
const EASE_Y1 = 0.31;
const EASE_X2 = 0;
const EASE_Y2 = 1;

function bezier(s: number, a: number, b: number): number {
  const u = 1 - s;
  return 3 * u * u * s * a + 3 * u * s * s * b + s * s * s;
}

/** Ease-out matching `motion.enter`; `t` is clamped to 0..1. */
export function easeEnter(t: number): number {
  if (t <= 0) {
    return 0;
  }
  if (t >= 1) {
    return 1;
  }
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) / 2;
    if (bezier(mid, EASE_X1, EASE_X2) < t) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return bezier((lo + hi) / 2, EASE_Y1, EASE_Y2);
}

/**
 * 0..1 progress of the on-mount motion, eased. Plays once per mount: it never restarts on a
 * re-render or a refetch. With Reduce Motion on it is 1 from the first frame (web) or snaps
 * to 1 as soon as the OS setting resolves (native). Call it in leaf components only, so only
 * the leaf re-renders per frame.
 */
export function useMountProgress(): number {
  const reduceMotion = useReduceMotion();
  const [progress, setProgress] = useState(reduceMotion ? 1 : 0);
  const done = useRef(reduceMotion);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (done.current) {
      return undefined;
    }
    const startedAt = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - startedAt) / MOUNT_MOTION_MS);
      setProgress(easeEnter(t));
      if (t < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        done.current = true;
        frame.current = null;
      }
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (reduceMotion && !done.current) {
      done.current = true;
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
      setProgress(1);
    }
  }, [reduceMotion]);

  return progress;
}
