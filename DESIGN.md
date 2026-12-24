# How quranpages.org looks

The site is the app's own garden (its look from version 5.1). Coloured ground runs down
the whole site from one colour to the next, one woven vine goes all the way round it, and pages of paper
with round corners and a gold edge lie in it. Flowers stand behind the pages. The app's real
screens are the pictures. One light wanders over everything, and gold shines where it falls.

`/try/` follows this file too.

## Colour

A **leaf** is a stretch of ground in one colour, with the grain of dyed cloth in it
(`assets/art/ground.webp`, soft light). The first three are the app's gardens; the rest are
its surah colours, deepened to stand beside them.

| Name | Day | Night | Words on it |
|---|---|---|---|
| blue, the Madina garden | `#1F3479` | `#172858` | cream |
| marble, the Classic garden | `#0E3B43` | `#0A2C33` | cream |
| green, the Indopak garden | `#1F5140` | `#163D30` | cream |
| plum | `#5B3568` | `#42274C` | cream |
| teal | `#0E4A50` | `#0A383D` | cream |
| ruby | `#75302F` | `#552424` | cream |
| saffron | `#C98A1B` | `#C08316` | ink |
| sky | goes with the hour, `site.js` | a quarter darker | cream |
| deep | `#161D3A` | `#161D3A` | cream |
| paper | `#FFFAEE` | `#161D3A` | ink by day, cream by night |

Cream `#FBF5E6`, ink `#22271F`, soft ink `#5A5B4E`. Gold for words on paper: `#86621F` by
day, `#E9C979` by night. Painted gold is always a leaf with grain in it
(`assets/art/leaf.webp`), never a smooth gradient.

No hard line parts two colours. Behind a page (`.bed`) the ground runs from the colour above it (`--a`)
to the colour below it (`--b`); where two leaves meet, the second one starts in the
colour of the first (`.melt`). Two leaves of the same colour never follow each other.

## Type

One face, one weight, upright: **Alice** (`assets/fonts/Alice.woff`, OFL). No italics, no
bold, no capitals spaced out, no small label over a heading. Six sizes:

| Use | Size |
|---|---|
| The one big line on a page | `clamp(3rem, 7.4vw, 6.5rem)`, line 1.0, spacing -.02em |
| Heading of a leaf | `clamp(2.25rem, 4.6vw, 4rem)`, line 1.06, spacing -.015em |
| Small heading | `1.625rem`, line 1.2 |
| First words under a heading | `clamp(1.25rem, 1.7vw, 1.5rem)`, line 1.45 |
| Reading text | `1.1875rem`, line 1.6 (`1.0625rem` on a phone) |
| Notes | `1rem`, line 1.5 |

Lines are at most 34em long. Headings are balanced (`text-wrap: balance`).

Quran words are the app's own picture of the page, whole, with nothing over them. The two
exceptions are typed: the footer's ayah and the card of Al-Qadr under "One ayah at a time".
`tools/check_site.py` checks both letter by letter.

## Space

The base is 8px. Side margin 34 / 68 / 96px (phone / tablet / desktop), of which 14 / 32 / 44px
is the strip of garden beside a page, where the vine grows (`--gut`). Content is at most
1200px wide. A leaf has `clamp(80px, 10vw, 144px)` above and below. 24px from heading to
first words, 56 to 80px from words to picture.

## Shapes

- **A page** of paper has round corners (40 / 56 / 68px), like the app's page in its garden, and
  a gold edge of 4 or 5px. Garden shows on both sides of it, never a second border.
- **A phone** is the real screen with the phone's own round corners and a thin dark rim. No glow.
- **A button** is the app's cartouche: a gold line that comes to a point at each end (`.cartouche`).
  Never a pill, never a rounded box. The two store buttons are the exception: Apple's badge is Apple's
  drawing, and Google Play's beside it has the same shape.
- **Lists** are ruled lines, like the contents page of a book. No cards, no boxes, no tick
  marks, no numbered steps.

## Flowers

- **The vine** is the app's: two gold stems woven over and under, with the app's own tiny flowers
  and leaves. It is one plant. It starts in the middle of the top of the site, goes down both sides, and closes in
  the middle of the foot. Small ones go round the ayah card and over the day (`data-vine`).
- **Tall flowers** stand at the left and right foot of a leaf (`.garden`), behind the page that
  follows. The two sides are in balance and each is painted by itself, so none is a copy.
- **The scrolling stems** in the ground (`assets/art/scroll.webp`) can hardly be seen until the light
  falls on them. They keep clear of words.

## Movement

The owner asked for a site where nothing stands still (23 December 2026). It is a garden and a
book, so it moves as they do: air, light, a page that turns. `garden.js` paints it and `site.js` moves it.

1. **Words never move**, and Quran words are never covered. Only the pictures around them do.
2. **Nothing enters.** No fading in, sliding up or appearing on scroll. What is on the page
   is there when you get to it.
3. **One light.** It is the mouse. On a phone, or when the mouse rests, it wanders by itself, and it follows the
   tilt where the browser gives that without asking. Gold leaf, the vine, the gold edges, the gold in the
   pictures (`assets/mat/`, which knows where the gold is) and the big headings all catch the same light.
4. **One wind.** Flowers sway always, and part where the mouse goes. The vine shivers when the mouse crosses it.
5. **Each leaf has one movement of its own**, and it is something the app does: the book turns from print to print and
   the garden takes that print's colour; the marbling is poured; the ayah that plays is marked, one by
   one, then together; the vine grows as you go down; the sun crosses its arch and the sky changes with the hour; the thirty pieces
   are painted; the folding phone opens; night comes down over the page.
6. **Scroll** moves pictures by a few pixels more or less than the page, so the garden has depth. It is never taken over.
7. **Rest.** With Reduce Motion, or after "Keep still" at the foot, everything is there, whole and
   lit, and stands still. Without JavaScript or WebGL the still paintings are there instead.
8. It must be smooth: about 1ms of script a picture. A slow machine gets fewer points in the canvas, never fewer flowers.

In `/try/` only the app's own movements belong.

## Words

Short, plain, warm. Say what is there. No em dashes, no "illuminated", no ranking ourselves
above others, nobody told to pray. "Free forever, no ads, no account."
