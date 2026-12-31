# Typography

| Role | Typeface | Source |
| --- | --- | --- |
| Titles and the name Kardo | Newsreader (serif) | [Google Fonts](https://fonts.google.com/specimen/Newsreader) |
| Text and interface | IBM Plex Sans (sans-serif) | [Google Fonts](https://fonts.google.com/specimen/IBM+Plex+Sans) |
| Part codes | IBM Plex Mono (monospaced) | [Google Fonts](https://fonts.google.com/specimen/IBM+Plex+Mono) |

The three are free under the SIL Open Font License 1.1. On 2026-12-30 the Google Fonts API returned them with the weights
listed here, and their official repository had the license file of each one.

## Why these three

- **Newsreader** was drawn to be read on a screen. It is calm and elegant, and its shapes adapt to the size of the
  text, so large titles look fine and small ones stay readable.
- **IBM Plex Sans** is clear at small sizes, where the source of each fact appears.
- **IBM Plex Mono** draws `0` differently from `O`, and `1` differently from `I`. A misread code buys the wrong part.

A serif text is a title. Anything else is information.

## Scale

Sizes are in `rem`, so the text grows with the settings of the browser. 1 rem is normally 16 px.

| Token | Size | Line height | Typeface and weight | Use |
| --- | --- | --- | --- | --- |
| `code-display` | 3.75 rem | 1 | Plex Mono 500 | Code of the part on its result |
| `h1` | 2.5 rem | 1.1 | Newsreader 500 | Title of the page, one per page |
| `h2` | 1.375 rem | 1.25 | Newsreader 500 | Section |
| `answer` | 1.125 rem | 1.5 | Plex Sans 600 | What Kardo says about a part |
| `body` | 1 rem | 1.5 | Plex Sans 400 | Text |
| `label` | 1 rem | 1.5 | Plex Sans 500 | Fields, buttons and links |
| `code` | 1 rem | 1.5 | Plex Mono 500 | Codes in lists and messages |
| `small` | 0.875 rem | 1.5 | Plex Sans 400 | Source of a fact |

- No text is smaller than 0.875 rem, and no line is longer than about 70 characters.
- Titles use a letter spacing of -0.012 em. They are never in capitals or italics, nor with one word highlighted.

## Fallbacks

| Role | Fonts, in order |
| --- | --- |
| Titles | `Newsreader, Georgia, serif` |
| Text | `"IBM Plex Sans", "Segoe UI", Roboto, Arial, sans-serif` |
| Codes | `"IBM Plex Mono", Consolas, "Courier New", monospace` |

## Serving the fonts from our own site

Next.js downloads the fonts when it builds the site, with `next/font/google`, and serves them from our domain. The
visitor's browser asks Google for nothing.

```ts
import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from 'next/font/google';

export const titleFont = Newsreader({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--font-title',
  display: 'swap',
});

export const textFont = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-text',
  display: 'swap',
});

export const codeFont = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-code',
  display: 'swap',
});
```
