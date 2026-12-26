# InfraShow

@CONSTITUTION.md
@AGENTS.md

## For Claude

- The constitution comes first, then AGENTS.md. Put new rules there, not here.
- After any change to the code, follow "The rule after every change" in AGENTS.md and finish with `npm run sync`. A change
  without it is not done.
- Before you change `lib/nir`, read `tests/reference/SOURCES.md` and run `npm run test:nir` to see the current differences.
- After you change the interface, look at it in a browser at phone and laptop widths, in light and dark.
- When you report results, say what you ran and what you could not check.
