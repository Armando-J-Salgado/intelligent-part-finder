# Colors

White, graphite and gray do almost all the work. Only two colors have a meaning, and each has one meaning only:

- **Racing red** is what a person can do: buttons, links and the selected option.
- **Telemetry teal** is what Kardo says or found: its name, the answer about a part and the key fact of the page.

Both come from the race track: the red of the cars and the calm teal of the screens that read their data.

`preview.html` shows this palette on three screens.

## Palette

| Name | Value | Use |
| --- | --- | --- |
| White | `#FFFFFF` | Main background, text on buttons |
| Mist | `#F3F5F6` | Background around a sheet, the user's messages |
| Graphite | `#1F2427` | Text, icons, focus indicator |
| Steel | `#56616A` | Secondary text, such as the source of a fact |
| Outline | `#7A858D` | Border of fields |
| Racing red | `#C8102E` | Human actions |
| Telemetry teal | `#0B6478` | Kardo and the key fact |

Light lines that only separate rows use `#DDE2E5`. They carry no information.

## Rules

- One page has at most these two colors. If something has color, it can be used or it is worth reading.
- One filled red button per page. Any other action is a red underlined link.
- Teal is never clickable, and red is never information.
- The answer about a part is always teal, also when the part does not fit. An icon and its text tell the four answers apart, never the color.
- Errors use graphite text with an icon. Red never means error here, because it is the color of the actions.
- An action that cannot be undone says so in its text and asks for confirmation. Its color does not change.
- A new color needs a decision record in `ADR.md` and a new measurement here.

## Contrast

Measured with the WCAG 2.1 formula. WCAG is the international accessibility standard. Level AA asks for 4.5:1 in text and
3:1 in borders and focus indicators.

| Color | On white | On mist | Result |
| --- | --- | --- | --- |
| Graphite | 15.67:1 | 14.33:1 | Text |
| Racing red | 5.88:1 | 5.38:1 | Text, and white text on it |
| Telemetry teal | 6.76:1 | 6.18:1 | Text, and white text on it |
| Steel | 6.34:1 | 5.79:1 | Text |
| Outline | 3.77:1 | 3.45:1 | Borders only, never text |

The focus indicator is a graphite outline of 2 px with an offset of 2 px. Red and teal are not used on graphite.

## CSS variables

Components use the names of the second group, so a change of palette touches one file.

```css
:root {
  --color-white: #ffffff;
  --color-mist: #f3f5f6;
  --color-graphite: #1f2427;
  --color-steel: #56616a;
  --color-outline: #7a858d;
  --color-racing-red: #c8102e;
  --color-telemetry-teal: #0b6478;

  --color-background: var(--color-white);
  --color-background-quiet: var(--color-mist);
  --color-text: var(--color-graphite);
  --color-text-muted: var(--color-steel);
  --color-field-border: var(--color-outline);
  --color-focus: var(--color-graphite);
  --color-action: var(--color-racing-red);
  --color-action-text: var(--color-white);
  --color-kardo: var(--color-telemetry-teal);
}
```
