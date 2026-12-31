/**
 * Pure rules for the shared Chip, DisclosureRow and Select parts in `components/ui.tsx` (#245
 * slice 4b). No runtime imports, so `scripts/check-control-parts.mjs` can run it directly.
 */

export type ChipColors = {
  background: 'surface' | 'accentWash' | 'accent';
  border: 'border' | 'accent';
  label: 'textPrimary' | 'accentContrast';
  /** The leading or trailing glyph: accent at rest, contrast ink on the pressed accent fill. */
  glyph: 'accent' | 'accentContrast';
};

/**
 * Which palette entries a chip draws with. Rest is surface with a border ring; selected is the
 * accent wash with an accent ring; pressed (selected or not) is the accent fill with contrast
 * ink, so a pressed chip always reads the same.
 */
export function chipTone({ selected, pressed }: { selected: boolean; pressed: boolean }): ChipColors {
  if (pressed) {
    return { background: 'accent', border: 'accent', label: 'accentContrast', glyph: 'accentContrast' };
  }
  if (selected) {
    return { background: 'accentWash', border: 'accent', label: 'textPrimary', glyph: 'accent' };
  }
  return { background: 'surface', border: 'border', label: 'textPrimary', glyph: 'accent' };
}

export type ExpandableA11y =
  | { accessibilityState: { disabled: boolean } }
  | {
      accessibilityState: { disabled: boolean; expanded: boolean };
      'aria-expanded': boolean;
    };

/**
 * The accessibility props of a control that may fold something open. `undefined` means the
 * control does not fold anything, so no `aria-expanded` key at all. react-native-web 0.21 does
 * not map `accessibilityState.expanded` to the DOM, so both are set.
 */
export function expandableA11y(expanded: boolean | undefined, disabled: boolean): ExpandableA11y {
  if (expanded === undefined) {
    return { accessibilityState: { disabled } };
  }
  return {
    accessibilityState: { disabled, expanded },
    'aria-expanded': expanded,
  };
}

/**
 * The spoken name of the `Select` button: its label, then the current choice. The button's
 * own name replaces the text drawn inside it, so the choice has to be in the name.
 */
export function selectTriggerLabel(label: string | undefined, valueLabel: string | undefined): string {
  const name = label ?? 'Choose an option';
  return valueLabel ? `${name}, ${valueLabel}` : name;
}

/** The spoken name of a `Select` option; the chosen one says so, as its tick is only drawn. */
export function selectOptionLabel(label: string, selected: boolean): string {
  return selected ? `${label}, selected` : label;
}
