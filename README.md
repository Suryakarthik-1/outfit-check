# Outfit Check

A mobile outfit check for dates and casual nights out. The goal: one occasion-specific verdict, one reason, and at most one change. The next question is whether another pair of shoes would work better.

## Current status

The first milestone is an interactive local preview: pick a bundled sample outfit or choose your own photo, select an occasion, and see a clearly labeled written example verdict. Bundled samples have specific example advice; personal photos are not analyzed or uploaded. There is no upload endpoint, live AI, or shoe comparison yet. Follow [issue #1](https://github.com/Suryakarthik-1/outfit-check/issues/1) for progress.

## Sample photo credits

- [`overshirt.webp`](public/examples/overshirt.webp): [Man wearing green shirt-jacket, blue jeans and desert boots 01](https://commons.wikimedia.org/wiki/File:Man_wearing_green_shirt-jacket,_blue_jeans_and_desert_boots_01.jpg) by May Lee, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). Cropped to remove the face, resized, and re-encoded. The derivative is under the same license.
- [`boots.webp`](public/examples/boots.webp): [Brisbane, winter female street fashion in 2019; t-shirt, shorts and boots](https://commons.wikimedia.org/wiki/File:Brisbane,_winter_female_street_fashion_in_2019;_t-shirt,_shorts_and_boots.jpg) by Chris Olszewski, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Resized and re-encoded. The derivative is under the same license.

## Local development

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. For verification:

```sh
npx playwright install chromium
npm test
npm run build
```

## Pilot scope

- Start with one outfit photo, a date or casual night out, and optional venue detail.
- Do not rate people, guess about unseen items, or collect skin tone, photos, or accounts for the pilot.
- No real-photo AI processing until provider terms and the disclosure are verified. Before any external processing, show exactly what is sent and allow face exclusion.
- Pilot target: 10 real outings from at least 5 testers; continue if specific advice helps at least 7 decisions.
- Do not attach personal photos or credentials to this public repository or its issues.
