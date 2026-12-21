# StockKart Customer Connect (guest ordering app)

The public, no-login web app for cafe guests: they scan the QR code on a table, see the menu and
order from their phone. It was split out of `inventory-platform` (the cafe plugin's guest page) so it
can ship and be hosted on its own domain, like `admin-portal`.

It is a static single-page app: React 19, React Router 7 (framework mode, `ssr: false`), Vite,
TanStack Query and Vitest. It talks only to the API's public endpoints (`/api/public/cafe/**`).

## Routes

| Path          | Page                                                                |
| ------------- | ------------------------------------------------------------------- |
| `/t/:qrToken` | The guest page a table's QR code opens (menu, order, pay, re-order) |
| `/`           | "Scan the QR code on your table" note                               |

There is no sign-in. Money is never computed here: every amount comes from the API.

## Environment variables

| Variable         | Purpose                                                                        |
| ---------------- | ------------------------------------------------------------------------------ |
| `VITE_API_URL`   | API base including `/api/v1`. Defaults to `http://localhost:8080/api/v1`.      |
| `VITE_BUILD_SHA` | Commit shown in `<meta name="build-sha">`. Defaults to `local`. Set by deploy. |

The API must allow this app's origin on the public cafe paths: set the API's `CAFE_GUEST_URL` to
the site origin (for local development, `http://localhost:4600`).

## Commands

```sh
pnpm install        # install dependencies
pnpm dev            # dev server on http://localhost:4600
pnpm typecheck      # react-router typegen + tsc
pnpm lint           # eslint
pnpm test           # vitest (once)
pnpm build          # production build into build/client
```

## Layout

- `app/`: root layout and route table.
- `src/guest/`: the guest page, its API client, storage helper and types.
- `src/shared/`: copies of the few `inventory-platform` packages this app uses (`ui-kit`, `query`,
  `shell` theme provider, `contracts` API envelope). Import names are kept so files stay comparable
  with their source. Fixes to a copied file belong in both repos.

## Moving the guest page out of inventory-platform

Not done yet. When this repo is live, delete the guest page from `inventory-platform`
(`plugins/cafe`: `TableOrderPage`, `cafe-guest.api`, `guestStorage`, `types/guest`, the `t/:qrToken`
route in `plugins/registry/src/public-routes.ts`) and serve `order.stockkart.co.in` from this app.
