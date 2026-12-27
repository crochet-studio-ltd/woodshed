# Woodshed

A drum practice companion that works without the internet: ten minutes a day, a longer session once a week, and a path through hands, the kit and jazz.

## Use it

- **On an iPad or phone:** open the published page in Safari, tap Share, then Add to Home Screen. Open it once from the new icon while online. After that it runs with no internet.
- **On a computer:** open `docs/index.html` in a browser. It is one self-contained file.

Progress is saved on the device, in the browser. Use Progress, Keep a copy to back it up or move it.

## What is where

| Folder | What it holds |
| --- | --- |
| `docs/` | The built app. GitHub Pages serves this folder. |
| `docs/tour.mp4`, `docs/tour.jpg` | The ten-minute video tour that the Library links to, and the still shown before it plays. They are filmed from the app itself and are not made by `build.py`. Chapter start times live in `TOUR` in `src/app.js`. |
| `src/plan.js` | The syllabus: every drill, tempo, record and lesson link. |
| `src/app.js` | The app: the daily plan, the player, the sound, progress. |
| `src/style.css`, `src/shell.html`, `src/sw.js` | Look, page shell and the offline service worker. |
| `src/samples.json` | The recorded drum, bass and click sounds, made by `src/make_samples.py` and `src/make_clicks.py`. |
| `src/fonts/` | The three typefaces, cut down to the characters and weights the app uses. |
| `src/art/` | The grain and star tiles behind every page (`make.py` draws them) and the icon (`icons.js` renders `icon.svg` into `docs/`). |
| `tests/` | Checks for the plan, the app and the sound, and `serve.js`, a small local server for the checks that need a web address. |

## Change it

1. Edit `src/plan.js` for drills, tempos, records and lessons, or `src/app.js` and `src/style.css` for behaviour and look.
2. Build: `python3 src/build.py`
3. Check: `node tests/check-plan.js && node tests/check-app.js && node tests/check-sound.js` (the last two need Playwright with Chromium). `tests/check-webkit.py` repeats the main journey in WebKit, the engine family Safari uses. To have it check the offline copy and the tour as well, start `node tests/serve.js` and give it that address.
4. Commit and push. Installed copies pick up the new version the next time they open online.

Saved progress lives under the key `woodshed.v1`. Keep that key and the drill ids stable, or progress is lost.

## A page from a book you own

Stick Control is in copyright, so its exercises are not in this repository and must never be added to it: not in the plan, not in the tests, not in a picture. The hands strand counts repeats for page 5 and tells you when to move on. If you own the book, the app can also lay each exercise out under the count: under Library, The books on the stand, paste the page's 24 exercises, one to a line, as the number and then sixteen stickings (`1 RLRL RLRL RLRL RLRL`). The page is kept on that device only, with the rest of the saved progress, and travels with Progress, Keep a copy. The checks use made-up stickings.

## The click

The click plays a note value: quarters, eighths, triplets, sixteenths or 32nds. The beat, the notes between beats and the accent on beat 1 each have their own voice, and the sound and the accent are chosen apart. The choice is remembered separately for straight drills, drills counted in three, the metronome and each free step. The click, the guide drums, and the bass and keys each have a volume slider.

## Credits

- Drum sounds, and the clave and cowbell clicks: Virtuosity Drums by Versilian Studios. Woodblock click: the Versilian Community Sample Library. Bass: Meatbass by Karoryfer. All are public domain (CC0).
- Type: Fraunces for titles and big numbers (The Fraunces Project Authors), Jost for text (The Jost Project Authors) and DSEG7 Classic for the tempo and timer digits (keshikan). All three are under the SIL Open Font License 1.1; the licences are in `src/fonts/`. The Fraunces and Jost files are subsets made with fontTools, with Fraunces fixed at its softest, most swashy italic. The DSEG file is unchanged.
- The jazz strand follows the method of The Power of Practice by Andy Sturges, and the hands strand works through page 5 of Stick Control by George Lawrence Stone. Neither book is reproduced here. The app counts, plays and keeps score while you read from your own copy.
- The lessons linked from the app are by Rick Dior and Keith Carlock, on YouTube.
