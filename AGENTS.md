# InfraShow: guide for coding agents

InfraShow is a Next.js app that turns colour photos into simulated near-infrared photos, entirely in the browser.
Read [CONSTITUTION.md](CONSTITUTION.md) first: its articles outrank everything here. [ARCHITECTURE.md](ARCHITECTURE.md) shows
where things are, and [README.md](README.md) what the app does.

## The rule after every change

After **any** change to the code, in the same piece of work:

1. **Tests:** add or update the tests that cover it.
2. **SEO, AEO and GEO:** update titles and descriptions in `lib/site.ts`, answers in `lib/faq.ts`, and the affected page text.
   Structured data, the sitemap and `llms.txt` follow from those.
3. **Documents:** update every document that describes what changed: `README.md`, `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`
   and, with the owner's approval, `CONSTITUTION.md`. Update the privacy policy and terms if data, storage, hosting or
   ownership changed.
4. **Pictures:** if the interface looks different, run `npm run build`, `npm run images`, then build again.
5. **Prove it:** run `npm run sync`. It moves the page dates, runs every check and test, and records the result in `sync.json`.
   Commit that file with the change.

`npm run check:sync` runs before each commit, on pull requests and before every deployment, and fails if any of this was
skipped. A pull request that changes `app`, `components` or `lib` must also change a test and a document. If nothing needs updating, say why in a commit
message line: `Sync-Reviewed: <reason>`. Never edit `sync.json` by hand or bypass the hook.

## Commands

```sh
npm install          # also turns on the check before each commit
npm run dev          # http://localhost:3000
npm run sync         # after any change; add "-- --no-browser" if browsers are not installed
npm test             # quick checks: in step, types, standalone, model, unit
npm run test:nir     # after any change in lib/nir
npm run test:unit
npm run test:standalone
npm run test:security  # secrets and package sources; add "-- --history" for every commit
npm run build        # needed before the next three
npm run test:seo
npm run test:e2e     # real browsers; first run npx playwright install
npm run images       # retakes the app pictures
npm run build:vercel # what Vercel runs: quick checks, build, search checks
```

`npm run sync -- --browser=chromium` limits the browser tests to one browser; `sync.json` records which ones ran.

## Rules that must hold

- **Only the leaves with `fit: true`** in `tests/reference/surfaces.json` may be used for tuning the model.
- **Keep the `nir-` prefix** of the storage keys. Renaming them would lose people's settings and history.
- **Outside links go in `lib/sources.ts`** and nowhere else.
- **Structured data repeats only what the page shows.**
- **Do not add photos of real people, brands or characters.** The sample scene is drawn by `scripts/sample-scene.py`.

## Traps

- The production security policy blocks `eval` and outside requests. In browser tests, use Playwright's `expect` or
  `expect.poll`, not `waitForFunction`. Traces stay off for the same reason.
- `MATS` is addressed by index. Add new materials at the end.
- Heavy work runs on the main thread. Keep `pause()` between steps so the page can repaint.
- The app reads one environment variable, `VERCEL_PROJECT_PRODUCTION_URL`, which Vercel sets by itself at build time. Do not add
  variables that someone has to configure. `tests/unit/hosting.test.ts` checks this.
- Never read files inside `.next` in a check. Vercel builds with an adapter that names them differently, so ask the running site.
- The way to reach the owner is `ISSUES` in `lib/sources.ts`. Issues are public, so every legal page that links there says so.
- Every page must stay static. A page that needs a server would cost money and could see visitor data.
- `agentRules` and `agentUpgrade` in `next.config.ts` stop the dev server from writing its own agent files. Leave them off.
- The privacy policy describes Vercel as the host. If the site moves, or a Vercel feature that handles visitor data is turned
  on, update that section and `lib/sources.ts` first.
- Web Analytics and Speed Insights may only count visits and loading times. Do not add custom events, user identification or
  cookies without the owner's approval and a change to the privacy policy.
- Both load only through `components/Measure.tsx`, after a yes stored by `lib/consent.ts`. Accept and Decline must look the same.
- Browser tests answer the consent banner with a no before they start. Use `test.use({ fresh: true })` to test the banner itself.
- `Referrer-Policy` is `same-origin`, because Speed Insights needs the site's own address. Other sites still get nothing.

## Security

- [SECURITY.md](SECURITY.md) lists the protections. A change that affects one updates it in the same commit.
- Never put text from a file, address or storage into a page as HTML, and check everything read back from storage.
- Keep `package-lock.json` complete. If fingerprints go missing, rebuild it in an empty folder with
  `npm install --package-lock-only`.
- Do not loosen `lib/csp.ts` without the owner's approval.

## Design

- Colours come only from the tokens at the top of `app/globals.css`. All share one hue, and each has a light and a dark value.
- Text sizes are in `rem`, never `px`, and nothing is below `.875rem`.
- `var(--font)` (Hanken Grotesk) is for everything, with weight 650 and slightly tight spacing for headings and the brand.
  `var(--maths)` (STIX Two Text) is for equations and citations.
- Simple must stay simple: new camera settings go into Expert. Describe each once in `lib/knobs.ts`, with a plain explanation.
- One main button per screen. Put rarely used settings in a closed section, with a line of plain help.
- Every control has a label, keyboard access, visible focus and a target of about 44 px.

## Words

- Plain, short, sentence case, British spelling. Write for someone who has never heard of infrared.
- Answer the question in the first sentence, then explain.
- "Last updated" shows the month and year only, through `monthYear` in `lib/site.ts`. Structured data and the sitemap keep the
  full date, which search engines expect.
- Button names in the guide and answers must match the interface. `tests/unit/content.test.ts` checks this.

## Commits

- Conventional Commits, such as `fix(model): stop pale leaves rendering too bright`. One logical change each.
- No co-author, sign-off or "generated by" lines.
- Do not push, publish or change repository settings unless asked.
