# Infrashow: guide for coding agents

Infrashow is a Next.js app that turns colour photos into simulated near-infrared photos, entirely in the
browser. See [README.md](README.md) for what it does. This file covers how to change it safely.

## Commands

```sh
npm install
npm run dev          # http://localhost:3000
npm test             # run before every commit: types, standalone check, model tests, unit tests
npm run test:nir     # after any change in lib/nir
npm run build:site   # static site in out/
npm run test:seo     # after text, page or link changes; checks out/
npm run test:e2e     # after interface changes; tests out/, so run build:site first
```

`TARGET=server npm run test:e2e` tests the Next.js server instead. Run `npm run build` before it.
If only some browsers are installed, add one, such as `npx playwright test --project=chromium`.

## Rules that must hold

1. **Nothing leaves the browser.** No API routes, network calls, keys, workers, trackers or fonts from outside.
   `npm run test:standalone` enforces this for `app/`, `components/` and `lib/`.
2. **Only `next`, `react` and `react-dom` at runtime.** Ask before adding any package.
3. **Never loosen a test limit or edit reference data to make a test pass.** Fix the model, or explain the
   conflict and ask.
4. **Do not tune the model on held-out data.** In `tests/reference/surfaces.json`, only leaves with
   `fit: true` may be used for tuning.
5. **Do not overstate accuracy.** Results are estimates. Whole images have not been checked against real
   NIR photos, and text in the app must not suggest otherwise.
6. **Keep the `nir-` prefix of the local storage keys.** Renaming them would lose people's history and settings.
7. **Use only photos whose licence is known,** and credit them where the licence requires it.

## How the code fits together

```
photo -> readPixels -> analyse -> matte ----------> reflect -> expose -> canvas
                       (materials) (soft map)         ^
                                    system -> buildLuts
```

| File | Role |
| --- | --- |
| `lib/nir/optics.ts` | Light, filter and sensor curves; blood, water and silicon absorption |
| `lib/nir/materials.ts` | Reflectance spectra: `fam` for families of spectra, `kmTail` for dyes and pigments |
| `lib/nir/analyse.ts` | Superpixels, material scores and the edge-aware map |
| `lib/nir/render.ts` | Lookup tables, then lens, exposure, noise and tone |
| `lib/pipeline.ts` | Connects the engine to image data and caches lookup tables |
| `components/Workspace.tsx` | Open photos, shared settings, background queue, saving. Lives in the layout |

- Spectra are arrays of 66 values, from 400 to 1,050 nm in 10 nm steps.
- The engine in `lib/nir` has no DOM code, so it runs in Node for tests. Keep it that way.
- The same photo and settings must always give the same image. Noise uses a fixed seed; do not use `Math.random` there.
- Heavy work runs on the main thread, one photo at a time, with `pause()` between steps so the page can repaint.
- Camera settings are shared by all photos. Material edits belong to one photo.

## Search and AI visibility

- Titles, descriptions and structured data live in `lib/site.ts`, questions and answers in `lib/faq.ts`, and outside links
  in `lib/sources.ts`, the only file that may hold outside addresses.
- For a new public page, add a `PageInfo` to `INDEXED`, use `pageMetadata` and `pageGraph`, and link to it from another page.
- Structured data may only repeat what the page shows. Never add ratings, reviews, awards or users that do not exist.
- Write for readers: answer the question in the first sentence, then explain. Do not write filler for search engines.
- Update `UPDATED` when content changes, and only then.

## Traps

- The production security policy blocks `eval` and outside requests. In browser tests, use Playwright's
  `expect` or `expect.poll`, not `waitForFunction`. Traces stay off for the same reason.
- `MATS` is addressed by index. Add new materials at the end.
- `agentRules` and `agentUpgrade` in `next.config.ts` stop the dev server from writing its own agent files. Leave them off.
- `SITE_EXPORT` and `SITE_BASE_PATH` are set by `scripts/build-site.mjs`. `SITE_URL` is the public address for canonical
  links, previews and the sitemap, and is read at build time. The app needs no other environment variables.
- The site may be served from a subfolder. Use `next/link` for internal links.

## Style

- TypeScript in strict mode. Match the compact style of the surrounding code.
- Interface text: plain, short, sentence case, British spelling.
- Every control needs a label, keyboard access, a visible focus state and a target of about 44 px.
- Layouts must work from 240 to 3,840 px wide, at double text size, and in light and dark themes. The browser tests check this.
- Set text sizes in `rem`, never `px`, and nothing below `.875rem`, so the reader's own text size is respected.
- Fonts live in `app/fonts` and load through `app/fonts.ts`. Use `var(--display)` (Krona One) for headings, the brand and
  fixed figures, `var(--font)` (Atkinson Hyperlegible Next) for everything people read, and `var(--maths)` (STIX Two Text)
  for equations. Numbers that change live use `var(--font)` with `tabular-nums`, because Krona One digits vary in width.
- When you add a font, add its licence file next to it.

## Commits

- Use Conventional Commits: `feat`, `fix`, `test`, `docs`, `build`, `ci` or `chore`, with an optional scope,
  such as `fix(model): stop pale leaves rendering too bright`.
- One logical change per commit, and `npm test` must pass.
- Do not add co-author, sign-off or "generated by" lines.
- Do not push, publish or change repository settings unless asked.
