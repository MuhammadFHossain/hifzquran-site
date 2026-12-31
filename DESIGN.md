# How quranpages.org looks

The site is the app's own garden (its look from version 5.1). One ground runs under the whole site, one woven vine goes
all the way round it, and the app's real screens lie on it. There are no boxes round the sections.

The owner went through the site fault by fault on 24 December 2026. The rules below come from that day. The shortest
form of them: fewer colours, fewer words, the same gaps everywhere, and nothing that moves without a reason.

`/try/` follows this file too.

## Colour

**One ground.** It is the body's colour, with the grain of dyed cloth in it (`assets/art/ground.webp`, soft light): the
garden of the print that lies open at the top. Another print changes the ground of the whole site
(`body[data-print]`). No second ground colour further down, and no fade from one colour into another.

| Name | Day | Night |
|---|---|---|
| blue, the Madina garden | `#1F3479` | `#172858` |
| marble, the Classic garden | `#0E3B43` | `#0A2C33` |
| green, the Indopak garden | `#1F5140` | `#163D30` |

**No boxes.** A flat box with round corners round a section was ugly on 24 December, dark on dark, and it cut the flowers off.
Everything on the front page lies on the ground. Only the long reading pages (support, privacy, terms)
are on paper, `#FFFAEE`, and only by day.

Cream `#FBF5E6`, ink `#22271F`, soft ink `#5A5B4E`. Gold for words: `#86621F` on paper, `#E9C979` on the ground. Painted
gold is always a leaf with grain in it (`assets/art/leaf.webp`), never a smooth gradient.

`html` has the ground's colour as well. Safari does not mix the grain with the colour on the root, and shows grey without it.

## Type

One face, one weight, upright: **Alegreya** (`assets/fonts/Alegreya.woff`, OFL), the app's own letter (the owner, 26 December). No italics, no bold, no capitals spaced out, no
small label over a heading. The sizes are in `styles.css`: the line at the top, a heading, a small heading, the first
words, reading text, notes. Lines are at most 34em long, and headings and short lines are balanced.

Quran words are always in the script of the printed page (the owner, 24 December: "make this the Quran script"). A page is the app's
own picture, whole, with nothing over it. The ayah at the foot is drawn from the letters of its own page, 529 of the Madina print, and
ends with the print's own mark. Only the card of Al-Qadr under "One ayah at a time" is typed, as it is on that screen of the app.
`tools/check_site.py` checks both.

The films on the page have their titles in Alegreya as well, upright and in one colour (`tools/site_film.py`).

Arabic is in Amiri and Urdu in Noto Nastaliq, never bold, their lines higher by `--tall`. Arabic and Urdu pages run from the right: the words
stand right, the book left, and pieces come in from the right. The book itself, its pages and the way they turn are the same in every language.
The name of the site stays Quran Pages in Latin letters.

## Space

Three gaps, and no others between things on the front page:

| | |
|---|---|
| `--s1` | a heading to its first words |
| `--s2` | words to their picture, and one thing to the next |
| `--s3` | one section to the next |

They are measured from the letters, not from the line box (`text-box: trim-both cap alphabetic`), so they look as they are
written. A gap that needs a number of its own means the layout is wrong. Everything is centred. Two columns start at 561px.
Look at 590px first: the owner reads the site in a window that wide, in the dark, and at 850 by 870 in the light.

**Everything is measured against the height of the window too, not only its width.**

- **The first screen fits in the window**, from the name at the top to the three print names, and the Quran takes the room first
  (the owner, 25 December: "keep it all above the fold but have the quran much larger, and on mobile too", "title size is massive").
  `--book` in `.hero` works out how wide the book can be from the height of the window without `--rest`, which is everything else on
  that screen. Whoever adds a thing there adds its height to `--rest`. The title is never over 42px, 30px on a phone, on one line.
  Between any two things is the same gap, `--g`; under the book it is a little less, as the names have air of their own.
- **Where the words stand**: from 720px in one row over the book and as wide as it, the title on the left and the stores on the right;
  in a wide window beside the book; under 720px in the middle over it. A phone shows one page, as the app does there, so that its
  letters are large: 249px of page at 402x714, where the open book gave 155.
- The three names have three equal places, so that the middle one is under the fold.
- **No picture is taller than the window** with its heading over it: `--see` is that height, `--phone` the width of a phone in it.
- Check 888×842, 590×900, 720×900, 1024×768, 1280×720, 1440×900, 402×714, 360×640, 375×553, 844×390, and with something above the page (`--bar`).

## Shapes

- **Corners are continuous**, like the corners of an iPhone and its widgets: no jump from straight to round. Set `--r` (across)
  and `--v` (down) on the thing and add it to the list in `styles.css`. Chrome draws a superellipse
  (`corner-shape: superellipse(1.38)` at 1.24 times the radius, within 0.2% of Apple's curve), Safari cuts Apple's own path
  (`clip-path: shape()`), and an old browser gets the plain round corner. The vine turns tighter: half the side strip and 10 pixels (the owner, 28 December: "shaprper corners").
- **The One ayah card** is the app's own card: its painted border and its rosette are cut out of the real screen
  (`tools/export_assets.py card`) and laid round the card as a `border-image`, its two buttons are inside it.
- **Reviews** are cards of paper, all thirteen on the front page (the owner, 24 December: "put them all and nice cards"). Each has one
  gold line round it (`art/rule.svg`) and a flower of its own at its foot, painted for it: other flowers, another stem, another way to
  lean (`tools/paint_garden.py sprigs`). The first is as wide as the row, with a flower at each side. Then rows of two, and of three from
  1100 pixels, one height in a row. On a phone they lie in one row that is moved by hand, as in the App Store.
- **On a phone** the first screen is full: the two print names stand at its foot and no heading is cut there (320 x 568 to 440 x 796).
  A heading is always above its picture. What a finger presses fades to 0.6 while it is held; there is no grey box of the browser.
- **A phone** is the real screen in a thin dark rim. No glow, no shadow under it that has a colour.
- **A button** is the app's cartouche: a gold line that comes to a point at each end (`.cartouche`). Never a pill, never a
  rounded box. The two store badges are Apple's and Google's own drawings, never redrawn or recoloured.
- **Lists** (the questions) are ruled lines, and the whole row can be clicked. No cards, no boxes, no tick marks, no numbers.

## Flowers

- **The vine** is the app's: two gold stems woven over and under, with the app's own tiny flowers and leaves. It is one
  plant: it starts in the middle of the top, goes down both sides, and closes in the middle of the foot.
- **Nothing crowds the vine.** It runs in the middle of the side strip (`--gut`). The top line begins 16 pixels inside the strip on every page (`--head`),
  and the first screen ends 16 pixels inside it at the sides (`--edge`), so the gap is the same above and beside. The menu of languages ends level with its
  arrow. The names of the prints are centred, and stand clear of the tall flowers in every language (the owner, 31 December: "text too close to border").
- **Tall flowers** stand in two places, at the first screen and at the foot. At the first screen their stems come in from the side
  of the window, so none of them ends in the open. The two sides are in balance and each is painted
  by itself, so none is a copy.
- **The end fits in one window**, as the first screen does: the heading, the two stores, the ayah and its meaning, the links and the whole
  garden, from 360x640 up (`#get` in `styles.css`). No flower touches a word there.
- **The page ends with a garden**, never with a line of small print at the edge. The flowers stand along the whole foot, high
  at the sides and low in the middle, and grow in 2 seconds (at the top 3.2) when a third of them is on the screen. The words are above them.
- **The scrolling stems** in the ground (`assets/art/scroll.webp`) can hardly be seen. None are behind words.

## Movement

`garden.js` paints and `site.js` moves.

1. **Words never move**, and Quran words are never covered.
2. **Nothing enters on scroll.** No fading in, no sliding up. What is on the page is there when you get to it. Two things begin when
   they are on the screen, both at the end, together: the garden grows, and the ayah is written out (the owner, 25 December: "write out
   this end"). A pen goes along every letter, word after word from the right, the dots and vowels last, in 2 seconds (3.2 was too slow for the owner). The map of its
   way is made from the letters themselves (`pen_order`), the finished ayah is the picture and not the drawing, and it is written once.
3. **Nothing is tied to the scroll** except a picture that moves by at most 20 pixels
   more or less than the page. A thing that changes as you scroll is hard to look at.
4. **One movement for a section at most**, and it shows what the app does: the chosen print is painted; two ayat are
   repeated, step by step, on the app's own screens (a tap, another tap, the panel opens, 5 times is chosen, each ayah plays 5 times), and a gold bead beside
   the phone fills for each time. The whole round is 28 seconds, 1.5 for each play: 19 was "way too
   fast" for the owner and 42 "so slow" (29 December). `PACE` in site.js is the one number to change; the pieces of the Ramadan picture are painted one after another; the folding phone opens, once, in its own time. Day and night stand still,
   side by side.
5. **Hover** does one small thing. A picture leans by about one degree, a button or badge gets a little lighter, a link gets
   its line. Nothing grows, lifts, glows or opens.
6. **The gold shines near the mouse**, a little (`assets/mat/` says where the gold is). On a phone the shine goes slowly over
   the screen. Headings and page edges do not shine.
7. **The vine stands still** once it has grown, on the first screen, and so do its tiny flowers. The tall flowers lean together by 2 pixels,
   once in 14 seconds. Before that the vine crept, every small flower rocked and gold points came and went, and the owner saw flicker (28 December).
8. With Reduce Motion everything is there, whole, and nothing moves. The site has no button that stops the movement
   (the owner, 27 December: "dont give the opiton to sotp animations"). Without
   JavaScript or WebGL the finished paintings are there instead.
9. **Nothing that a click changes may change in one frame.** 0.25, 0.4 or 0.6 seconds, and the old goes before the new comes.
   And it must be beautiful, not only slow: no blank sheet, no two texts over each other. A print: a page turns over like
   a real page, with the new pages on its back and under it, while the ground changes colour. To go on (Madina, Classic, Indopak) the
   left page turns to the right, to go back the right page turns to the left. On a phone the one page turns about its right edge and
   goes on out of the window. The first time a print is chosen it is painted while its
   page turns: Classic is poured and combed as in the app, Indopak grows stem by stem, and the words are there from the start. The frame of
   the chosen name opens from its middle. A question: the space opens, then the words are there; closing, the words go first.
   A word that becomes another word (`say` in `site.js`). A link to another page or to a far place (`::view-transition`): the
   old words go, then the new ones come, and the ground and the vine stay. The menu of languages is a paper that unrolls from under the
   globe, with its gold line, and the names come one after another; it rolls up the same way. Another language (the owner, 29 December: "never
   ever have instant transitions"): the star goes to the chosen name, the paper rolls up, the old words go and the new ones come. The book, the
   vine, the flowers and the chosen print stay, and nothing is painted a second time. A new control is not finished until it has been looked at frame by frame.
10. It must be smooth: about 1ms of script a picture. A slow machine gets fewer points in the canvas, never fewer flowers.

In `/try/` only the app's own movements belong.

## Words

Write for a grandmother who reads English as her second language. Say what the app does, in everyday words, and stop.
Then take out what the picture already shows.

- A heading, and one short sentence at most. The foot has the ayah, the
  links and the company's name; thanks are on the Support page and trademarks are in the Terms.
- Things do not act like people or weather. Paper does not turn dark, gold does not catch the light, a phone does not
  go quiet, the app does not ask, know, wait or remember.
- No clever lines, no slogans, no "not this but that", no reassurance, and no "simply", "gently" or "quietly".
- No em dashes, no "illuminated", no ranking ourselves above others, nobody told to pray.
- "Free forever, no ads, no account."

`tools/check_site.py` stops the commonest of these.

## Nothing that looks made by a machine

On 24 December 2026 the site was held against what people list as the signs of an "AI slop" website (supercharge.design's 60 signs,
utsubo.com, Hacker News 49290499, originality.ai). What was found then and taken out: film titles in a large serif with the second line in
gold italics, "The short version", "the same this, the same that, the same the other", "Still stuck?", and a tidy last line under Privacy and
Terms. Look for these again after every change:

- a title with one line or word in italics or in another colour; purple or blue gradients; words that glow; glass; small labels or badges over a heading
- three equal boxes with an icon each; everything in a card; a thin line round a box with a soft shadow; arrows and sparkles; emoji of our own
- things that fade in as you scroll, jump under the mouse, or answer a click with nothing
- pictures that are not the app; numbers and reviews that nobody can check
- sentences in threes, "not this but that", words that would fit any product, a last line that sums up
