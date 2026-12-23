# Infrashow

Near-infrared camera simulator.

Turns an ordinary colour photo into a physically simulated near-infrared photo.
Everything runs in the page: there are no API keys, environment variables, server
routes, databases, background workers or outside services. Photos never leave the browser.

- Open one photo or up to 60, compare input and output for each, and save one or all as a ZIP
- History and usage counts, kept in local storage
- A Behind the scenes page that explains the model and its limits

## Run it

Needs Node.js 22.6 or newer.

```
npm install
npm run dev        # development, http://localhost:3000
```

For production:

```
npm run build
npm start
```

## Where things are

| Path | What it does |
| --- | --- |
| `lib/nir/optics.ts` | Light sources, filter, sensor sensitivity, blood and water absorption |
| `lib/nir/materials.ts` | Reflectance spectrum of each material |
| `lib/nir/analyse.ts` | Splits the photo into areas and guesses materials |
| `lib/nir/render.ts` | Spectrum to signal, then lens, noise and tone |
| `lib/presets.ts` | The four camera presets |
| `lib/pipeline.ts`, `lib/image.ts` | Connects the engine to canvas, loading and saving |
| `lib/export.ts`, `lib/zip.ts` | Full-size rendering and the ZIP writer |
| `lib/history.ts` | History and usage counts in local storage |
| `components/Workspace.tsx` | Open photos, settings and the background queue |
| `app/`, `components/` | Pages and interface |

To add a camera, add an entry to `PRESETS`. To add a material, add it to `MATS` and give
it a spectrum in `fam`, `kmTail` or `curve`.

## Tests

```
npm test                                  # types, standalone check, NIR model, unit tests
npm run build:site                        # static site in out/
npx playwright install && npm run test:e2e   # browser tests on out/
```

## GitHub Actions

`.github/workflows/check-and-publish.yml` runs on every pull request and every push to `main`:

1. **Code and dependencies**: types, no outside services, known vulnerabilities, unit tests
2. **NIR model against reference data**: differences appear in a table on the run page
3. **Build the site**
4. **Browser tests**: that build in Chromium, Firefox and WebKit, plus the server version in Chromium
5. **Publish**: the tested files go to GitHub Pages, only from `main` and only if 1 to 4 pass

Publishing is off at first. To turn it on, in the repository settings:

- **Pages**: set Source to "GitHub Actions"
- **Secrets and variables, Actions, Variables**: add `PUBLISH_PAGES` with the value `true`
- With a custom domain, also add `SITE_BASE_PATH` with the value `/`

To stop unchecked merges, protect `main` and require "All checks passed".

## Limits

A colour photo holds no infrared data, so the result is an estimate based on the material
map, not a measurement. Parts of the model are tested against
published reference data (`tests/reference/SOURCES.md`), but whole results have not been checked
against real NIR photos. Batches run one photo
at a time in the page itself, so the page can pause briefly while a large photo renders.
