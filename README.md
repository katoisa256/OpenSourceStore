# Storefront Demo

An open source electronics storefront built with plain HTML, CSS, JavaScript, and a small Express server. It includes a public catalogue, product pages, a browser based request list, and a password protected catalogue dashboard.

**All products, prices, business names, locations, and request flows in this repository are examples.** The demo does not send enquiries or orders to a real business. Request actions copy sample text to the visitor's clipboard.

## Requirements

- Node.js 20.6 or newer
- npm

## Run locally

```sh
npm ci
cp .env.example .env
```

Edit `.env` and set `ADMIN_USERNAME`, an `ADMIN_PASSWORD` of at least 12 characters, and a random `SESSION_SECRET` of at least 32 characters. On Windows PowerShell, use `Copy-Item .env.example .env` in place of `cp`.

```sh
npm start
```

Open `http://localhost:3000` for the storefront and `http://localhost:3000/admin.html` for the dashboard. Use `npm run start:dev` while developing.

## What is included

- 14 fictional products in `server-data/products.json`
- Locally generated SVG product illustrations in `assets/images/`
- Search, categories, product details, and a request list stored in the browser
- Single administrator login and product editing with image uploads
- JSON catalogue storage, with a local backup before changes

The storefront reads products from `GET /api/products`. Dashboard changes use authenticated `/api/admin/products` endpoints. The server creates `server-data/uploads/` if needed. That directory, the local `.env`, and catalogue backups are excluded from Git.

## Adapting the demo

Replace the fictional catalogue and page copy with your own content. The request buttons are local demo interactions; connect a contact or checkout service before using this for a real business. Review currency labels and shipping language for your own market.

For deployment, use HTTPS, set private administrator credentials and `SESSION_SECRET` through your host's environment settings, and keep `server-data/products.json` plus `server-data/uploads/` on persistent storage. Set `TRUST_PROXY=true` only behind a trusted HTTPS reverse proxy. The file based catalogue is designed for one server instance.

## Contributing

Issues and pull requests are welcome. Please avoid committing credentials, personal details, customer data, or real business listings. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
