# InfraShow

**See your colour photos the way a near-infrared camera would.**

InfraShow is a web app that turns ordinary photos into simulated near-infrared (NIR) photos. It estimates
what each surface is made of, works out how that material reflects light past the visible red, and then
photographs it with a modelled silicon camera. Everything runs in the browser and photos are never uploaded.

![InfraShow comparing how six surfaces look in colour and through an 850 nm filter](docs/spectrum.png)

[Features](#features) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Accuracy](#accuracy-and-limits) · [Development](#development) · [Publishing](#publishing-on-vercel)

## Features

- **Made for beginners:** a sample to try, four ready-made looks and a [step-by-step guide](app/how-to-use/page.tsx) in the app
- **Compare** the original and infrared with a slider or side by side
- **Fix areas** the app guessed wrongly by tapping or painting them
- **Up to 60 photos at once,** saved one by one or together as a ZIP
- **Simple or Expert:** Simple shows the looks. Expert shows every setting for light, filter, camera and picture with exact
  numbers, a live spectrum, a brightness graph and calculated values
- **History only if you agree,** kept in the browser and easy to clear
- **Works on any screen,** from folded phones to 4K monitors, in light and dark themes
- **Private by design:** photos never leave the device, and there are no accounts, cookies or advertising. Visits are counted
  only after a yes, and without identifying anyone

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
| `npm run check:sync` | Are code, docs, tests and SEO in step? Runs before each commit and each deployment |
| `npm run test:security` | No secrets, and only fingerprinted packages. Add `-- --history` to scan every commit |
| `npm run test:nir` | NIR model tests |
| `npm run build` | Production build. Run it before the next three commands |
| `npm run test:seo` | Titles, links, structured data, legal links and sitemap |
| `npm run test:e2e` | Browser tests. First run `npx playwright install` |
| `npm run images` | Retakes the app pictures, share image and icons |

**One rule covers every change:** tests, search content and documents are updated in the same change, and `npm run sync`
proves it. `npm install` turns on a check that stops a commit when this was skipped.

| Document | What it is for |
| --- | --- |
| [CONSTITUTION.md](CONSTITUTION.md) | Principles that every change must respect |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app is built and where things are |
| [AGENTS.md](AGENTS.md) | Working rules for coding agents and contributors |
| [SECURITY.md](SECURITY.md) | How to report a hole, the protections and the latest audit |
| [CLAUDE.md](CLAUDE.md) | Entry point for Claude |

**Add a setting:** add it to `Params`, give it a range in `lib/presets.ts` and a description in `lib/knobs.ts`, then place it in a tab of
`components/ExpertControls.tsx`.
**Add a look:** add an entry to `PRESETS` in `lib/presets.ts`.
**Add a material:** add it to the end of `MATS` in `lib/nir/materials.ts`, then give it a spectrum in `fam`, `kmTail` or `curve`.

## Publishing on Vercel

The settings are in `vercel.json`, and Vercel supplies the site address, so there are no environment variables to set.

1. Import [the repository](https://github.com/ymahrous/infrashow) at [vercel.com/new](https://vercel.com/new) and press Deploy.
2. From then on, every change to `main` goes live, and every other branch gets its own preview address.
3. In the Vercel project, open **Analytics** and **Speed Insights** and enable each one, then deploy once more. Without this, the
   site works but nothing is measured.
4. For your own domain, add it in the project settings and deploy once more, so links, the sitemap and previews use it. Make the
   address without `www` the main one, because Vercel reports the shortest address to the build.

**Checks come first.** Vercel runs `npm run build:vercel`: the quick checks, the build and the search checks. If one fails,
the live site stays as it was. GitHub Actions adds the browser tests in Chromium, Firefox and WebKit on pull requests, or by
hand from the Actions tab. It does not run on pushes. To make those tests a must, protect `main`, require pull requests and
require "All checks passed".

**Good to know**

- Vercel's free Hobby plan is for personal or non-commercial use. A business needs a paid plan.
- Visitors are asked before anything is measured, so the figures cover only those who accept.
- Web Analytics and Speed Insights are described in the privacy policy. Before you use custom events, or anything else that
  records more, update the policy.
- Both are built in only when the site address is known, so they stay out of local development.
- Keep "Enable access to System Environment Variables" on in the project settings. The live build stops without it, because the
  site would not know its own address.
- If you move to another host, update the host named in `app/privacy/page.tsx` and `lib/sources.ts`.

### Being found in search and AI answers

Each public page has its own title, description, canonical link and structured data, and the text is readable without
JavaScript. The site also has a share image, a sitemap, `robots.txt`, a web app manifest and an `llms.txt` summary.
After the first publish, add the site to Google Search Console and Bing Webmaster Tools and submit `sitemap.xml` in both.

## Legal

The privacy policy is in `app/privacy/page.tsx` and the terms are in `app/terms/page.tsx`. They describe what the app does
today. Have a lawyer review them for the countries you focus on.

## Questions and problems

Open an [issue on GitHub](https://github.com/ymahrous/infrashow/issues). Issues are public, so leave out personal details. The
site links to the same page, from `ISSUES` in `lib/sources.ts`.

## Security

See [SECURITY.md](SECURITY.md). In the GitHub repository settings, turn on **Private vulnerability reporting**, **Dependabot alerts**
and **Secret scanning**. In Vercel, set a spending limit if you use a paid plan. Use two-step sign-in for both.

## Fonts

The fonts are bundled, so no page view contacts a font service. Both use the SIL Open Font License, included in
[app/fonts](app/fonts): Hanken Grotesk for headings and text, and STIX Two Text for equations.

## Copyright

© 2026 InfraShow. All rights reserved.
