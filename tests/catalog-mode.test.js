const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { once } = require("node:events");
const path = require("node:path");
const test = require("node:test");
const express = require("express");

const catalogPath = path.join(__dirname, "..", "public", "products.json");

function loadApp(mode) {
  const names = ["CATALOG_MODE", "VERCEL", "ADMIN_USERNAME", "ADMIN_PASSWORD", "SESSION_SECRET"];
  const original = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  process.env.CATALOG_MODE = mode;
  delete process.env.VERCEL;
  if (mode === "git") {
    delete process.env.ADMIN_USERNAME;
    delete process.env.ADMIN_PASSWORD;
    delete process.env.SESSION_SECRET;
  } else {
    process.env.ADMIN_USERNAME = "test-admin";
    process.env.ADMIN_PASSWORD = "test-password-long-enough";
    process.env.SESSION_SECRET = "test-secret-long-enough-for-session-signing";
  }
  delete require.cache[require.resolve("../server")];
  const app = require("../server");
  for (const name of names) {
    if (original[name] === undefined) delete process.env[name];
    else process.env[name] = original[name];
  }
  return app;
}

async function withServer(app, run) {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("Git mode serves the catalogue and blocks all dashboard writes", async () => {
  const before = await fs.readFile(catalogPath);
  await withServer(loadApp("git"), async (base) => {
    const mode = await fetch(`${base}/api/catalog-mode`).then((response) => response.json());
    assert.deepEqual(mode, { mode: "git", writable: false });
    const products = await fetch(`${base}/api/products`).then((response) => response.json());
    assert.ok(Array.isArray(products) && products.length > 0);
    assert.deepEqual(await fetch(`${base}/products.json`).then((response) => response.json()), products);
    assert.equal((await fetch(`${base}/`)).status, 200);
    assert.equal((await fetch(`${base}/store-config.js`)).status, 200);
    assert.equal((await fetch(`${base}/assets/images/generated/hero-electronics.png`)).status, 200);
    for (const [method, route] of [
      ["POST", "/api/admin/products"],
      ["PUT", "/api/admin/products/101"],
      ["DELETE", "/api/admin/products/101"],
      ["POST", "/api/auth/login"],
      ["POST", "/api/auth/logout"],
    ]) {
      const response = await fetch(`${base}${route}`, { method });
      assert.equal(response.status, 405, `${method} ${route} should be disabled`);
    }
  });
  assert.deepEqual(await fs.readFile(catalogPath), before);
});

test("dashboard mode retains static files and protected product editing", async () => {
  await withServer(loadApp("dashboard"), async (base) => {
    const mode = await fetch(`${base}/api/catalog-mode`).then((response) => response.json());
    assert.deepEqual(mode, { mode: "dashboard", writable: true });
    assert.equal((await fetch(`${base}/admin.html`)).status, 200);
    assert.equal((await fetch(`${base}/api/products`)).status, 200);
    assert.equal((await fetch(`${base}/products.json`)).status, 200);
    const response = await fetch(`${base}/api/admin/products`, {
      method: "POST",
      headers: { origin: base },
    });
    assert.equal(response.status, 401);
  });
});

test("static public deployment exposes the starter catalogue without an API", async () => {
  const app = express();
  app.use(express.static(path.join(__dirname, "..", "public")));
  await withServer(app, async (base) => {
    assert.equal((await fetch(`${base}/`)).status, 200);
    assert.equal((await fetch(`${base}/api/products`)).status, 404);
    const response = await fetch(`${base}/products.json`);
    assert.equal(response.status, 200);
    const products = await response.json();
    assert.ok(Array.isArray(products) && products.length > 0);
    assert.ok(products[0].image.startsWith("/assets/images/"));
  });
});
