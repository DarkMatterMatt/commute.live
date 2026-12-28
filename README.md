# Commute.live

[![Screenshot of home page](./screenshots/commute.live.png)](https://commute.live)

[Commute.live](https://commute.live) provides real-time tracking for buses, trains and ferries.

## Packages

This monorepo consists of:

- [`@commutelive/backend`](./packages/backend/) is the main backend of Commute.live, which aggregates static and realtime data from multiple sources and exposes it via an API.
- [`@commutelive/backend-docker-manager`](./packages/backend-docker-manager/) is deployed on the server to automatically update the backend with zero downtime.
- [`@commutelive/common`](./packages/common/) contains shared types and functions.
- [`@commutelive/web`](./packages/web/) is the main frontend of Commute.live, which provides a user-friendly interface to view vehicles on one or more public transport routes.

## File names

Name files and folders in lowercase with underscores, such as `state_migration.ts` or `test_helpers/`. Package folders keep their npm package names, and files whose names a tool expects, such as `package-lock.json` or `Dockerfile`, keep those.

## Testing

Use Node 24, run `npm ci`, then run every package's checks from the repo root:

```bash
npx nx run-many -t lint typecheck test
```

The backend generates TypeScript from its `.proto` files, so you need `protoc` on your `PATH`. Tests don't need API keys, a `.env` file, a `cache` folder or network access. CI runs the same checks, plus `build`, on every pull request.

- Lint runs `eslint --fix`, so check `git diff` afterwards. CI fails if lint changed a file.
- Run backend tests through Nx, not bare `jest`, because the status test reads the version npm sets. To run one file: `npx nx run @commutelive/backend:test -- src/datasources/nzl_akl/tests/static.test.ts`.
- `npm ci` warns that some install scripts aren't covered by `allowScripts`. They still run, and one of them builds `better-sqlite3`.

### Conventions

- Put tests in a `tests/` folder beside the code, named `*.test.ts`, with fixtures in `tests/fixtures/`.
- Pass dependencies in instead of mocking modules. Classes take their clock (`now`), API client (`queryApi`), connection factory, database getter and `sleep` as constructor options, and each region's `index.ts` passes the real ones. Don't use `jest.mock` or `jest.unstable_mockModule`. Backend tests run as native ES modules, so import `jest` from `@jest/globals`.
- Web tests run in Vitest with happy-dom, so import `describe`, `it`, `expect` and `vi` from `vitest`, and don't use `vi.mock`. Tests have no `google` global, so code under test uses the `LatLng`, `Point` and `Size` classes in `geometry.ts`, not Google Maps classes.
- Use real data for fixtures: a response captured from the upstream API, trimmed to what the test needs, with the rows you keep unchanged. Say in a comment where it came from and when.
- Fakes never throw. Return an inert value instead, such as an empty array or a 404 response.
- Give fakes the right types instead of casting, and build test data one level per `const`, innermost first.
- In `afterEach`, call `close()` on anything that holds a database or timers, so Jest can exit.

### Visual tests

Screenshot tests in `packages/web/src/ts/tests/visual/` load the built web app in Chromium and compare it with the PNGs in `snapshots/`. API requests are answered from recorded fixtures, and Google's map tiles are swapped for plain tiles labelled with their zoom, x, y and corner coordinates, so a route or marker that moves shows against the labels. Maps loads without an API key, and the tests hide the notice it shows:

```bash
npx nx run @commutelive/web:visual
```

Text is smoothed and spaced differently on each operating system, even in the same font, so the snapshots come from CI, which runs these tests in Playwright's Linux image. When a pull request changes the app's look on purpose, the failed check uploads a `visual-snapshots` artifact: copy its files over `snapshots/` and commit them. The `visual-diffs` artifact shows what changed.

## Acknowledgements

Commute.live is grateful for the data and services provided by the following organisations:

- VCS & CI/CD powered by [GitHub](https://github.com/)
- Cross-platform browser testing powered by [BrowserStack](https://www.browserstack.com/)
- Transit information from [Transport for NSW](https://opendata.transport.nsw.gov.au/) / [CC BY](https://creativecommons.org/licenses/by/4.0/)
- Transit information from [Auckland Transport](https://at.govt.nz/about-us/at-data-sources/) / [CC BY](https://creativecommons.org/licenses/by/4.0/)
- IP geolocation by [DB-IP](https://db-ip.com) / [CC BY](https://creativecommons.org/licenses/by/4.0/)
