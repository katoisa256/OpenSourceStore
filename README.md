# Kato Store

An open source, WhatsApp-first product catalogue created by **Kato Isa Omoding** for small businesses that need an affordable way to get online. It suits familiar products such as laptops, phones, accessories, and similar goods. Visitors discover products on the site, then contact the business through its own WhatsApp number to ask questions, confirm availability and price, and arrange a purchase. The site does not require a payment gateway or a full ecommerce platform.

The catalogue is a starting point for a conversation, not an automatic checkout. Customers can send a product enquiry, a request list, or a custom sourcing request as a prepared WhatsApp message. They review and send the message themselves; the business continues the conversation in WhatsApp. This keeps the website simple while letting the business use a channel it already manages.

The included listings and prices are illustrative. Confirm availability, specifications, and final pricing before any order. The generated product images are original placeholder artwork and do not depict specific commercial models.

![Kato Store home hero](assets/images/generated/hero-electronics.png)

## Features

- Responsive home page and catalogue with category navigation, search, price filters, and sorting
- Light and dark themes with a switch on every page; the choice is saved in the browser and defaults to the device setting
- Kato Isa logo assets in the navigation and favicon set for browsers and home screens
- Product detail pages with image galleries, specifications, and related products
- Request list saved in each visitor's browser
- WhatsApp enquiries for a product, a request list, or a custom sourcing form, sent to the business's own number
- Password protected dashboard to create, edit, and remove products
- Product images from URLs or uploaded JPEG, PNG, and WebP files
- JSON catalogue storage with a local backup before changes

## Stack and structure

The public interface uses HTML, CSS, and vanilla JavaScript. Node.js and Express serve the pages and JSON API; Multer handles image uploads.

| Path | Purpose |
| --- | --- |
| `index.html`, `shop.html`, `product-detail.html` | Home, catalogue, and product pages |
| `cart.html`, `custom-import.html`, `contact.html`, `about.html` | Request and information pages |
| `script.js`, `theme.js`, `styles.css` | Shared interface, theme selection, and styling |
| `admin.html`, `admin.js`, `admin.css` | Catalogue dashboard |
| `server.js` | Server, API, authentication, and uploads |
| `server-data/products.json` | Starter catalogue |
| `assets/images/generated/` | Generated product and hero images |
| `assets/logo-icon-assets/` | Light and dark logo marks plus favicon and touch icons |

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

Then run:

```sh
npm start
```

Open `http://localhost:3000` and visit `http://localhost:3000/admin.html` for the dashboard. `npm run start:dev` restarts the server when files change.

## Catalogue and API

The starter catalogue has 14 generic product entries in `server-data/products.json`. Product objects include a name, brand, category slug, price in UGX, description, specifications, status, origin, and one or more image paths. Edit products in the dashboard after signing in; the server writes the JSON file and keeps the previous version in `server-data/products.json.bak`.

- `GET /api/products`: public product list
- `GET /api/auth/session`: current dashboard session
- `POST /api/auth/login` and `POST /api/auth/logout`: dashboard authentication
- `POST /api/admin/products`: create a product
- `PUT /api/admin/products/:id`: update a product
- `DELETE /api/admin/products/:id`: delete a product

The dashboard is intended for one trusted administrator. Sessions use an HTTP-only signed cookie that expires after eight hours. The file based catalogue is intended for a single server instance.

## WhatsApp enquiries

The example store opens WhatsApp at **[0705 207 718](https://wa.me/256705207718)**. The main number is stored as `256705207718` in `script.js`; direct WhatsApp links in the HTML pages also contain it. **Replace every occurrence of this number with your business's number before publishing your own store.** Use the international format without `+` or spaces in `wa.me` links.

The website prepares the message and opens WhatsApp. The visitor decides whether to send it. No WhatsApp Business API account, automated message sending, online payment, or customer account is required. The business handles replies, final pricing, delivery, and payment arrangements directly with the customer.

## Deployment

### VPS or another server with persistent storage (supported now)

1. Clone this repository or upload its files to the server. Install Node.js 20.6+ and run `npm ci` in the project directory.
2. Copy `.env.example` to `.env`. Set a private `ADMIN_USERNAME`, a unique `ADMIN_PASSWORD` of at least 12 characters, and a random `SESSION_SECRET` of at least 32 characters. Keep `.env` out of Git.
3. Keep `server-data/products.json` and `server-data/uploads/` on persistent storage with write access for the Node process. The dashboard saves catalogue changes to the JSON file and uploaded images to the uploads directory. It also accepts direct HTTPS image links.
4. Run `npm start` under a process manager and put the app behind an HTTPS reverse proxy. Set `TRUST_PROXY=true` only when the proxy is trusted and correctly configured.
5. Back up both the catalogue JSON and uploaded images. Back up the JSON before pulling a new version of the repository, because dashboard edits change a tracked file on the server.

The file-based dashboard is designed for one trusted administrator and one server instance. Uploaded files, local `.env`, backups, the earlier client brief, and original private photos are excluded by `.gitignore`.

### Vercel with a Git-managed catalogue (planned)

The current server is **not yet ready for Vercel deployment**. Its dashboard writes catalogue changes and uploaded images to disk, while Vercel Functions have a read-only filesystem apart from temporary scratch space. Vercel's Express deployment also serves static assets from `public/`, which this project has not yet been adapted to use. Implementation is tracked in [issue #1](https://github.com/katoisa256/OpenSourceEcommerceSystem/issues/1). See the [Vercel Functions filesystem](https://vercel.com/docs/functions/runtimes) and [Express deployment](https://vercel.com/docs/frameworks/backend/express) documentation.

The planned low-complexity mode will publish the catalogue from the versioned `server-data/products.json` file. The business will edit that JSON in its Git repository and redeploy to publish changes. Product photos can use direct, publicly accessible HTTPS image links from a host that permits that use. The Vercel dashboard will clearly disable file uploads and live catalogue editing in this mode; image links alone do not make JSON edits persistent. VPS deployments will retain their current dashboard and upload flow.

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
