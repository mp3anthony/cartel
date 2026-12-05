import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Glyphs for the circular header controls (#157) and the bottom pill's Settings item: a back chevron, a close X and a plus, drawn at
 * the weight of the HS site's header icons. `react-native-svg` paths like `RowIcons`, so
 * nothing loads and both themes work on first paint. `color` is required: the control
 * recolours the glyph on press, so there is no sensible default. The control that holds
 * the glyph owns the accessible name, so the `Svg` is hidden from assistive tech.
 */
const SIZE = 18;

function HeaderGlyph({ color, d }: { color: string; d: string }) {
  return (
    <Svg
      width={SIZE}
      height={SIZE}
      viewBox="0 0 24 24"
      fill="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d={d}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function BackIcon({ color }: { color: string }) {
  return <HeaderGlyph color={color} d="M14.5 6l-6 6 6 6" />;
}

/** The gear (#158): a dashed outer ring for the teeth, a ring and a hub; same as the design reference. Drawn as the Settings item in the bottom pill (`BottomNav`). */
export function SettingsIcon({ color }: { color: string }) {
  return (
    <Svg
      width={SIZE}
      height={SIZE}
      viewBox="0 0 24 24"
      fill="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Circle
        cx={12}
        cy={12}
        r={6.2}
        stroke={color}
        strokeWidth={3.2}
        strokeDasharray="2.43 2.43"
        strokeLinecap="butt"
        fill="none"
      />
      <Circle cx={12} cy={12} r={4.4} stroke={color} strokeWidth={1.9} fill="none" />
      <Circle cx={12} cy={12} r={1.6} stroke={color} strokeWidth={1.9} fill="none" />
    </Svg>
  );
}

export function CloseIcon({ color }: { color: string }) {
  return <HeaderGlyph color={color} d="M7 7l10 10M17 7L7 17" />;
}

/** The tick for the save and confirm circles (#245). */
export function TickIcon({ color }: { color: string }) {
  return <HeaderGlyph color={color} d="M5 12.5l4.5 4.5L19 7.5" />;
}

/** The plus for the add circle (#245). */
export function PlusIcon({ color }: { color: string }) {
  return <HeaderGlyph color={color} d="M12 5.5v13M5.5 12h13" />;
}
