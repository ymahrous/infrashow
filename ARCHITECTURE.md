# InfraShow architecture

How the app is built and why. For what it does, see [README.md](README.md). For the rules it must obey, see
[CONSTITUTION.md](CONSTITUTION.md). For how to change it, see [AGENTS.md](AGENTS.md).

## In one picture

```
photo file -> readPixels -> analyse -> matte -----------> reflect -> expose -> canvas -> PNG, JPEG or ZIP
              (pixels)      (areas,    (soft material       ^        (lens, noise, tone)
                             materials) map)                |
             look and settings -> system -> buildLuts ------+
                                  (light x filter x sensor)
```

Everything above runs in the visitor's browser, on the main thread, one photo at a time. There is no server code.

## Decisions

| Decision | Reason |
| --- | --- |
| Next.js with static pages | Pages are readable without JavaScript, are served from Vercel's cache and run no server code |
| No server, network calls or workers of our own | Photos stay private, nothing needs keys, and there is little to break |
| Few runtime packages: `next`, `react`, `react-dom` and Vercel's two for measuring | Small, auditable and easy to keep safe |
| Vercel Web Analytics and Speed Insights | Show what people use and how fast it loads, without cookies and from the site's own address |
| Physical model instead of a trained one | Every step can be explained and tested against published data |
| Lookup tables per material | The spectrum maths runs a few thousand times instead of once per pixel |
| History only after a yes | Storing previews on someone's device should be their choice, and in many places the law says so |
| One typeface for the interface | Hanken Grotesk is familiar and easy to read, and one file loads fast |
| One hue family for all colours | Any two tokens go together, and a test keeps them readable |

## Pages

| Page | File | Purpose |
| --- | --- | --- |
| `/` | `app/page.tsx` | Welcome picture, simulator and short explanations |
| `/how-to-use` | `app/how-to-use/page.tsx` | Step-by-step guide for beginners |
| `/near-infrared-photography` | `app/near-infrared-photography/page.tsx` | What near-infrared is |
| `/faq` | `app/faq/page.tsx` | Questions and answers |
| `/behind-the-scenes` | `app/behind-the-scenes/page.tsx` | The science, live demo and checks |
| `/history` | `app/history/page.tsx` | The visitor's own history; kept out of search |
| `/about` | `app/about/page.tsx` | Owner, purpose and how to cite |
| `/privacy` | `app/privacy/page.tsx` | Privacy policy |
| `/terms` | `app/terms/page.tsx` | Terms and conditions |

`app/layout.tsx` adds the header, footer, fonts, workspace and, on Vercel, the consent banner. `app/globals.css` holds the design tokens and all styles.
`app/.well-known/security.txt/route.ts`, `app/robots.ts`, `app/sitemap.ts`, `app/manifest.ts` and `app/llms.txt/route.ts` serve crawlers and installers.

## Components

| File | Role |
| --- | --- |
| `components/Workspace.tsx` | Open photos, shared settings, background queue and saving. Lives in the layout, so work survives page changes |
| `components/Simulator.tsx` | Welcome screen, then the workspace around the open photo |
| `components/TrySample.tsx` | The before and after picture on the welcome screen |
| `components/Stage.tsx` | The large photo: compare, side by side, infrared only and area editing |
| `components/Controls.tsx` | Simple: looks and a few plain adjustments |
| `components/ExpertControls.tsx` | Expert: every setting in four tabs, as a slider and an exact number |
| `components/Bench.tsx` | Expert: live spectrum, brightness graph and calculated values |
| `components/MaterialPanel.tsx` | Material list and brush for Fix areas |
| `components/SpectrumChart.tsx` | Reflectance chart, drawn as SVG |
| `components/Explorer.tsx` | Live demo on Behind the scenes |
| `components/Measure.tsx` | Consent banner, and the two measuring scripts after a yes |
| `components/HistoryAsk.tsx` | Asks once whether to keep a history |
| `components/HistoryView.tsx` | History and usage page |
| `components/HomeGuide.tsx` | Explanations under the simulator |
| `components/SiteHeader.tsx` | Navigation and mobile menu |
| `components/SiteFooter.tsx` | Links and copyright |
| `components/site.tsx` | Navigation lists and the logo |
| `components/Sources.tsx` | Source list and the last-updated line |
| `components/JsonLd.tsx` | Structured data |

## Library

| File | Role |
| --- | --- |
| `lib/nir/optics.ts` | Light, filter and sensor curves; blood, water and silicon absorption |
| `lib/nir/materials.ts` | Reflectance spectra: `fam` for families of spectra, `kmTail` for dyes and pigments |
| `lib/nir/analyse.ts` | Splits the photo into areas, scores materials, builds the edge-aware map |
| `lib/nir/render.ts` | Lookup tables, then lens, exposure, noise and tone |
| `lib/nir/filters.ts` | Box and Gaussian blurs |
| `lib/nir/math.ts` | Wavelength grid and small helpers |
| `lib/nir/types.ts` | Shared types |
| `lib/nir/index.ts` | What the rest of the app may import from the engine |
| `lib/pipeline.ts` | Connects the engine to image data and caches lookup tables |
| `lib/presets.ts` | The four looks, and safe reading of saved settings |
| `lib/knobs.ts` | Name, range, unit and explanation of every number, shared by Simple and Expert |
| `lib/measure.ts` | Brightness spread and calculated values for Expert |
| `lib/image.ts` | Loading, scaling, thumbnails and downloads |
| `lib/export.ts` | Full-size rendering and file names |
| `lib/zip.ts` | ZIP writer |
| `lib/history.ts` | History, usage counts and the visitor's choice |
| `lib/site.ts` | Owner, dates (shown as month and year), page titles, descriptions and structured data |
| `lib/faq.ts` | Questions and answers, shared by the pages, structured data and `llms.txt` |
| `lib/sources.ts` | Outside links, and the GitHub issues page as the contact. The only file that may hold them |
| `lib/csp.ts` | Security policy and headers: the page may only talk to its own site |
| `lib/consent.ts` | The visitor's answer about measuring |

The engine in `lib/nir` has no browser code, so it runs in Node for tests. Spectra are arrays of 66 values, from 400 to
1,050 nm in 10 nm steps. Noise uses a fixed seed, so the same photo and settings always give the same picture.

## What is stored in the browser

| Key | Content | When |
| --- | --- | --- |
| `nir-camera` | Look and camera settings | When the visitor changes one |
| `nir-mode` | Simple or Expert | When the visitor switches |
| `nir-export` | Saving options | When the visitor changes one |
| `nir-history-choice` | Yes or no | When the visitor answers |
| `nir-history` | Up to 60 small previews with settings | Only after a yes |
| `nir-usage` | Usage counts | Only after a yes |
| `nir-measure` | Yes or no to counting visits | When the visitor answers |

Vercel's measuring scripts store nothing.

## Scripts

| File | Role |
| --- | --- |
| `scripts/sync.mjs` | Keeps docs, tests, SEO and code in step |
| `scripts/install-hooks.mjs` | Turns on the check before each commit |
| `scripts/build-vercel.mjs` | What Vercel runs: checks the settings, runs the quick checks, builds, then checks the result |
| `scripts/check-standalone.mjs` | Fails on outside services, keys, workers or extra packages |
| `scripts/check-secrets.mjs` | Fails on secrets, and on packages without a known source and fingerprint |
| `scripts/check-seo.mjs` | Starts the built site and reads every page by address, as a crawler would |
| `scripts/make-images.mjs` | Retakes the app pictures, share image and icons |
| `scripts/sample-scene.py` | Draws the sample scene |
| `scripts/reference-data.py` | Rebuilds the reference curves for the model tests |
| `scripts/model-report.mjs` | Prints the model differences as a table |
| `scripts/clean.mjs` | Clears compiled tests |

## Tests

| Folder | What it covers |
| --- | --- |
| `tests/nir` | The model against published data, and the whole pipeline on made-up scenes |
| `tests/unit` | ZIP files, settings, history consent, colours, hosting, and wording against the real interface |
| `tests/e2e` | The built site in real browsers: every page, screen size, text size and main task |
| `tests/reference` | Reference data and its sources |

## Checking and publishing

| Where | When | What runs |
| --- | --- | --- |
| Your computer | Before each commit | `npm run check:sync` |
| GitHub Actions, `.github/workflows/check.yml` | On pull requests, or by hand. Never on pushes | Every check, and the browser tests in three browsers |
| Vercel, `vercel.json` | On every deployment | `npm run build:vercel`. A failed check leaves the live site as it was |

There is nothing to configure. The build reads `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets by itself, for full links, the
sitemap and link previews. `next.config.ts` sends the security policy from `lib/csp.ts` with every page.
