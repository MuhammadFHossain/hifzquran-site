# Quran Pages, the website

The site for **Quran Pages** (iPhone, iPhone Duo, iPad and Android), at **quranpages.org**.
Plain HTML, one stylesheet, two scripts (`garden.js` paints what moves, `site.js` moves it). No tracking, no cookies, nothing fetched from
anybody else. hifzquran.org sends every page to the same page here (see Hosting).

How it looks is written down in `DESIGN.md`. Read that before changing anything you can see.

## Changing a page

Edit the page in `src`, never the one beside it, then write the pages for the version that is live:

```
python3 tools/build.py now        # before 5.1; not used any more
python3 tools/build.py 5.1        # live on both stores since 30 December 2026
python3 tools/build.py 5.1 try    # the same, with the section that opens the demo in /try/
python3 tools/check_site.py       # must say "all clear"
```

Every picture and film of the app is of its new look, in both builds (the owner, 28 December: "please make sure its all
updated app screenshots"), and so are the icon and the share cards in `src/img`. They are the `51-` files in `assets/shots`. What only 5.1 has (the Ramadan section, the
larger counts, Spanish, the line about the Indopak) stands in `src` between `<!--[5.1]-->` and `<!--[/5.1]-->` (the front page, and a few lines of Support),
and is not on the page until 5.1 is built. Before that day:

1. The screens are the app's of 26 and 27 December 2026 (iPhone 132 and 139), with its new letter. To change one, take the store's new screens with
   `python3 tools/export_assets.py <name> mats`, and the widgets by their own names. The evening duas, the pen and
   the widgets were taken for the site: their screens are in the folder `MINE` names. Those taken by hand are in `NEW` and
   need `CAPTURES=<folder>`; `51-m1` is newer than those (its painted page is from iPhone 116, without the stray gold
   line in al-Fatihah's circle), so do not make it again from an older folder. The steps of repeating (`51-mulk`, `51-bars`, `51-panel`) are real
   screens of iPhone 146 in every language: `repeat-tools/take146.sh`, then `pack146.py`, in the folder of `MINE`, then `python3 tools/export_assets.py steps`.
   If the reader's screen moves, `AYAT` and `ENDS` in `site.js` say where ayat 1 to 5 of Al-Mulk stand on it.
2. Both films are from the store's recordings of 27 December. To make one again: `tools/site_film.py iphone` or `ipad`, then `tools/export_assets.py films`.
3. Read every line against the app that ships, the counts below, and the size of the app on Support
   (203.6 MB for 4.9). Privacy and Terms are the app's own words: copy `HifzQuran/Resources/legal.json` to `src` again if
   it has changed (and move `LEGAL_REF` in `tools/check_site.py`), and never edit them here. "Every line of the Indopak was checked against the printed book"
   has to be true that day.
4. Change the date in `sitemap.xml`.

Pages link the stylesheet and script with `?v=YYYYMMDD`, because browsers hold on to old copies.
Change the number, in the five pages in `src`, on any edit to either file.

Every page carries a security rule (`tools/build.py` writes it): nothing is taken from another address, and no
script runs but our own. A `style=""` or `onclick=""` in a page does not work for that reason.

## Languages

The site is in the languages of the app: English at the top, and `ar/ ur/ fr/ id/ es/` with the same
four pages each. The app has Spanish from 5.1: built with `now`, the Spanish pages show the Spanish app (the owner, 28 December: "now do the spanish pictures") and still name its buttons in English in Support. `src/*.html` is English and the only page to edit. `src/words/<language>.json` has every English
sentence with its translation. Change an English sentence, and `tools/build.py` stops and names it until all five files have
the new one. A part for some languages only stands between `<!--[ar ur]-->` and `<!--[/ar ur]-->`.

- **Which one opens** (`COUNTRY` and `pick` in `tools/build.py`): the language chosen here before; else the phone's own, if it is ours and not
  English; else the language of the country, by the phone's time zone; else English. It happens on the English addresses only, for somebody who comes
  from outside the site. Nothing is sent anywhere. The menu is plain links and works without the script.
- **Changing the language**: `site.js` fetches the same page in the other language and changes the words in place (`tell`). The first screen must be
  built the same way in every language (the same elements in the same order); what is below it is taken over whole. If that ever fails, the link opens as any other.
- **Words**: the glossary and rules are the app's (`Design/l10n/glossary.md`, `Design/LOCALIZATION.md` in the app's repo). A button of the app has the
  exact name it has in the app. Arabic gives the reader no masculine command. One fresh reader went through each language on 27 December 2026; no
  native speaker has yet.
- **The Quran**: `src/words/quran.json`, the app's own translations (Junagarhi, Rachid Maach, Kementerian Agama RI, Isa García). Arabic pages have the Arabic alone.
- **Faces**: Amiri for Arabic and Noto Nastaliq for Urdu, as in the app. `--tall` in `styles.css` makes their lines higher.
- **Screens and films**: `assets/shots/<language>` and `assets/mat/<language>`, from `tools/export_assets.py langs` and `langfilms`. A picture that is not
  there falls back to the English one. The widgets, the pen page and the Spanish iPad page were taken for
  the site (`MINE`, one folder for each language). `python3 tools/export_assets.py langs` cuts all of them, `langs es` one language.
- **Share cards**: `src/img/<language>/og.jpg`, from `og-render.html?ar`; the reader's is `try/og.jpg`, from `og-render.html?try`.

## Counts, and where they come from

Checked in the app's own files on 23 December 2026 (`~/Developer/HifzQuran`).

| | 4.9 / Android 5.0 | 5.1 |
|---|---|---|
| Reciters | 31 | 34 |
| Duas | 73 | 101 |
| Translations, languages | 24, 17 | 24, 17 |
| Languages with a tafsir | 9 | 9 |
| Adhans (4 in the app, 8 fetched from `adhans/`) | 12 | 12 |
| Languages of the app | 5 | 5 |

## The files

```
src/*.html        the five pages, both versions. tools/build.py makes the ones below, and those in ar, ur, fr and id, from them
src/words         every sentence in every language, and the two passages of the Quran in the app's translations
src/img           the icon and the share cards. Never change them in assets/img
index.html        the front page
privacy.html      Privacy, in the app's own words (both stores need its address)
terms.html        Terms of Use, beside Apple's standard EULA and Google Play's terms
support.html      Support (Apple needs its address)
404.html          not found
og-render.html    the share card, assets/img/og.jpg (how to make it is inside)
assets/art        the ayah at the foot in the letters of its page (ayah, and ayah-2 in two lines for phones;
                  -time says when the pen comes to each point of them),
                  flowers painted for the site (-s is the small copy for phones, -time says when
                  each stroke of the first flowers grows), the stems in the ground, and three
                  things from the app's own art: its gold leaf (leaf), its tiny flowers (tiny)
                  and its flower of the day (day-on, day-off)
assets/mat        where the gold is in a picture, so that the light finds it
assets/shots      screens of the app, and the films. An opening page also has a -bare copy (the ground and the
                  words) and a -time copy (when each stroke is painted; black under the words),
                  and Classic has -pour, the film of its marbling
assets/img        the icon, the share card and the two official store badges, one pair for each language. Google's come from
                  play.google.com/intl/en_us/badges, with their empty margin cut off, and Apple's from toolbox.marketingtools.apple.com
                  (ar-ar, ur-in, fr-fr, id-id, es-es). Never redrawn
assets/fonts      Alegreya (OFL), as the app has it, and the mushaf's own typed face for the One ayah card (KFGQPC)
adhans/           the eight adhans the app fetches when someone chooses one. Copied as they
                  are from the app's Site/adhans. The app refuses a file that is changed by
                  one byte, so never edit or re-encode one here
prints/           the Warsh print, which the app fetches when someone chooses it (5.2). Copied as it
                  is from the app's Site/prints, and refused in the same way if a byte changes.
                  Once 5.2 is out, nothing in warsh-1 changes: new files go in warsh-2
tools/
  build.py          writes the five pages, and puts the icon of that version in assets/img
  check_site.py     words, movement, the ayah, and that the pages are what src says
  paint_garden.py   paints the flowers, with the app's own painter from the store kit
  export_assets.py  cuts the screens and films from the store kit; `paint` makes the -bare and -time copies, `new` the pour of Classic,
                    `ayah` the ayah at the foot from the app's page font, and the way of the pen that writes it,
                    `icon` the 5.1 icon with the app's own painter
  site_film.py      films the store's 5.1 film again with its titles smaller and in one colour
  subset_fonts.py   cuts Alegreya, Amiri and Noto Nastaliq down to the letters used
  shoot_site.py     photographs the site with Chrome
```

## Words

Plain enough for a grandmother who reads English as her second language. No em dashes, no
"illuminated", no ranking ourselves above others, nobody told to pray. The site says "Free forever, no
ads, no account"; the App Store text never does, by Apple's rules. Nothing may imply that the app
listens: it has no microphone access. Location, alerts and alarms are asked for only when
somebody turns them on.

The ayah at the foot, Al-Qamar 54:17, is drawn from the app's own page font. The Quran in type is only the card of Al-Qadr, 97:1 to 5,
letter for letter from the app. Both have Saheeh International. `tools/check_site.py` compares them. Everywhere else the Quran is a
picture of the app's own page, whole, with nothing over it.

## Reviews

The reviews section on the home page quotes App Store and Google Play reviews
word for word, with the name the store shows, the storefront and the month.
Only real ones; nothing is ever invented or paraphrased into a quote. A review
in another language keeps its own words and gets an English version under it,
marked as such. The owner asked for every written review, the
4-star ones too (27 October and 12 November 2026), and on 24 December "put them all and nice cards".
On 23 December there were thirteen we knew of with kind or useful words, and all thirteen are on the front
page, each on its card. They stand in the order of their length, so that cards beside each other are alike,
in rows of two and of three: with a new one, look at both. A new card needs a flower too (SPRIG in
`tools/paint_garden.py`). They are: Kazi Mohammad Zakaria (Google Play,
30 November, 5 stars), hammadkhan97 (Malaysia,
22 November, 5 stars), owaisraza12 (Pakistan, 15 November,
4 stars, asks for Kanz ul Iman, which 4.8 added; our answer under it says so), Abdul571 (Germany,
15 November), Wabunnn (Japan, 15 November, written in Indonesian), Samir Ahmed
(Google Play, 11 November), Al Quran Memorizer💖 (United States, 11 November),
Steamcore (United States, 10 November), Abu Dihyah (Malaysia, 31 October),
ImmortalChef (Canada, 26 October), Izza_chockly (India, 24 October),
runnerboy67 (Canada, 5 October) and ناقد اسطوري (Saudi Arabia, 9 September).
Google Play shows no country on a review, so that one names the store instead.
Looked at again on 27 December: nothing new on either store. The one written review that is not here is a
1-star one on Google Play (8 December, Indonesian, "it can't be opened").

Where to read them: App Store Connect's `GET /v1/apps/6792413377/customerReviews`
has every storefront first; Apple's public feed shows one storefront's reviews a
day or two later:
`https://itunes.apple.com/<country>/rss/customerreviews/id=6792413377/sortby=mostrecent/json`.
Google Play's `/reviews` API returns only the last 7 days, so check it weekly or
read the Play Console. A Play review's text starts with a tab: the empty title
before it, not part of the review.

The star rating came off on 13 December on the owner's word ("leave rating out of website for now").

## For the App Store submission

In App Store Connect, use these URLs:

- **Privacy Policy URL**: `https://quranpages.org/privacy.html`
- **Support URL**: `https://quranpages.org/support.html`
- **Marketing URL**: `https://quranpages.org`
- **EULA**: leave Apple's standard EULA. terms.html is written to go beside it,
  not replace it; a custom EULA would also have to give a postal address and
  phone number.

## Hosting

Everything here is static, so any static host works. It is on GitHub Pages:
push to `main`, and the `CNAME` file sets the domain, quranpages.org (since
28 October 2026; before that it was hifzquran.org).

hifzquran.org is a second, tiny GitHub Pages site, `MuhammadFHossain/hifzquran-redirect`
(local copy beside this folder). Every page there sends the visitor to the
same page on quranpages.org, path, query and all: its `404.html` does it for
any address, and `privacy.html`, `support.html` and `terms.html` also carry a
meta refresh for browsers with no script. The apps up to 4.0 link to
hifzquran.org/privacy.html and share hifzquran.org, so keep that domain
renewed and that repo in place for good.

DNS, both at GoDaddy: quranpages.org and hifzquran.org each have the four
GitHub Pages `A` records (185.199.108.153 to 185.199.111.153), the four `AAAA`
records (2606:50c0:8000::153 to 8003::153), and `www` as a `CNAME` to
`muhammadfhossain.github.io`.

The stylesheet and the script are linked with `?v=YYYYMMDD` because GitHub
Pages caches them hard and a stale copy reads as the change never landing.
Bump the number on any edit to either file.
