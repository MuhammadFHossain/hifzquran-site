# How quranpages.org looks

The site is an album of painted leaves, like the albums that Ottoman and Mughal
bookbinders made: one coloured sheet, then plain paper, then another sheet, each
with a gold line round its edge. The app's own pages and flowers are the
pictures. There is nothing else to look at.

`/try/` follows this file too.

## Colour

A leaf is one painted colour, edge to edge of the window, with the grain of dyed paper in it
(`assets/art/ground.webp`, soft light). The colours are the surah
colours from the app and from the App Store pictures.

| Name | Day | Night | Words on it |
|---|---|---|---|
| blue | `#2A5181` | `#1F3D66` | cream |
| plum | `#633E6F` | `#4A2D55` | cream |
| green | `#145E3B` | `#0F4A2E` | cream |
| teal | `#005E5A` | `#004845` | cream |
| violet | `#47477F` | `#363663` | cream |
| ruby | `#793837` | `#5E2A2A` | cream |
| saffron | `#C38614` | `#C38614` | ink |
| deep | `#161D3A` | `#161D3A` | cream |
| paper | `#FFFAEE` | `#161D3A` | ink by day, cream by night |

Cream `#FBF5E6`, ink `#22271F`, soft ink `#5A5B4E`. Gold for words on paper: `#86621F` by
day, `#E9C979` by night. Gold that is painted is always a picture with grain in it
(`assets/art/gold.webp`), never a smooth CSS gradient.

Two leaves of the same colour never follow each other. Two coloured leaves may touch: the
gold line parts them.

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

Quran words are only ever the app's own picture of the page, whole, with nothing over them.
The footer ayah is the one exception, and `tools/check_site.py` checks it letter by letter.

## Space

The base is 8px. Side margin 24 / 40 / 64px (phone / tablet / desktop). Content is at most
1200px wide. A leaf has `clamp(80px, 10vw, 144px)` above and below. 24px from heading to
first words, 56 to 80px from words to picture.

## Shapes

- **A leaf** has square corners and a 3px gold line along its top.
- **A phone** is the real screen with the phone's own round corners and
  a thin dark rim. No glow, no tilt.
- **A button** is the app's cartouche: flat top and foot, a point at each end (`.cartouche`).
  Never a pill, never a rounded box. The two store buttons are the exception: Apple's badge is Apple's
  drawing, and Google Play's beside it has the same shape.
- **Lists** are ruled lines, like the contents page of a book. No cards, no boxes, no tick
  marks, no numbered steps.

## Flowers

Flowers stand at the left and the right foot of a leaf and grow up from it. The two sides are in
balance, and each side is painted by itself, so no flower is a copy. They stand behind
phones and never touch words. A paper leaf has none. A leaf with a lot to read (reviews, prayer
times) has gold scrolls in its two top corners instead.

## Movement

One thing moves: the flowers at the very top of the front page grow once, as one plant,
when the page opens, and their gold catches the light. On a phone they stand below the first screen, so
they are there already, finished. Nothing else enters, slides, fades,
lifts or follows the scroll. With Reduce Motion or without JavaScript the finished painting is
there from the start. In `/try/` only the app's own movements belong.

## Words

Short, plain, warm. Say what is there. No em dashes, no "illuminated", no ranking ourselves
above others, nobody told to pray. "Free forever, no ads, no account."
