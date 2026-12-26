# InfraShow

**See your colour photos the way a near-infrared camera would.**

InfraShow is a web app that turns ordinary photos into simulated near-infrared (NIR) photos. It estimates
what each surface is made of, works out how that material reflects light past the visible red, and then
photographs it with a modelled silicon camera. Everything runs in the browser and photos are never uploaded.

![InfraShow comparing how six surfaces look in colour and through an 850 nm filter](docs/spectrum.png)

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Accuracy](#accuracy-and-limits) · [Development](#development) · [Publishing](#publishing)

## Features

- **Made for beginners:** a sample to try, four ready-made looks and a [step-by-step guide](app/how-to-use/page.tsx) in the app
- **Compare** the original and infrared with a slider or side by side
- **Fix areas** the app guessed wrongly by tapping or painting them
- **Up to 60 photos at once,** saved one by one or together as a ZIP
- **Expert settings** for wavelength, light, sensor, grain and glow, out of the way until you want them
- **History only if you agree,** kept in the browser and easy to clear
- **Works on any screen,** from folded phones to 4K monitors, in light and dark themes
- **Private by design:** no accounts, keys, trackers, server routes or outside services

## Quick start

Needs [Node.js](https://nodejs.org) 22.6 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. For production, run `npm run build` and then `npm start`.

Next.js collects anonymous usage data while you develop and build. To turn it off, run
`npx next telemetry disable` once.

## How it works

1. **Find materials.** The photo is split into areas, and each gets a likely material from its colour, texture and position.
2. **Rebuild spectra.** A physical model extends each pixel from three colour values to reflectance from 400 to 1,050 nm.
3. **Apply the camera.** Reflectance is weighted by the light source, the filter and the sensor's quantum efficiency.
4. **Form the image.** Lens blur, glow, photon noise, read noise and tone finish the frame.

[ARCHITECTURE.md](ARCHITECTURE.md) describes every part.

## Accuracy and limits

There is no single official standard for simulating NIR photos, so automatic tests compare each part of the
model with published reference data for that part:

| Part | Reference | Test limit |
| --- | --- | --- |
| Sunlight | ASTM G173 | 1% |
| Water absorption | Segelstein 1981, Hale and Querry 1973 | 10% |
| Silicon absorption depth | Schinke et al. 2015 | 10% |
| Skin | NIST human skin measurements | 0.05 reflectance |
| Leaves | PROSPECT-D leaf model | 26% typical error |
| Dry soil | Measured spectrum, also used for tuning | 15% |

Sources and caveats are in [tests/reference/SOURCES.md](tests/reference/SOURCES.md).

- **Results are estimates, not measurements.** A colour photo holds no infrared data.
- **Whole images have not been checked against real NIR photos.**
- **Hair, fabric, wood, metal, glass and asphalt are not detected automatically.** Correct them with Fix areas.
- **It cannot reveal hidden things** such as veins or objects behind fabric. Do not use it for medical, forensic, security or crop decisions.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run sync` | After any change: page dates, every check and every test |
| `npm test` | Quick checks: in step, types, standalone, NIR model and unit tests |
| `npm run check:sync` | Are code, docs, tests and SEO in step? Runs before each commit |
| `npm run test:nir` | NIR model tests |
| `npm run build:site` | Static site in `out/` |
| `npm run test:seo` | Titles, links, structured data, legal links and sitemap in `out/` |
| `npm run test:e2e` | Browser tests on `out/`. First run `npx playwright install` |
| `npm run images` | Retakes the app pictures, share image and icons |

**One rule covers every change:** tests, search content and documents are updated in the same change, and `npm run sync`
proves it. `npm install` turns on a check that stops a commit when this was skipped.

| Document | What it is for |
| --- | --- |
| [CONSTITUTION.md](CONSTITUTION.md) | Principles that every change must respect |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app is built and where things are |
| [AGENTS.md](AGENTS.md) | Working rules for coding agents and contributors |
| [CLAUDE.md](CLAUDE.md) | Entry point for Claude |

**Add a look:** add an entry to `PRESETS` in `lib/presets.ts`.
**Add a material:** add it to the end of `MATS` in `lib/nir/materials.ts`, then give it a spectrum in `fam`, `kmTail` or `curve`.

## Publishing

GitHub Actions checks every pull request. Pushing to a branch does not start it. To publish:

1. In the repository settings, open **Pages** and set Source to "GitHub Actions".
2. Under **Secrets and variables, Actions, Variables**, add `CONTACT_EMAIL`. The privacy policy and terms show it, and the
   site is not published without it, because privacy law requires a contact address.
3. For a custom domain only, also add `SITE_BASE_PATH` with the value `/` and `SITE_URL` with your address, such as
   `https://example.com`.
4. Open **Actions, Check and publish, Run workflow**, choose `main` and tick the publish box. The site goes live once every
   check passes.

To block unchecked merges, protect `main` and require "All checks passed".

To build for another host, set the same values yourself, and update the host named in `app/privacy/page.tsx`:

```sh
SITE_URL=https://example.com CONTACT_EMAIL=you@example.com npm run build:site
```

### Being found in search and AI answers

Each public page has its own title, description, canonical link and structured data, and the text is readable without
JavaScript. The site also has a share image, a sitemap, `robots.txt`, a web app manifest and an `llms.txt` summary.
After the first publish, add the site to Google Search Console and Bing Webmaster Tools and submit `sitemap.xml` in both.
On an address such as `name.github.io/infrashow`, crawlers read `robots.txt` only from the top of the host, so a custom
domain works better.

## Legal

The privacy policy is in `app/privacy/page.tsx` and the terms are in `app/terms/page.tsx`. They describe what the app does
today. Have a lawyer review them for the countries you focus on.

## Fonts

The fonts are bundled, so no page view contacts a font service. All three use the SIL Open Font License, included in
[app/fonts](app/fonts): Krona One for headings, Atkinson Hyperlegible Next for text and STIX Two Text for equations.

## Copyright

© 2026 InfraShow. All rights reserved.
