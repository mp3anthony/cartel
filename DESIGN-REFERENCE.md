# DESIGN-REFERENCE: Cartel

Cartel is a shared shopping-list app for households, built for a phone and tested on iPhone, often used one-handed in a supermarket. Check screens at 375px wide.

Follows the shared design rules (`conventions/design.md` in the `core` plugin). Check the shared component library first and use its piece if it has one.

Where this doc and the live app disagree, the live app wins: fix this doc. The exception is a gap already on the fix list.

## Brand and tone
- **Feels:** warm, friendly, rounded, soft. Soft shadows over hard borders.
- **Voice:** approachable. Human, not clinical; friendly, not childish. See Voice in `docs/context/brand.md`.
- **Ties go to** the light task-manager look: rounded cards on off-white, one accent, everything else near neutral.
- **Home** may feel more premium and modern, with motion and charts. The rest of Home stays quiet.
- **Never:** textures, or anything under "Rejected" below.

## Colour
Source file: `mobile/src/theme/tokens.ts`. Default theme: follows the device (System). Light is the design baseline; dark is never the starting point. The palette is locked.

<!-- Scripts may read this table. Keep the heading, the column names and their order. One row per token. Token = exact name in the source file. Token and values in backticks, values exactly as in the source file. One theme only: write "none" in the other column. -->
| Role | Token | Light | Dark |
|---|---|---|---|
| Page background | `ground` | `#FAF6F1` | `#15110D` |
| Cards and rows | `surface` | `#FFFFFF` | `#221B15` |
| Inset areas, pressed rows | `surfaceSunken` | `#F2EBE3` | `#0F0C09` |
| Hairlines, pressed folding headers | `border` | `#E7DCD0` | `#3D3226` |
| The one accent | `accent` | `#C2410C` | `#C9A227` |
| Pressed accent | `accentPressed` | `#9A340A` | `#E6BC3A` |
| Selected items, quiet emphasis | `accentWash` | `#FCEDE6` | `#2E2612` |
| Text and icons on the accent | `accentContrast` | `#FFFFFF` | `#15110D` |
| Main text | `textPrimary` | `#2B2320` | `#F2E9DC` |
| Quieter text | `textSecondary` | `#6B5D54` | `#B7A996` |
| Success | `positive` | `#2F6F4E` | `#6FBE8B` |
| Errors, permanent actions | `negative` | `#A32E24` | `#E28577` |

- One accent only: burnt orange in light, gold in dark. Neutrals stay warm, never cool.
- In dark, text on the accent is dark ink (white on the gold is only 2.42:1) and the pressed accent gets brighter, not darker.
- `accentWash` may carry `textPrimary` or `accent` text; both pass 4.5:1. It is too pale to show a state alone, so add text, a ring or an icon.
- Avoid light `accent` text on `surfaceSunken`: it is only 4.38:1.
- Store chain colours live in `mobile/src/theme/chainColors.ts`. Use them only to identify stores. They are the same in both themes.

## Type
| Use | Font | Size | Weight |
|---|---|---|---|
| Large headings, empty screens | System | 30 | 700 |
| List name headings, chart figures | System | 22 | 700 |
| Pop-up and section titles | System | 16 | 700 |
| Body, rows, typing boxes | System | 16 | 400, or 600 for emphasis |
| Pill and chip labels | System | 15 | 600 |
| Captions, field labels | System | 13 | 400 or 600 |

- The system font is used because Cartel has no brand font. The wordmark is an image. The Settings version footer is monospace.
- Weights are 400, 600 and 700 only.
- Never switch off the phone's own text size setting.

## Shape, spacing and layout
- **Corner sizes:** 8 for small marks, 14 for rows and typing boxes, 20 for cards and pop-ups, 999 for pills. Cards and pop-ups take their corners from `cardCorners` (`mobile/src/theme/corners.ts`); rows inside the `Select` pop-up use `cardCorners` with 12.
- **Depth:** one card shadow: 4 down, 16 blur, 0.08 strength in both themes. Its colour is `#2B2320` in light and black in dark, because a cream shadow would glow. No glass.
- **Page:** one column, widest 480, side margins 24.
- **Breakpoints:** none.
- **Focus ring:** keyboard focus is a 2px accent ring with a 2px gap, round the drawn shape; chart columns and the drag handle have no added gap. A focused current section in the bottom nav shows two rings, its own and the focus ring outside it.
- **Fixed bars:** the bottom pill nav takes up its own space under the page, so nothing scrolls beneath it. It hides while the keyboard is up.
- **Shopping Mode:** back circle only, no bottom nav, as little decoration as possible. It is used one-handed, mid-aisle and in a hurry, so it must read at arm's length. It uses the same text and touch sizes as other screens. Other screens can be more considered.

## Brand-only motion
| What moves | Speed and curve | Reason | With reduced motion |
|---|---|---|---|
| Progress ring fills, donut sweeps, bars grow, numbers count up | 250ms, enter curve, once when first shown; never on a refresh. Pop-up charts play each time the pop-up opens | Makes Home feel polished, and is short enough that you never wait to read the numbers | Final state at once |
| Loading ring (`Spinner.tsx`) turns while something loads | 750ms a turn, linear, repeating | Shows the app is still working | The ring stays still and fades gently between full and 35% strength, 1200ms each way, ease-in-out (web only) |

## Brand-only components
- **Bottom pill nav** (`mobile/src/components/BottomNav.tsx`): Home, Lists, Stores, History and the Settings gear, within thumb reach. The gear has no word because five labels do not fit at 375px. A ring marks the current section.
- **Back circle** (`mobile/src/components/BackCircle.tsx`): left of the header, on drill-down screens only.
- **X and tick pair** (`ConfirmActions` in `mobile/src/components/ui.tsx`): X cancels, on the left; tick confirms, on the right. For confirms that are not permanent. Permanent actions follow the shared rule.
- **Icon circles** (`HeaderCircleButton` and `IconButton` in `mobile/src/components/ui.tsx`): a ring at rest only on header and close circles, the add circle, X and tick circles (paired or alone), and Duplicate and Remove on Lists rows. Other icon buttons have no ring until pressed.
- **Secondary pill, disabled** (`SecondaryButton` in `mobile/src/components/ui.tsx`): faded and dashed, so it reads as unavailable by shape too.
- **Store pieces** (`StoreBadge.tsx`, `StoresRow.tsx`, `StorePickerRow.tsx` in `mobile/src/components/`): a store's colour always sits beside its name. A colour too pale for the theme gets a thin `textPrimary` outline.
- **Locked field** (`mobile/src/theme/lockedField.ts`): a text box that cannot be typed in while saving has the sunken background, quieter text and a dashed `textSecondary` outline.
- **Shopping pieces** (`CompactItemRow` in `ui.tsx`, `ItemLocationPicker.tsx`, `ScopeToggle.tsx`): an item's location shows as a neutral pill, because the accent is kept for actions.
- **Home pieces** (`HomeHero.tsx`, `HomeGraphs.tsx`, `ProgressRing.tsx`, `DonutChart.tsx`, `ShopFrequencyBars.tsx`): shop in progress and shop history.

## Overrides
| Shared rule | What we do | Reason | Date agreed |
|---|---|---|---|
| Touch area at least 44 by 44px | Bar columns in the "How often you shop" pop-up are about 37px wide for 8 weeks. Store slices inside a column, and on the "Where you shop" ring, can be only a few points across. This is the only allowed exception | Eight 44px columns need 352px and the pop-up has about 295px at 375px wide. Columns touch, so no tap falls between them. A slice tap only highlights, and the 44px store rows below do the same (#216, #287) | 2026-12-31 |
| Never use colour alone | Stores in the ring and bars are told apart by colour, with gaps between parts and the word "Selected" only once one is tapped. No patterns or numbers | Gaps and tap to highlight was chosen over patterns and numbers, and the limit accepted (#287) | 2026-12-31 |
| Full width only for the one main action | "Finish shopping" is full width, though it only opens a confirm card | A large target while walking round a shop with the phone in one hand (#245) | 2026-12-24 |
| Buttons fit their content | Equal-width pairs: New list and Nearby stores (#213), Start shopping and Store options (#245), Reuse list and Delete (#229) | Two side-by-side choices match in size and line up | 2026-12-24 |
| One colour file per app | Store chain colours sit in `mobile/src/theme/chainColors.ts` | They belong to the stores, not to Cartel, make charts and badges recognisable, and do not count as accents | 2026-12-24 |

## Rejected, don't bring back
- Neon or glow accents: not the warm, soft direction.
- Dark-first design: Cartel is light and warm first.
- Illustration-led onboarding: the app should be usable before it is explained.
- Gradients on list or shopping screens: they cost legibility. If ever used, a soft gradient belongs only on empty states, onboarding or the household invite.
- Dense dashboards: Cartel is a list, not an analytics tool. Home's two graph tiles are fine because each opens a pop-up and the rest of Home stays quiet.
- Glass: it would not read well, because it is not used across the app.
- Another brand's grounds or accent: Cartel keeps its own palette.
- Olive accent: its neutrals drift cool.
- Terracotta accent: the light task-manager look settled the tie for burnt orange.
- A coloured location chip on item rows: the accent is kept for actions.
- A circle-plus row for "New list": tried, then reverted to a labelled pill (2026-12-16).
- Duplicate, Share and Remove circles beside the list name: rejected after an iPhone check (#245).
- Hamburger menu: hard to reach.
- Adding or merging stores by hand: stores come only from the seeded catalog (`docs/adr/0007-seeded-store-catalog.md`).

Rejected confirm layouts and wording are in Confirm actions in `docs/context/brand.md`.

## Checks and related docs
- **Checks:** `node scripts/check-design-reference.mjs`, after any change to `tokens.ts` or the colour table.
- **Related:** `docs/context/brand.md` (vocabulary and voice), `docs/conventions.md` (build rules), `docs/adr/`.
- **Fix list:** the "Design clean-up" issue, #287.
