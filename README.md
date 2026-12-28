# Takt

A drum practice companion (the repository keeps its first name, Woodshed) that works without the internet: ten minutes a day, a longer session once a week, and a path through hands, the kit and jazz.

## Use it

- **On an iPad or phone:** open the published page in Safari, tap Share, then Add to Home Screen. Open it once from the new icon while online. After that it runs with no internet.
- **On a computer:** open `docs/index.html` in a browser. It is one self-contained file.

Progress is saved on the device, in the browser. Use Progress, Keep a copy to back it up or move it.

## What is where

| Folder | What it holds |
| --- | --- |
| `docs/` | The built app. GitHub Pages serves this folder. |
| `src/plan.js` | The syllabus: every drill, tempo, record and lesson link. |
| `src/app.js` | The app: the daily plan, the player, the sound, progress. |
| `src/tracks.js` | The Tracks page and its player: adding music, pairing drums with the rest, speed, loop, levels. `build.py` puts it inside `src/app.js`. |
| `src/stretch.js`, `src/stretch-engine.js` | The sound of a track, run off the main thread, and the time-stretching engine it uses. |
| `src/style.css`, `src/shell.html`, `src/sw.js` | Look, page shell and the offline service worker. |
| `src/samples.json` | The recorded drum, bass and click sounds, made by `src/make_samples.py` and `src/make_clicks.py`. |
| `src/fonts/` | The three typefaces, cut down to the characters and weights the app uses. |
| `src/art/` | The icon (`icons.js` renders `icon.svg` into `docs/`). |
| `tests/` | Checks for the plan, the app and the sound, and `serve.js`, a small local server for the checks that need a web address. |

## Change it

1. Edit `src/plan.js` for drills, tempos, records and lessons, or `src/app.js` and `src/style.css` for behaviour and look.
2. Build: `python3 src/build.py`
3. Check: `node tests/check-plan.js && node tests/check-app.js && node tests/check-sound.js` (the last two need Playwright with Chromium). `tests/check-webkit.py` repeats the main journey in WebKit, the engine family Safari uses. To have it check the offline copy as well, start `node tests/serve.js` and give it that address.
4. Commit and push. Installed copies pick up the new version the next time they open online.

Saved progress lives under the key `woodshed.v1`. Keep that key and the drill ids stable, or progress is lost.

## The click

The click plays a note value: quarters, eighths, triplets, sixteenths or 32nds. The beat, the notes between beats and the accent on beat 1 each have their own voice, and the sound and the accent are chosen apart. The choice is remembered separately for straight drills, drills counted in three, the metronome and each free step. The click, the guide drums, and the bass and keys each have a volume slider.

## Your own tracks

The Tracks page plays music from the device at 40 to 130 per cent speed with the pitch left alone. At 100 the record is played untouched. Two files with the same name apart from a word at one end, such as `So What (drums).m4a` and `So What (music).m4a`, become one track with two volumes; bass, vocals and other parts are mixed into the music. Audio is kept in the browser's IndexedDB (`woodshed-tracks`) as 16-bit sound in ten-second pieces. It never leaves the device and is not in the saved copy of progress. No music belongs in this repository.

## Credits

- Time stretching: Signalsmith Stretch by Geraint Luff / Signalsmith Audio, under the MIT License (in `src/stretch-engine.js`).

- Drum sounds, and the clave and cowbell clicks: Virtuosity Drums by Versilian Studios. Woodblock click: the Versilian Community Sample Library. Bass: Meatbass by Karoryfer. All are public domain (CC0).
- Type: Geist for everything and Geist Mono for labels, counts and stickings (The Geist Project Authors), under the SIL Open Font License 1.1; the licence is in `src/fonts/`. Both files are subsets made with fontTools and keep their weight axis.
- Look: black, white and greys with one cold tone for what is sounding now; hairlines, square corners, no gradients. The tokens are at the top of `src/style.css`. A device set to light gets the paper version.
- The jazz strand follows the method of The Power of Practice by Andy Sturges, and the hands strand works through page 5 of Stick Control by George Lawrence Stone. The app is a practice tool for someone who owns both books, made to sit beside them. The 24 stickings of Stick Control's page 5 are laid out in it (`SC5` in `src/plan.js`), so each exercise can be shown under the count. No scans and none of either book's text are included.
- The lessons linked from the app are by Rick Dior and Keith Carlock, on YouTube.
