# Interface

People think that finding a car part is complicated. Kardo has to look easy from the first screen. The interface is
minimal: it shows the precise fact and nothing else.

## Principles

1. **One page, one task.** Each page has one title, one main action and enough white space to find both at a glance.
2. **The fact first.** The code of the part is the largest thing on a result. The answer comes next, and then the source.
3. **Few words.** No introductions, no text that repeats a title, no instructions for something already clear. If a
   sentence can be removed and the page still works, remove it.
4. **Details on request.** Dimensions, all the sources and technical data open when the person asks for them.
5. **Type tells what a thing is.** Titles are serif. Information is sans-serif. Codes are monospaced.
6. **Color tells who acts.** Red is the person, teal is Kardo. See `colors.md`.

## Layout

- Text and fields align to the left. One column on a phone, with the main action within reach of the thumb.
- Space and size separate things before lines do. Lines separate the rows of a list.
- No cards inside cards, shadows, gradients, or decorative icons and pictures.
- Buttons have a radius of 6 px. Fields have only a bottom line and always a visible label.
- Movement only answers an action of the person, and it respects the reduced motion setting.

## Every page has

- A visible keyboard focus and controls of at least 44 px of height on touch screens.
- A state while it loads, a state with no results and a state with an error. Each one says what to do next.
- Text that can grow to 200 % without being cut.
