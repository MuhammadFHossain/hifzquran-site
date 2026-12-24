# How quranpages.org looks

The site is the app's own garden (its look from version 5.1). Coloured ground runs down
the whole site from one colour to the next, one woven vine goes all the way round it, and pages of paper
with round corners lie in it. Flowers stand behind the pages. The app's real
screens are the pictures. Gold shines a little near the mouse.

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
1200px wide. A leaf has `clamp(72px, 8.4vw, 120px)` above and below. 24px from heading to
first words, 56 to 80px from words to picture.

## Shapes

- **A page** of paper has round corners (40 / 56 / 68px), like the app's page in its garden,
  and no border. Garden shows on both sides of it.
- **A phone** is the real screen with the phone's own round corners and a thin dark rim. No glow.
- **A button** is the app's cartouche: a gold line that comes to a point at each end (`.cartouche`).
  Never a pill, never a rounded box. The two store badges are the
  exception: they are Apple's and Google's own drawings (`app-store-black.svg`, `google-play.png`), never redrawn or recoloured.
- **Lists** are ruled lines, like the contents page of a book. No cards, no boxes, no tick
  marks, no numbered steps.

## Flowers

- **The vine** is the app's: two gold stems woven over and under, with the app's own tiny flowers
  and leaves. It is one plant. It starts in the middle of the top of the site, goes down both sides, and closes in
  the middle of the foot. Small ones go round the ayah card and over the day (`data-vine`).
- **Tall flowers** stand at the left and right foot of a leaf (`.garden`), behind the page that
  follows. The two sides are in balance and each is painted by itself, so none is a copy.
- **The scrolling stems** in the ground (`assets/art/scroll.webp`) can hardly be seen. None are behind words.

## Movement

The owner asked for a living site (23 December 2026), then for less of it (24 December): movement has to make
sense, hover has to be subtle, and every opening page has to paint itself in the same way.
`garden.js` paints and `site.js` moves.

1. **Words never move**, and Quran words are never covered. Only the pictures around them do.
2. **Nothing enters on scroll.** No fading in, no sliding up. What is on the page is there when you get to it.
3. **The gold shines near the mouse**, a little, in the vine and in the pictures (`assets/mat/` says where the gold
   is). On a phone the shine goes slowly over the screen, and changes with the tilt where the browser gives
   that without asking. Headings and page edges do not shine.
4. **Hover** does one small thing. A picture under the mouse leans by about one degree. A button or a badge gets a
   little lighter, and a link gets its line. Nothing grows, lifts, glows or opens on hover.
5. **Flowers** sway by a few pixels. They do not move away from the mouse.
6. **Each section has at most one movement of its own**, and it shows what the app does: the chosen print is painted
   (Madina and Indopak stroke by stroke, Classic as marbling); the ayah that plays is marked; the thirty
   pieces are painted one after another; the sun crosses its arch as you scroll; the folding phone opens;
   the pages change from day to night. Nothing changes by itself every few seconds.
7. **Scroll** moves a picture by at most 20 pixels more or less than the page. It is never taken over.
8. With Reduce Motion, or after "Stop animations" at the foot, everything is there, whole, and nothing moves. Without
   JavaScript or WebGL the finished paintings are there instead.
9. It must be smooth: about 1ms of script a picture. A slow machine gets fewer points in the canvas, never fewer flowers.

In `/try/` only the app's own movements belong.

## Words

Write for a grandmother who reads English as her second language. Say what the app does, in everyday words, and stop.

- Things do not act like people or weather. Paper does not turn dark, gold does not catch the light, a phone does not
  go quiet, the app does not ask, know, wait or remember. Say what you see or what you can do: "Dark pages for
  reading at night".
- If the picture shows it, do not write it. One heading, and at most two short sentences.
- No clever lines, no slogans beyond "Read, repeat, remember.", no "not this but that", no reassurance, and no "simply",
  "gently" or "quietly".
- No em dashes, no "illuminated", no ranking ourselves above others, nobody told to pray.
- "Free forever, no ads, no account."

`tools/check_site.py` stops the commonest of these.
