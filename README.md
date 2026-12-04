# Kato Store

An open source, WhatsApp-first product catalogue created by **Kato Isa Omoding** for small businesses that need an affordable way to get online. It suits familiar products such as laptops, phones, accessories, and similar goods. Visitors discover products on the site, then contact the business through its own WhatsApp number to ask questions, confirm availability and price, and arrange a purchase. The site does not require a payment gateway or a full ecommerce platform.

The catalogue is a starting point for a conversation, not an automatic checkout. Customers can send a product enquiry, a request list, or a custom sourcing request as a prepared WhatsApp message. They review and send the message themselves; the business continues the conversation in WhatsApp. This keeps the website simple while letting the business use a channel it already manages.

The included listings and prices are illustrative. Confirm availability, specifications, and final pricing before any order. The generated product images are original placeholder artwork and do not depict specific commercial models.

![Kato Store home hero](public/assets/images/generated/hero-electronics.png)

## Features

- Responsive home page and catalogue with category navigation, search, price filters, and sorting
- Light and dark themes with a switch on every page; first visits use light mode and the visitor's choice is saved in the browser
- Kato Isa logo assets in the navigation and favicon set for browsers and home screens
- Product detail pages with image galleries, specifications, and related products
- Request list saved in each visitor's browser
- WhatsApp enquiries for a product, a request list, or a custom sourcing form, sent to the business's own number
- Password protected dashboard to create, edit, and remove products on a VPS
- Read-only Git-managed catalogue mode for Vercel deployments
- Product images from URLs or uploaded JPEG, PNG, and WebP files
- JSON catalogue storage with a local backup before changes

## Stack and structure

The public interface uses HTML, CSS, and vanilla JavaScript. A VPS runs Node.js and Express for the writable dashboard; Multer handles image uploads. Vercel can serve the public pages and catalogue JSON as static files.

| Path | Purpose |
| --- | --- |
| `public/index.html`, `public/shop.html`, `public/product-detail.html` | Home, catalogue, and product pages |
| `public/cart.html`, `public/custom-import.html`, `public/contact.html`, `public/about.html` | Request and information pages |
| `public/store-config.js` | Business name, WhatsApp details, currency, and price filters |
| `public/script.js`, `public/theme.js`, `public/styles.css` | Shared interface, theme selection, and styling |
| `public/admin.html`, `public/admin.js`, `public/admin.css` | Catalogue dashboard or Git-mode instructions |
| `server.js` | Server, API, authentication, and uploads |
| `public/products.json` | Starter and Git-managed catalogue |
| `server-data/products.json` | VPS dashboard catalogue, created from the starter file on first run |
| `public/assets/images/generated/` | Generated product and hero images |
| `public/assets/logo-icon-assets/` | Light and dark logo marks plus favicon and touch icons |

## Run locally

Requires **Node.js 20.6+** and npm.

```sh
npm ci
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env`. Edit `.env` and set:

- `ADMIN_USERNAME`: private dashboard username
- `ADMIN_PASSWORD`: unique password of at least 12 characters
- `SESSION_SECRET`: random secret of at least 32 characters
- `PORT`: optional, defaults to `3000`
- `HOST`: optional; development defaults to localhost
- `TRUST_PROXY`: set to `true` only behind a trusted HTTPS reverse proxy
- `CATALOG_MODE`: optional `git` value for a local read-only preview

Then run:

```sh
npm start
```

Open `http://localhost:3000` and visit `http://localhost:3000/admin.html` for the dashboard. `npm run start:dev` restarts the server when files change.

## Catalogue and API

The starter catalogue has 14 generic product entries in `public/products.json`. Product objects include a name, brand, category slug, price, description, specifications, status, origin, and one or more image paths. The prices use the currency set in `public/store-config.js`. On first VPS startup, the server copies the starter catalogue to `server-data/products.json`. After that, dashboard edits change the private VPS file and keep the previous version in `server-data/products.json.bak`. For Vercel, edit `public/products.json` in Git and redeploy.

- `GET /products.json`: public product list on both VPS and static Vercel deployments
- `GET /api/products`: public API for Express deployments and the VPS dashboard
- `GET /api/catalog-mode`: reports whether dashboard editing is available
- `GET /api/auth/session`: current dashboard session
- `POST /api/auth/login` and `POST /api/auth/logout`: dashboard authentication
- `POST /api/admin/products`: create a product
- `PUT /api/admin/products/:id`: update a product
- `DELETE /api/admin/products/:id`: delete a product

The writable dashboard is intended for one trusted administrator. Sessions use an HTTP-only signed cookie that expires after eight hours. The file based catalogue is intended for a single server instance. On static Vercel, API routes do not exist; `admin.html` explains how to edit the JSON instead.

## WhatsApp enquiries

Edit **`public/store-config.js`** to set your business name, WhatsApp number, display number, currency, and three price filter bands. The example number is **[0705 207 718](https://wa.me/256705207718)**. Set `whatsappNumber` to international digits without `+` or spaces (for example, `256705207718`) and `whatsappDisplay` to the text customers should see. All page links and prepared enquiries use these settings. Replace the logo assets and review the starter copy and product prices for your business too.

The website prepares the message and opens WhatsApp. Product and request-list messages include product links so the business can identify the items. The visitor decides whether to send the message. No WhatsApp Business API account, automated message sending, online payment, or customer account is required. The business handles replies, final pricing, delivery, and payment arrangements directly with the customer.

## Deployment

### VPS or another server with persistent storage (supported now)

1. Clone this repository or upload its files to the server. Install Node.js 20.6+ and run `npm ci` in the project directory.
2. Copy `.env.example` to `.env`. Set a private `ADMIN_USERNAME`, a unique `ADMIN_PASSWORD` of at least 12 characters, and a random `SESSION_SECRET` of at least 32 characters. Keep `.env` out of Git.
3. Keep `server-data/products.json` and `server-data/uploads/` on persistent storage with write access for the Node process. The dashboard saves catalogue changes to the JSON file and uploaded images to the uploads directory. It also accepts direct HTTPS image links. A fresh installation copies `public/products.json` into `server-data/products.json` at first startup.
4. Run `npm start` under a process manager and put the app behind an HTTPS reverse proxy. Set `TRUST_PROXY=true` only when the proxy is trusted and correctly configured.
5. Back up both the catalogue JSON and uploaded images. If upgrading from a version before the catalogue moved into `public/`, back up any edited `server-data/products.json` before pulling and keep that file on the VPS; it is now ignored by Git so later pulls will not replace dashboard edits.

The file-based dashboard is designed for one trusted administrator and one server instance. Uploaded files, local `.env`, backups, the earlier client brief, and original private photos are excluded by `.gitignore`.

### Vercel with a Git-managed catalogue

1. Fork or clone the repository. Set your business details in `public/store-config.js`. Edit `public/products.json` with your products and prices. Each product needs an `image` and `images` array. Use direct, publicly accessible HTTPS image URLs from a host that permits linking, or commit your own images in `public/assets/images/` and use `/assets/images/filename`. Do not use `/uploads/` paths on Vercel.
2. Import the Git repository into Vercel. Set **Root Directory** to `public` and **Framework Preset** to **Other**. No build command, server environment variables, admin credentials, or file storage is needed for this static mode.
3. Deploy. Check the home page, `/products.json`, one product page, and a WhatsApp enquiry. For later catalogue changes, edit the JSON or image URLs in Git and redeploy. The dashboard page shows Git editing instructions and cannot save changes or upload files in this mode.

The storefront requests `/products.json` on both hosts. On a VPS, Express returns the current dashboard catalogue; on Vercel, the same URL serves the committed static JSON. This gives Vercel the catalogue experience without a serverless function. [Vercel's build documentation](https://vercel.com/docs/builds/configure-a-build) describes serving a `public` directory with the **Other** preset. See [issue #1](https://github.com/katoisa256/OpenSourceEcommerceSystem/issues/1) for deployment follow-up and verification.

To preview this mode locally, set `CATALOG_MODE=git` in `.env` and run `npm start`. Remove it to return to the writable dashboard. Git mode intentionally ignores the admin credentials and will not write to the catalogue file.

**Commercial-use note:** Vercel's free Hobby plan is restricted to personal, non-commercial use. A business using Vercel needs a plan and terms that permit commercial use. Check [Vercel's current fair-use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) before choosing it for a shop. This template aims to keep the software and operating requirements small; it cannot make every hosting provider free for commercial use.

## Privacy and starter content

Use HTTPS in production. Set credentials and the session secret through your host's environment settings, not in Git. Catalogue JSON committed to a public repository is public: do not include customer information, private supplier data, or credentials in it. External image links should be stable, publicly accessible, and used with the image host's permission.

The initial catalogue is generic starter content. Replace prices and product details with verified information before operating a real shop. Image generation was performed with the built-in ImageGen tool; the two user supplied screenshots were used as layout references, not copied into the site.

## Image direction

The hero prompt asked for an unbranded laptop, phone, headphones, camera, and speaker on a warm off-white surface with quiet space for the headline. Product image prompts used the same studio lighting and background for individual laptops, phones, headphones, speakers, cameras, consoles, tablets, a lamp, a desktop, and workshop equipment. The layout borrows the first reference's clean editorial presentation and the second reference's category rail and restrained pastel accent.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Do not commit secrets, personal customer details, or private product lists.

## Author and license

Created by **Kato Isa Omoding**. Licensed under the [MIT License](LICENSE).
