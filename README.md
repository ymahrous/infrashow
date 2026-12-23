# Infrashow

**See your colour photos the way a near-infrared camera would.**

Infrashow is a web app that turns ordinary photos into simulated near-infrared (NIR) photos. It estimates
what each surface is made of, works out how that material reflects light past the visible red, and then
photographs it with a modelled silicon camera. Everything runs in the browser and photos are never uploaded.

![Infrashow comparing how six surfaces look in colour and through an 850 nm filter](docs/spectrum.png)

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Accuracy](#accuracy-and-limits) · [Development](#development) · [Publishing](#publishing)

## Features

- **Compare input and output** with a slider, side by side, or output only
- **Four cameras in one click:** IR photography, infrared film, machine vision and night security
- **Full control** of filter wavelength (700 to 1,000 nm), light source, sensor, exposure, noise and lens
- **Batches of up to 60 photos,** with a preview of each and one ZIP download
- **Correctable materials:** relabel any area of a photo by tapping or painting
- **History and usage** kept in the browser, with settings you can reuse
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

The Behind the scenes page in the app explains each model and has a live demo.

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
- **Hair, fabric, wood, metal, glass and asphalt are not detected automatically.** Label them in the Materials view.
- **It cannot reveal hidden things** such as veins or objects behind fabric. Do not use it for medical, forensic, security or crop decisions.

## Development

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Types, standalone check, NIR model tests and unit tests |
| `npm run test:nir` | Only the NIR model tests |
| `npm run build:site` | Static site in `out/` |
| `npm run test:seo` | Titles, links, structured data and sitemap in `out/` |
| `npm run test:e2e` | Browser tests on `out/`. First run `npx playwright install` and `npm run build:site` |

| Path | Contents |
| --- | --- |
| `app/` | Pages, layout, styles and bundled fonts |
| `components/` | Interface. `Workspace.tsx` holds open photos, settings and the background queue |
| `lib/nir/` | The simulation: optics, materials, photo analysis and rendering |
| `lib/` | Presets, export, ZIP writer and history |
| `tests/` | Model, unit and browser tests, with reference data |
| `scripts/` | Static build, test server and checks |

**Add a camera:** add an entry to `PRESETS` in `lib/presets.ts`.
**Add a material:** add it to the end of `MATS` in `lib/nir/materials.ts`, then give it a spectrum in `fam`, `kmTail` or `curve`.

Coding agents should start with [AGENTS.md](AGENTS.md).

## Publishing

`.github/workflows/check-and-publish.yml` runs on every pull request and every push to `main`. It checks the
code and dependencies, tests the NIR model, builds the site, and tests that build in Chromium, Firefox and
WebKit. The tested files are published to GitHub Pages only from `main`, and only if every check passes.

Publishing is off until you turn it on in the repository settings:

1. **Pages:** set Source to "GitHub Actions".
2. **Secrets and variables, Actions, Variables:** add `PUBLISH_PAGES` with the value `true`.
3. **Custom domain only:** add `SITE_BASE_PATH` with the value `/` and `SITE_URL` with your address, such as `https://example.com`.

### Being found in search and AI answers

Each public page has its own title, description, canonical link, preview image and structured data, and the text is
readable without JavaScript. The site also has a sitemap, `robots.txt`, a web app manifest and an `llms.txt` summary.
Canonical links, previews and the sitemap need the site's address, so set `SITE_URL` whenever you build it elsewhere:

```sh
SITE_URL=https://example.com npm run build        # or build:site
```

After the first publish:

1. Add the site to Google Search Console and Bing Webmaster Tools, and submit `sitemap.xml` in both.
2. On a GitHub project address such as `name.github.io/infrashow`, crawlers read `robots.txt` only from the top of the
   host, so submit the sitemap by hand. A custom domain avoids this.
3. When you change a page's content, update `UPDATED` in `lib/site.ts`.

To block unchecked merges, protect `main` and require "All checks passed".

## Fonts

The fonts are bundled, so no page view contacts a font service. All three use the SIL Open Font License, included in
[app/fonts](app/fonts): Krona One for headings, Atkinson Hyperlegible Next for text and STIX Two Text for equations.

## Copyright

© 2026 Yousef Mahrous. All rights reserved.
