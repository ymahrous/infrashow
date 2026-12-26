# InfraShow security

## Report a problem

Please [report it privately on GitHub](https://github.com/ymahrous/infrashow/security/advisories/new). Do not open a public issue
for a security hole, and do not include anyone's personal data. The site's `/.well-known/security.txt` points to the same page.

## What there is to attack

InfraShow is a set of static pages. It has no accounts, database, server code, keys or uploads, so many common attacks have no
target. What remains is the browser code, the packages it is built from, the build itself and the hosting account.

## Protections

| Risk | Protection | Checked by |
| --- | --- | --- |
| Code injected through file names, files or stored data | React escapes all text, SVG files are refused, stored values are checked for kind and size | Browser and unit tests |
| Data sent elsewhere | The security policy in `lib/csp.ts` lets the page talk only to its own site | Browser tests |
| The site shown inside another site | `frame-ancestors 'none'` and `X-Frame-Options` | Browser tests |
| Unencrypted visits | `Strict-Transport-Security` for two years | Browser tests |
| Camera, microphone, location and similar | Switched off with `Permissions-Policy` | Browser tests |
| Costly requests | Picture resizing on demand is off in Next.js. Vercel's own version only accepts this site's few pictures, in one size. Only reading pages is allowed | Browser tests |
| Files made to freeze the browser | Limits of 200 MB and 250 million pixels per photo | Code |
| Secrets in the project | Every file is scanned before each commit's tests and deployment, and the full history on pull requests | `npm run test:security` |
| Tampered packages | Exact versions with fingerprints, official registry only, signatures checked on pull requests | `npm run test:security`, GitHub Actions |
| Known holes in packages | `npm audit` on pull requests | GitHub Actions |
| Tampered checks | GitHub Actions are pinned to exact commits and may only read | `.github/workflows/check.yml` |
| Measuring without permission | Nothing loads before a yes, and a no stops it at once | Browser tests |

## Audit, December 2026

| Area | Result |
| --- | --- |
| Database access rules | Not applicable: there is no database |
| Checks on the server | Not applicable: there are no server functions. Anything but reading a page is refused |
| Secrets in code and history | None found in any file or commit, by two separate scanners |
| Packages | No known vulnerabilities. Fixed: 21 lock file entries had no fingerprint |
| Rate limits | No login or interface to protect. Fixed: picture resizing could be used to run up costs. It is closed in Next.js and cut down to one size on Vercel |
| Browser protections | Fixed: stricter security policy, no framing, forced encryption, device features off |
| Input | Fixed: size limits, no SVG, stored values limited to what the controls allow |

## Known limits

- The security policy still allows inline scripts, because the pages are static and Next.js writes its start-up data into them.
  Escaping is therefore the main defence against injected code. Never add HTML from outside to a page.
- Tests show that known attacks fail. They cannot prove that no other weakness exists.
- The hosting, domain and GitHub accounts are outside this project. Protect each with two-step sign-in.

## Check again

```sh
npm run test:security -- --history
npm audit && npm audit signatures
npm run sync
```
