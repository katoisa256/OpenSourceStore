# Kato Store

An open source electronics catalogue and product sourcing website created by **Kato Isa Omoding**. Visitors can browse products, search and filter the catalogue, collect items in a request list, and ask for a quote through WhatsApp. A password protected dashboard lets an administrator maintain the catalogue.

The included listings and prices are illustrative. Confirm availability, specifications, and final pricing before any order. The generated product images are original placeholder artwork and do not depict specific commercial models.

![Kato Store home hero](assets/images/generated/hero-electronics.png)

## Features

- Responsive home page and catalogue with category navigation, search, price filters, and sorting
- Light and dark themes with a switch on every page; the choice is saved in the browser and defaults to the device setting
- Kato Isa logo assets in the navigation and favicon set for browsers and home screens
- Product detail pages with image galleries, specifications, and related products
- Request list saved in each visitor's browser
- WhatsApp enquiries for a product, a request list, or a custom sourcing form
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

The site opens WhatsApp at **[0705 207 718](https://wa.me/256705207718)**, stored as `256705207718` in `script.js`. A visitor reviews and sends the message in WhatsApp; the website itself does not place an order or charge a payment. Change the number in `script.js` and the page links if you reuse the project.

## Deployment and privacy

Use HTTPS in production. Set credentials and the session secret through your host's environment settings, not in Git. Keep `server-data/products.json` and `server-data/uploads/` on persistent storage. Uploaded files, local `.env`, backups, the earlier client brief, and the original private photos are excluded from this repository by `.gitignore`.

The initial catalogue is generic starter content. Replace prices and product details with verified information before operating a real shop. Image generation was performed with the built-in ImageGen tool; the two user supplied screenshots were used as layout references, not copied into the site.

## Image direction

The hero prompt asked for an unbranded laptop, phone, headphones, camera, and speaker on a warm off-white surface with quiet space for the headline. Product image prompts used the same studio lighting and background for individual laptops, phones, headphones, speakers, cameras, consoles, tablets, a lamp, a desktop, and workshop equipment. The layout borrows the first reference's clean editorial presentation and the second reference's category rail and restrained pastel accent.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Do not commit secrets, personal customer details, or private product lists.

## Author and license

Created by **Kato Isa Omoding**. Licensed under the [MIT License](LICENSE).
