# How quranpages.org looks

The site is the app's own garden (its look from version 5.1). One ground runs under the whole site, one woven vine goes
all the way round it, and pages of paper with round corners lie on it. The app's real screens are the pictures.

The owner went through the site fault by fault on 24 December 2026. The rules below come from that day. The shortest
form of them: fewer colours, fewer words, the same gaps everywhere, and nothing that moves without a reason.

`/try/` follows this file too.

## Colour

**One ground.** It is the body's colour, with the grain of dyed cloth in it (`assets/art/ground.webp`, soft light): the
garden of the print that lies open at the top. Another print changes the ground of the whole site
(`body[data-print]`). No second ground colour further down, and no fade from one colour into another.

| Name | Day | Night | Its page by night |
|---|---|---|---|
| blue, the Madina garden | `#1F3479` | `#172858` | `#0F1530` |
| marble, the Classic garden | `#0E3B43` | `#0A2C33` | `#061D22` |
| green, the Indopak garden | `#1F5140` | `#163D30` | `#0C241B` |

**Pages** are paper, `#FFFAEE`, by day. Every second section is a page, so words are on the ground and on paper by turns.
One page is saffron (`#C98A1B`, `#C08316` by night): Ramadan. No other coloured page.

Cream `#FBF5E6`, ink `#22271F`, soft ink `#5A5B4E`. Gold for words on paper: `#86621F` by day, `#E9C979` by night. Painted
gold is always a leaf with grain in it (`assets/art/leaf.webp`), never a smooth gradient.

`html` has the ground's colour as well. Safari does not mix the grain with the colour on the root, and shows grey without it.

## Type

One face, one weight, upright: **Alice** (`assets/fonts/Alice.woff`, OFL). No italics, no bold, no capitals spaced out, no
small label over a heading. The sizes are in `styles.css`: the line at the top, a heading, a small heading, the first
words, reading text, notes. Lines are at most 34em long, and headings and short lines are balanced.

Quran words are the app's own picture of the page, whole, with nothing over them. The two exceptions are typed: the
footer's ayah and the card of Al-Qadr under "One ayah at a time". `tools/check_site.py` checks both letter by letter.

## Space

Three gaps, and no others between things on the front page:

| | |
|---|---|
| `--s1` | a heading to its first words |
| `--s2` | words to their picture, and one thing to the next |
| `--s3` | the edge of a section to what is in it |

They are measured from the letters, not from the line box (`text-box: trim-both cap alphabetic`), so they look as they are
written. A gap that needs a number of its own means the layout is wrong. Everything is centred. Two columns start at 561px.
Look at 590px first: the owner reads the site in a window that wide, in the dark.

## Shapes

- **Corners are continuous**, like the corners of an iPhone and its widgets: no jump from straight to round. Set `--r` (across)
  and `--v` (down) on the thing and add it to the list in `styles.css`. Chrome draws a superellipse
  (`corner-shape: superellipse(1.38)` at 1.24 times the radius, within 0.2% of Apple's curve), Safari cuts Apple's own path
  (`clip-path: shape()`), and an old browser gets the plain round corner. The vine turns on the same curve.
- **A page** has no border. Garden shows on both sides of it.
- **A phone** is the real screen in a thin dark rim. No glow, no shadow under it that has a colour.
- **A button** is the app's cartouche: a gold line that comes to a point at each end (`.cartouche`). Never a pill, never a
  rounded box. The two store badges are Apple's and Google's own drawings, never redrawn or recoloured.
- **Lists** are ruled lines, and the whole row can be clicked. No cards, no boxes, no tick marks, no numbers.

## Flowers

- **The vine** is the app's: two gold stems woven over and under, with the app's own tiny flowers and leaves. It is one
  plant: it starts in the middle of the top, goes down both sides, and closes in the middle of the foot.
- **Tall flowers** stand in two places, at the first screen and at the foot. The two sides are in balance and each is painted
  by itself, so none is a copy.
- **The scrolling stems** in the ground (`assets/art/scroll.webp`) can hardly be seen. None are behind words.

## Movement

`garden.js` paints and `site.js` moves.

1. **Words never move**, and Quran words are never covered.
2. **Nothing enters on scroll.** No fading in, no sliding up. What is on the page is there when you get to it.
3. **Nothing is tied to the scroll** except the vine, which grows ahead of you, and a picture that moves by at most 20 pixels
   more or less than the page. A thing that changes as you scroll is hard to look at.
4. **One movement for a section at most**, and it shows what the app does: the chosen print is painted; the ayah that plays is
   marked; the thirty pieces are painted one after another; the folding phone opens. Day and night stand still, side by side.
5. **Hover** does one small thing. A picture leans by about one degree, a button or badge gets a little lighter, a link gets
   its line. Nothing grows, lifts, glows or opens.
6. **The gold shines near the mouse**, a little (`assets/mat/` says where the gold is). On a phone the shine goes slowly over
   the screen. Headings and page edges do not shine.
7. **Flowers** sway by a few pixels. They do not move away from the mouse.
8. With Reduce Motion, or after "Stop animations" at the foot, everything is there, whole, and nothing moves. Without
   JavaScript or WebGL the finished paintings are there instead.
9. It must be smooth: about 1ms of script a picture. A slow machine gets fewer points in the canvas, never fewer flowers.

In `/try/` only the app's own movements belong.

## Words

Write for a grandmother who reads English as her second language. Say what the app does, in everyday words, and stop.
Then take out what the picture already shows.

- A heading, and one short sentence at most. Three reviews are open, the rest are one click away. The foot has the ayah, the
  links and the company's name; thanks are on the Support page and trademarks are in the Terms.
- Things do not act like people or weather. Paper does not turn dark, gold does not catch the light, a phone does not
  go quiet, the app does not ask, know, wait or remember.
- No clever lines, no slogans, no "not this but that", no reassurance, and no "simply", "gently" or "quietly".
- No em dashes, no "illuminated", no ranking ourselves above others, nobody told to pray.
- "Free forever, no ads, no account."

`tools/check_site.py` stops the commonest of these.
