# Finger Abacus

Free, offline maths for kids and everyone else. Learn to add, subtract and (soon) multiply and divide with your fingers, using realistic hands in your own skin tone.

- Six African-based skin tones, chosen at first launch and changeable in Settings.
- English and French now. Dagbani next.
- Works with no internet and no account. No ads. No tracking.
- Android first. iPhone later from the same code.

## Run it in a browser

```
npm run serve        # then open http://localhost:8765
```

The `www` folder is the whole app. It uses plain HTML, CSS and JavaScript with no build step.

## Build the Android app

The easy way: push to GitHub. The workflow in `.github/workflows/android.yml` builds a debug APK and attaches it to the run as `finger-abacus-debug-apk`. Download it, copy it to a phone and install it.

On your own computer you need Node 20, Java 17 and the Android SDK:

```
npm install
npm run apk          # output: android/app/build/outputs/apk/debug/app-debug.apk
```

Publishing to Google Play needs a signed release bundle. That is not set up yet.

## Add a language

1. Copy `www/locales/en.json` to `www/locales/<code>.json` and translate every value.
2. Add the language to `LANGS` in `www/js/app.js` and to `strings` and the `loadLocale` list in `boot()`.
3. In `www/content/lessons.json`, add a `"<code>"` text next to the `"en"` and `"fr"` text of every title and step.

For Dagbani the code is `dag`. The file `www/locales/dag.json` is a placeholder. The Dagbani button stays disabled until that file has the real strings.

## Hands

The hand pictures are made from a 3D model drawn by a shader. The code is in `tools/hands`. To change the look or add skin tones:

```
node tools/hands/render.js /tmp/hands          # needs Playwright with Chromium
python3 tools/hands/convert.py /tmp/hands www/assets/hands
```

## Docs

- `docs/RESEARCH.md`: what other apps do and where the gaps are.
- `docs/LESSONS.md`: the lesson plan.

## Status

Version 0.1. Lessons 1 to 12 work. Lessons 13 to 16 (multiplication and division) wait for the channel's method. The French text needs review by a French speaker. Dagbani needs a Dagbani speaker.
