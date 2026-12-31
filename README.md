# Threads — a boutique storefront and shop workspace

A full-stack demo e-commerce site for clothing: **React** (Vite, Tailwind) on the front, **Node + Express** with a built-in **SQLite** database on the back. Everything runs on your own machine. There is nothing to sign up for and no paid service to connect.

Threads also gives a small boutique one workspace for **online and counter inventory, size exchanges and returns, and click-and-collect reservations**. Cash payments and refunds are recorded by staff; card payments and carriers are not connected.

![Threads home page](docs/screenshots/home-desktop.jpg)

The design follows Dribbble fashion e-commerce references: warm cream paper, near-black ink, one terracotta accent, large serif headings with italic highlights, rounded cards and real product photos. It is responsive from a 360px phone up to a wide desktop.

## Contents

- [Screenshots](#screenshots)
- [What you can do](#what-you-can-do)
- [Run it](#run-it)
- [How it works](#how-it-works)
- [Project layout](#project-layout)
- [API](#api)
- [The catalog and photos](#the-catalog-and-photos)
- [Design notes](#design-notes)
- [Limits of the demo](#limits-of-the-demo)

## Screenshots

### Desktop

| Home: "See what's new" slider | Shop, filtered to Women |
| --- | --- |
| ![Slider](docs/screenshots/home-slider.jpg) | ![Shop](docs/screenshots/shop-desktop.jpg) |

| Product page with colour and size pickers | Bag with free-shipping progress |
| --- | --- |
| ![Product](docs/screenshots/product-desktop.jpg) | ![Bag](docs/screenshots/bag-desktop.jpg) |

### Phone

| Home | Menu | Shop | Product |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/home-phone.jpg) | ![Menu](docs/screenshots/menu-phone.jpg) | ![Shop](docs/screenshots/shop-phone.jpg) | ![Product](docs/screenshots/product-phone.jpg) |

## What you can do

**Browse**
- Three departments (Women, Men, Accessories) and a filter by garment type, such as jeans, hoodies or dresses, with a count next to each.
- Free-text search over name, type, department and description.
- Choose a size, colour, or both to see pieces with a matching variant in stock. Open a result to preselect its available size and colour. The shop updates those results as inventory changes.
- Sort by featured, top rated, price (either way) or name. Filters live in the URL, so a filtered page can be shared or bookmarked.
- A "See what's new" slider that works by touch swipe, trackpad or the arrow buttons.

**Pick the right piece**
- Every product has colour swatches and a size picker. Stock is counted **per size and colour**, so a size that is sold out in one colour is crossed out for that colour only.
- Products with a single size, such as caps and scarves, pick it for you.
- Low stock is flagged once 5 or fewer are left ("Only 3 left in Cream, M").

**Buy**
- The bag is saved in the browser, with a progress bar toward free shipping (free over $100, otherwise a flat $6.99).
- Create an account or sign in, check out with a shipping address, and see the order afterwards with a confirmation banner.
- Retry checkout safely after a connection failure, including after reloading the page: the same bag and address return the original order instead of taking stock twice.
- "My orders" lists past orders with their items, totals and shipping address.
- Cancel your own paid or processing order from its detail page, with a confirmation before releasing the items. Shipped and delivered orders cannot be cancelled.
- Request a partial return or a different size/colour from a completed order. Staff approve exchanges, reserve replacement stock, inspect returned items, and record refunds or replacement handover. See [the boutique workflow guide](docs/BOUTIQUE_WORKFLOWS.md).
- Choose **Collect in store** at checkout, reserve your items without a shipping fee, follow their ready status in My orders, and pay cash when collecting. You can cancel an unpaid hold; uncollected reservations expire automatically.

**Run the shop (admin)**

Everything on the storefront is controlled from `/admin`, which only accounts with the **admin** role can open:

- **Dashboard:** revenue, orders to fulfil, low-stock variants, recent orders and best sellers.
- **Products:** add, edit, hide or delete products; set price, rating, featured flag, photo (upload a JPEG, PNG or WebP) and a stock number for every colour and size. Hidden products disappear from the shop but keep their order history.
- **Orders:** every customer's order, with legal next statuses offered by the server. Fulfillment progresses from paid to processing to shipped to delivered. Paid or processing orders may be cancelled, restoring stock once. A cancelled order can only reopen as paid, and only if every item is available.
- **Customers:** see who has signed up and what they have spent, promote someone to admin or demote them.
- **Returns & exchanges:** open a case from a receipt, approve or reject requests, inspect each returned line, and keep damaged items out of sellable stock. Completed item refunds reduce dashboard revenue and customer spend; shipping is excluded.
- **Counter sales:** find a product and its size/colour, record cash received, and save a receipt with change due. Counter and online purchases consume the same inventory; open storefront pages receive stock updates automatically. Counter receipts can be returned through the same inspection workflow.
- **Click & collect:** prepare reservations, mark them ready, and record cash and collection together. Pickup address, instructions, availability and the default 24-hour hold are editable in Site settings. Unpaid reservations are excluded from revenue.
- **Categories:** rename, reorder, describe and add pictures for the shop sections. They drive the menu, the footer, the shop filters and the home page tiles.
- **Site settings:** the announcement bar, home page hero and banner copy, the highlights strip, the footer note, free-shipping threshold, flat shipping rate and the per-item quantity limit. The server uses the same shipping and quantity rules when it takes an order.

## Run it

You need **Node 22.13 or newer**, because the database is Node's built-in `node:sqlite`. Nothing else has to be installed.

```powershell
# terminal 1: the API on http://localhost:4000
cd backend
npm install
npm run dev

# terminal 2: the site on http://localhost:5173
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Start the API first. The site sends every `/api` request to port 4000 through Vite's proxy, so the pages show a "could not reach the server" message if the API is not running.

The first start creates `backend/data/threads.db` and fills it with the catalog. After that:

| Command (in `backend`) | What it does |
| --- | --- |
| `npm run dev` | Start the API and restart it when a file changes |
| `npm start` | Start the API once |
| `npm run seed` | Wipe and reseed the catalog. It refuses if any order exists, so it can never leave an order pointing at a deleted product. Delete `data/threads.db` to start completely fresh |

| Command (in `frontend`) | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `frontend/dist` |
| `npm run preview` | Serve that build locally to check it |

Optional settings, as environment variables: `PORT` (API port, default 4000), `CORS_ORIGIN` (comma-separated allowed origins, default `http://localhost:5173`) and `JWT_SECRET` (see below).

### Verification

```powershell
cd backend
npm ci
npm test

cd ../frontend
npm ci
npx playwright install chromium
npm run build
npm run test:e2e
```

The API suite has **58 tests** against real HTTP requests and SQLite, including exact variant filters, stock rollback, competing online/counter/pickup purchases, receipt retries, revoked staff access, inventory notifications, returns, inspection, refunds, exact-deadline expiry, pickup recovery from a new server process, and responsive photo delivery. The **24 Chromium browser tests** cover desktop and emulated phone viewports, including shared shop filters after a counter sellout, returns/exchanges, pickup lost-response recovery, collection/payment across separate customer/staff browser sessions, configurable pickup policy, cancellation, and responsive photo loading and replacement.

Tests create temporary databases and use dedicated ports **4400** (API) and **5417** (site); they do not open the shop's database or reuse running servers. CI runs the API suite on Windows and Ubuntu, plus the production build and browser workflows on Ubuntu.

## How it works

```
Browser (React)  ──/api──▶  Vite proxy  ──▶  Express API  ──▶  SQLite (backend/data/threads.db)
```

**Products and variants.** A product is one design (a hoodie). A *variant* is one size in one colour of it. The catalog has 75 products, and stock is stored on the variant. The product list API returns each product together with its variants, so the page can show which sizes are available without a second request.

**Prices are never trusted from the browser.** When you check out, the browser sends only variant ids and quantities. The server looks up the real price, checks stock, and works out shipping itself. The whole order runs inside one database transaction: if any line fails (out of stock, unknown item), nothing is written and no stock is taken. Quantities are limited to 1 to 10 per item.

**Each order line is a snapshot.** Name, colour, size and price are copied onto the order line when it is placed. Changing a price or renaming a product later does not rewrite old orders.

**Checkout retries.** The storefront sends an `Idempotency-Key` header. The server saves the key and a normalized request digest in the same transaction as the order and stock changes. Repeating the key with the same items and address returns that order (`200`); different content returns `409`. Keys belong to one customer, survive API restarts, and do not create a new purchase when stock or shop settings subsequently change. Calls without a key remain supported but cannot deduplicate retries. The browser saves only the key and a digest, never the address, for retry recovery.

**Cancellation and fulfillment.** Customer and admin changes use the same transactional status rules. Repeating a cancellation does not restock twice. Competing dispatch and cancellation requests leave one legal outcome. Shipped and delivered orders cannot be cancelled or moved backwards. Reopening a cancelled order takes every item's stock together or rolls back everything; a customer cannot reopen orders. Old checkout retries return a cancelled order as cancelled.

**Accounts.** Passwords are hashed with scrypt and a random salt, and compared in constant time. A sign-in returns a JWT valid for 7 days. A wrong email and a wrong password give the same message, so the form cannot be used to find out which emails have accounts. Sign-in and sign-up are limited to 30 attempts per 15 minutes per address.

**The JWT signing key** comes from the `JWT_SECRET` environment variable if set. Otherwise one is generated on first run and saved in `backend/data/jwt.secret`. That file and the database are git-ignored.

### Order-history load

Run `npm run load:order-history` from `backend` to start a disposable loopback
server with 25,000 archive orders and 80 orders for the requesting customer.
Four clients make 32 requests and verify the customer’s items and newest-first
order. Across three local runs on each revision, median p95 went from 189.55 ms
to 53.53 ms and median throughput from 25.4 to 93.7 requests/second.

SQLite now looks up each order’s lines by `order_id` and uses the customer and
sales channel index for newest-first histories. The query plan uses both indexes
and avoids a temporary sort. The indexes are created when an existing database
opens.

## Project layout

```
backend/
  src/
    index.js          Catalog/admin bootstrap, API listener and pickup expiry worker
    app.js            Express app, routers and error handler
    db.js             SQLite schema (users, products, variants, orders, order_items) and a transaction helper
    seed.js           The 25 products, their colours, sizes and stock
    auth.js           JWT signing and the sign-in-required middleware
    http.js           HttpError, the rate limiter and input checks
    returns.js        Return/exchange policy, replacement holds and inspection
    pickup.js         Persisted hold expiry and cash-at-collection rules
    orderItems.js     Shared server-priced inventory writes
    orderView.js      Order/receipt snapshots and return eligibility
    routes/           products.js, auth.js, orders.js
frontend/
  public/images/products/   One photo per product, named by its slug
  src/
    App.jsx, main.jsx       Routes and providers
    api.js                  Small fetch wrapper for the API
    context/                AuthContext (user + token) and CartContext (the bag)
    components/             Header, Footer, ProductCard, ProductImage, GarmentDrawing,
                            Slider, Reveal, Stars, Status, useAsync
    pages/                  Home, Shop, ProductPage, CartPage, Checkout, Orders,
                            OrderDetail, AuthPage
    styles.css              Tailwind layers and the shared component classes
docs/screenshots/           The images in this README
```

### Signing in as admin

The first time the API starts with no admin account it creates `admin@threads.local` with a random password and prints it once in the terminal. To choose your own, set these before starting the API (it creates the account, or promotes it if the email is already registered):

```powershell
$env:ADMIN_EMAIL = "you@example.com"
$env:ADMIN_PASSWORD = "a-long-password"
npm run dev
```

Signing in as an admin takes you to `/admin`. More admins can be made from the Customers page.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/products` | Supports `category`, `type`, `q`, `sort` (`featured`, `rating`, `price-asc`, `price-desc`, `name`), and `featured=1`. When supplied, `size` and `color` must match the same in-stock variant. Each product includes its `variants`. |
| GET | `/api/products/meta` | Types per department with counts, plus size and colour options for visible products |
| GET | `/api/products/:slug` | One product plus up to 4 `related` products |
| GET | `/api/inventory/events` | Public server-sent events contain only an inventory version; connected pages refetch public product data |
| POST | `/api/auth/register` | `{ name, email, password }` (password at least 8 characters). Returns `{ token, user }` |
| POST | `/api/auth/login` | `{ email, password }`. Returns `{ token, user }` |
| GET | `/api/auth/me` | Needs `Authorization: Bearer <token>` |
| GET | `/api/orders` | Your orders, newest first. Needs a token |
| GET | `/api/orders/:id` | One of your orders (anyone else's gives 404) |
| POST | `/api/orders/:id/cancel` | Cancel your own paid or processing order; repeated cancellation succeeds without another stock change. Returns `404` for another customer's order and `409` after dispatch |
| POST | `/api/orders/:id/returns` | `{ kind: "return" or "exchange", reason, items: [{ orderItemId, qty, replacementVariantId? }] }`; optional `Idempotency-Key`. Only completed purchases within the return window qualify |
| POST | `/api/returns/:id/cancel` | Withdraw your own open case and release any approved exchange hold |
| POST | `/api/orders` | Shipping: `{ items, shipping: { name, address, city, zip } }`. Pickup: `{ items, fulfillment: "pickup", pickup: { name, contact } }`. Optional `Idempotency-Key` header (16–128 letters, digits, `_` or `-`): `201` new, `200` matching replay, `409` changed content or insufficient stock |

**Storefront settings**

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/site` | Categories, site settings and the hero and banner products. Public |

**Admin** (every route needs an admin token; a customer gets 403, no token gets 401). The role is read from the database on each request, so demoting an admin takes effect at once.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/admin/stats` | Dashboard numbers |
| GET, POST | `/api/admin/products` | List all (including hidden), create with variants |
| GET, PUT, PATCH, DELETE | `/api/admin/products/:id` | PUT replaces fields and variants; PATCH toggles `active` / `featured`; DELETE is refused (409) if past orders use the product |
| GET | `/api/admin/orders?status=` | All orders with customer and items |
| PATCH | `/api/admin/orders/:id` | `{ status }`; only the returned `allowedStatuses` are accepted. Cancellation restocks; reopening as paid checks and takes stock atomically |
| GET, POST | `/api/admin/returns` | List/filter cases by `?status=`; POST opens a case from an `orderId` and the same return payload |
| POST | `/api/admin/returns/:id/actions` | `{ action: "approve", "reject" or "complete", inspections?: [{ itemId, restock }], confirmRefund? }`; completion requires every inspection and explicit refund acknowledgement |
| GET, POST | `/api/admin/counter-sales` | Recent cash receipts; POST takes `{ items, customerName?, cashReceivedCents, expectedTotalCents }` and requires `Idempotency-Key`. No shipping fee; stale totals are rejected |
| GET | `/api/admin/counter-sales/:id` | Staff-only saved counter receipt |
| GET | `/api/admin/pickups?status=` | Pickup queue, with saved deadlines, location/contact and payment state |
| POST | `/api/admin/pickups/:id/collect` | `{ cashReceivedCents }`; only a ready, unexpired pickup can become collected/paid. Repeating the same cash record is safe |
| GET | `/api/admin/users` | Customers with order counts and spend |
| PATCH, DELETE | `/api/admin/users/:id` | `{ role }`; you cannot demote yourself or the last admin |
| GET, POST, PUT, DELETE | `/api/admin/categories[/:key]` | A category with products cannot be deleted |
| GET, PUT | `/api/admin/settings` | Unknown keys are rejected |
| POST | `/api/admin/uploads` | Raw image bytes with an `image/jpeg`, `image/png` or `image/webp` content type, up to 5 MB. The file header is checked. Returns `{ url }` |

Uploaded photos are stored in `backend/data/uploads/` and served from `/api/uploads/`. Responsive WebP versions are available under `/api/uploads/responsive-v1/<filename>/<width>.webp`. The API generates them on demand and caches the files in `backend/data/upload-variants/`. The originals are sufficient for a backup.

Errors come back as `{ "error": "message" }` with a matching status code.

## The catalog and photos

75 products: 30 for women, 26 for men and 19 accessories, from t-shirts and hoodies to jeans, dresses, knitwear, jackets, caps, bags and scarves. The first 25 are the launch range (`backend/src/seedData.js`) and the other 50 were added as a second batch (`backend/src/seedBatch2.js`). Each batch is applied once per database and recorded, so a product you delete in the admin does not come back when the API restarts.

- **Photos.** 20 of the launch products have a photo in `frontend/public/images/products/<slug>.jpg`, from [Unsplash](https://unsplash.com) (free to use under the Unsplash licence). Some are close matches rather than exact: the trench coat is a blue coat, the cropped hoodie is a yellow set, the tote is a wicker bag and the sweater is a crochet poncho. Each product stores the URL of its photo, so the simplest way to change one is to upload a new one in the product editor. The 50 newer products have no photo yet and show the drawn garment until you add one.
- Threads offers multiple WebP sizes for bundled and uploaded images. The home hero, first shop photo and product detail photo get high fetch priority. The browser loads other photos as they approach the viewport. When a responsive version fails, Threads retries the original photo and falls back to the drawn garment if that also fails.
- After changing a bundled photo, run `npm run prepare:photos` from `backend` and commit the updated manifest and WebP assets. Vite serves the versioned assets with a one-year immutable cache. Set the same cache policy for `/images/responsive/` when serving the build from another static host.
- **Fallback drawings.** A product with no photo shows a garment drawn as an SVG in the chosen colour (`GarmentDrawing.jsx`), lit and textured so it reads as cloth. Any product without a photo uses it, which today is the 50 new products and five of the launch ones. Upload a photo in the admin and it replaces the drawing.
- **Colour swatches and photos.** A photo shows one fixed colour, so choosing a different swatch does not recolour it. The swatch still chooses the right colour and size for your bag, and the product page says the photo is for illustration.

## Design notes

- **Type:** Instrument Serif for headings (with an italic accent word) and Instrument Sans for text. Both are bundled through `@fontsource`, so the site makes no third-party font requests.
- **Colour:** a cream-to-ink scale (`brand`) and one terracotta (`accent`), defined in `frontend/tailwind.config.js`. Change those two objects to re-theme the whole site.
- **Responsive:** one page width and gutter everywhere. The header shows links and search on a laptop, drops search on a tablet and turns into a menu button on a phone. Product pages stack on a phone and become two columns with a pinned photo from tablet up. Shop filters scroll sideways on a phone instead of wrapping. Colour dots are 16px to look at but 32px to tap.
- **Motion:** gentle fade-ins and a scroll reveal, switched off for anyone whose system asks for reduced motion.

## Limits of the demo

- **Online payments are a stand-in.** Shipping orders are marked `paid` immediately. Counter sales record cash handled by staff; Threads does not process cards or issue electronic refunds.
- **No email.** The "stay in the loop" box on the home page stores nothing, and there are no order emails.
- **Shipping is one flat rule:** a free-over amount and a flat rate, both editable in the admin. There are no zones or carriers.
- **Admin has no audit log or per-staff permissions.** Every admin can do everything.
- **Uploads live on the API's disk** in `backend/data/uploads/`, so back that folder up with the database.
- **One database file on one machine.** It is fine for a demo, not for running a real shop.
