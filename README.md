# StockKart Customer Portal (guest ordering app)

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

## Page layout

One page, built like the StockKart shop app on a phone (`AppShell` and the cafe Sell screen):

- **Sidebar** (`MenuSidebar`): search, bestsellers and every menu section with its dish count. A
  fixed column on a wide screen. At 768px and below it is a drawer: the floating Menu pill or a
  swipe from the left edge opens it, the backdrop or a swipe left closes it (`useSidebarSwipe`,
  copied from the shop app's shell).
- **Menu tab**: All / Veg / Non-veg and dish tiles by section (`MenuItemCard`). Tap a tile to open the
  dish (`DishSheet`: photo, description, portions, extras); its + adds a plain dish straight away.
  A photo shows only when the menu's `photoUrl` has one and it loads.
- **Order tab** (`OrderTab`): what is picked, Dine in or Take away (Dine in again
  after each order), name and phone, Place order, and the orders already
  placed with their status. Each line's amount is the API's quote for that line; there is no cart
  total before the order is placed because the API has no endpoint for one.

Page styles are the `guest-*` classes in `app/styles.css`, on the ui-kit tokens only.

## Dish extras

A dish with `extraGroupIds` (groups listed once in the menu's `extraGroups`) or more than one portion
is always added from its sheet (`DishSheet`). The choices ride in the line's ref
(`menu:<id>@<portion>~<group>=<option>~...`, sorted by group then option in plain code-unit order,
`menuRef` in `src/guest/lib/menuChoices.ts`, same rule as the API's `MenuChoices`). The "Add item ₹X"
total is the API's `POST /api/public/cafe/t/{qrToken}/quote` answer, asked 250 ms after the guest stops
changing the choice; while it loads or if it fails the button shows no number and still adds.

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
