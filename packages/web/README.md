# @commutelive/web

This package is the main frontend of [Commute.live](https://commute.live), which provides a user-friendly interface to view vehicles on one or more public transport routes.

Deployed on Cloudflare Workers static assets. CI also deploys the same build to GitHub Pages as a backup. See [`wrangler.jsonc`](./wrangler.jsonc).

To send traffic back to GitHub Pages, delete the `commute.live/*` Worker route in the Cloudflare dashboard, then remove it from `wrangler.jsonc` so the next deploy doesn't add it back.

The deploy needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets in the `github-pages` environment. The token needs the Workers Scripts: Edit permission on the account, and Workers Routes: Edit on `commute.live`.

## Environmental variables

See the [example `.env`](./example.env) file. A default value of ⭐ indicates that the variable is required.

| Name                          | Description                                                                                           | Type      | Default       |
| :---------------------------- | :---------------------------------------------------------------------------------------------------- | :-------- | :------------ |
| `API_URL`                     | Base URL for the [Commute.live backend](../backend/).                                                 | string    | ⭐            |
| `WS_URL`                      | WebSocket connection URL for the [Commute.live backend](../backend/).                                 | string    | ⭐            |
| `PWA_BASE_URL`                | URL that this webpage will be hosted at.                                                              | string    | ⭐            |
| `GMAPS_KEY`                   | API key for [Google Maps](https://developers.google.com/maps/documentation/javascript/get-api-key).   | string    | ⭐            |
| `LINK_GITHUB`                 | Link to the main Commute.live GitHub repository.                                                      | string    | ⭐            |
| `LINK_GITHUB_CLIENT`          | Link to the website section of Commute.live GitHub repository.                                        | string    | ⭐            |
| `LINK_GITHUB_SERVER`          | Link to the backend section of Commute.live GitHub repository.                                        | string    | ⭐            |
| `POSTHOG_HOST`                | [PostHog](https://posthog.com/) API host, e.g. `https://us.i.posthog.com`. Analytics is off when unset. | string    | undefined     |
| `POSTHOG_KEY`                 | PostHog project API key. Analytics is off when unset.                                                 | string    | undefined     |
| `WEB_SENTRY_DSN`              | [Sentry](https://sentry.io/) DSN for reporting errors. Errors are not reported when unset.            | string    | undefined     |
| `SENTRY_AUTH_TOKEN`           | Sentry auth token used by production builds to create the release and upload source maps. Skipped when unset. | string    | undefined     |
| `SENTRY_ORG`                  | Sentry organization slug, needed with `SENTRY_AUTH_TOKEN`.                                            | string    | undefined     |
| `SENTRY_PROJECT`              | Sentry project slug, needed with `SENTRY_AUTH_TOKEN`.                                                 | string    | undefined     |
