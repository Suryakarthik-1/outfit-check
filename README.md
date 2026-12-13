# Outfit Check

A mobile outfit check for dates and casual nights out. The goal: one occasion-specific verdict, one reason, and at most one change. The next question is whether another pair of shoes would work better.

![Outfit Check demo: select the bundled overshirt and jeans, choose Casual night out, and view the example verdict](docs/images/outfit-check-demo.gif)

*Demo mode uses a bundled photo and a written verdict. No upload or API key needed.*

## Current status

The default is an interactive local preview: pick a bundled outfit or your own photo, select an occasion, and see a clearly labeled written example. Demo mode does not send personal photos. There is also an optional local-only OpenAI integration; it is not enabled by default or deployed. Shoe comparison is not implemented yet. Follow [issue #1](https://github.com/Suryakarthik-1/outfit-check/issues/1) for progress.

## Screenshots

**Desktop · written example verdict using a bundled outfit**

![Outfit Check showing the bundled tee-and-boots outfit and an example date verdict side by side](docs/images/desktop-demo.png)

| Mobile example verdict | Local AI crop and consent |
| --- | --- |
| ![Mobile night-out verdict for the bundled overshirt and jeans outfit](docs/images/mobile-verdict.png) | ![Photo crop slider, the exact preview, the OpenAI disclosure, and an unchecked consent box](docs/images/crop-and-consent.png) |

The screenshots were captured from the running app with the credited sample photos. The AI screenshot shows what happens **before** submission; no provider was called.

## How it works

1. **Choose an outfit.** Take a photo, pick one from your device, or use a bundled sample. Pick **Date** or **Casual night out** and optionally add a short venue detail.
2. **Try the demo without a key.** Select **See example verdict**. The bundled photos have their own written advice; a personal photo only shows a generic example and is never analyzed in demo mode.
3. **Review what will be sent in local AI mode.** The browser crops and re-encodes the image as a JPEG without the original metadata. You see the prepared crop and must consent before it, the occasion, and any venue detail go to the local server. Editing those inputs requires fresh consent.
4. **Get one verdict.** The Next.js route validates the image and sends it to the OpenAI Responses API. The app checks the structured reply and displays **Works**, **One change to try**, or **Can’t tell from this photo**. It shows an error rather than replacing a failed AI response with sample advice.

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

## Try a live check locally

1. Copy `.env.example` to `.env.local` and set `OPENAI_API_KEY` to a project API key. Never share the key or commit `.env.local`. The default model is `gpt-4.1-mini`.
2. Run `npm run dev:live` and open <http://127.0.0.1:3000>. This dedicated launcher binds to IPv4 loopback only. Normal `npm run dev` and production builds leave live analysis disabled. To use a different port, run `npm run dev:live -- 3001`.
3. Choose an image you have permission to submit. The **Live outfit check** appears below the demo action. Crop from the top if you want to leave your face out, inspect the exact crop, and consent before submitting. The original file and its metadata are not sent.

The app uses the [OpenAI Responses API](https://developers.openai.com/api/docs/guides/images-vision) with `store: false`. This is not Zero Data Retention: by default OpenAI may retain abuse monitoring logs for up to 30 days, subject to exceptions; see [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data). Check the project’s actual data-sharing and retention settings before testing with real photos. Do not bind live mode to a public interface or forward it through a proxy. A hosted pilot still needs private access, a deployment-level spend cap, and real-provider evaluation. The test suite uses simulated provider responses and does not require personal photos or a real key.

## Pilot scope

- Start with one outfit photo, a date or casual night out, and optional venue detail.
- Do not rate people, guess about unseen items, or collect skin tone, photos, or accounts for the pilot.
- No real-photo AI processing until provider terms and the disclosure are verified. Before any external processing, show exactly what is sent and allow face exclusion.
- Pilot target: 10 real outings from at least 5 testers; continue if specific advice helps at least 7 decisions.
- Do not attach personal photos or credentials to this public repository or its issues.
