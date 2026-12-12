# Echofall

Use Node 22.12+ and Google Chrome. Run `npm ci` in a fresh checkout.

- Run `npm run verify` for the fast collision, cover, HUD and production build checks. Run focused suites with `npm test -- controls gamepad` or the full suite with `npm test`. The runner owns its server. Leave other Vite sessions alone.
- For playtesting, benchmarks, film renders and asset generation, see [Local development](README.md#local-development). Edit source files, never generated `dist/` files.
- Keep private recordings, local settings and cluster credentials out of commits, builds and test artifacts.
- In reviews, identify the tested commit or bundle and distinguish scripted results from human play or listening. Use [the scoring rubric](REVIEW.md).
