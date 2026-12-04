const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const express = require("express");
const multer = require("multer");

const ROOT = __dirname;
const PUBLIC_ROOT = path.join(ROOT, "public");
const STARTER_CATALOG_PATH = path.join(PUBLIC_ROOT, "products.json");
const CATALOG_PATH = path.join(ROOT, "server-data", "products.json");
const BACKUP_PATH = `${CATALOG_PATH}.bak`;
const UPLOAD_DIR = path.join(ROOT, "server-data", "uploads");
const readOnlyCatalog = process.env.CATALOG_MODE === "git" || process.env.VERCEL === "1";
const gitProducts = readOnlyCatalog ? require("./public/products.json") : null;
if (readOnlyCatalog) {
  if (!Array.isArray(gitProducts)) throw new Error("The Git-managed catalogue must contain a JSON array.");
  if (gitProducts.some((product) => [product?.image, ...(Array.isArray(product?.images) ? product.images : [])]
    .some((image) => typeof image === "string" && image.startsWith("/uploads/")))) {
    throw new Error("Git-managed products cannot use /uploads/ images. Use HTTPS or /assets/images/ URLs.");
  }
}
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || "").trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = process.env.SESSION_SECRET || "";
const SESSION_COOKIE = "kato_store_session";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_ATTEMPT_LIMIT = 5;
const MAX_PRODUCT_IMAGES = 8;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const loginAttempts = new Map();
let catalogMutationQueue = Promise.resolve();

if (!readOnlyCatalog && (!ADMIN_USERNAME || ADMIN_USERNAME.length > 80)) {
  throw new Error("Set ADMIN_USERNAME in .env before starting the server.");
}

if (!readOnlyCatalog && ADMIN_PASSWORD.length < 12) {
  throw new Error("Set ADMIN_PASSWORD to a unique password with at least 12 characters.");
}

if (!readOnlyCatalog && Buffer.byteLength(SESSION_SECRET, "utf8") < 32) {
  throw new Error("Set SESSION_SECRET to a random value with at least 32 characters.");
}

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const productImageUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => callback(null, UPLOAD_DIR),
    filename: (req, file, callback) => callback(null, `${crypto.randomUUID()}${IMAGE_EXTENSIONS[file.mimetype]}`),
  }),
  fileFilter: (req, file, callback) => {
    if (!IMAGE_EXTENSIONS[file.mimetype]) {
      return callback(createHttpError(400, "Upload JPEG, PNG, or WebP images only."));
    }
    callback(null, true);
  },
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: MAX_PRODUCT_IMAGES,
    fields: 20,
    fieldSize: 10000,
    parts: 30,
    fieldNameSize: 50,
  },
});

if (process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb", strict: true }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  if (req.path.startsWith("/api/") || req.path === "/admin.html") {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

function createHttpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function safeEqual(leftValue, rightValue) {
  const left = Buffer.from(String(leftValue));
  const right = Buffer.from(String(rightValue));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function signSessionPayload(payload) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
}

function createSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({ username: ADMIN_USERNAME, expiresAt: Date.now() + SESSION_DURATION_MS }),
  ).toString("base64url");
  return `${payload}.${signSessionPayload(payload)}`;
}

function readCookie(req, name) {
  const cookies = (req.headers.cookie || "").split(";");
  const entry = cookies.find((cookie) => cookie.trim().startsWith(`${name}=`));
  return entry ? entry.trim().slice(name.length + 1) : "";
}

function getSessionUser(req) {
  const token = readCookie(req, SESSION_COOKIE);
  const [payload, suppliedSignature, extraPart] = token.split(".");
  if (!payload || !suppliedSignature || extraPart) return null;

  const expectedSignature = signSessionPayload(payload);
  if (!safeEqual(suppliedSignature, expectedSignature)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (session.username !== ADMIN_USERNAME || session.expiresAt <= Date.now()) return null;
    return session.username;
  } catch {
    return null;
  }
}

function cookieOptions(req, token, duration) {
  const active = Boolean(token);
  const options = [
    `${SESSION_COOKIE}=${token || ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${active ? Math.floor(duration / 1000) : 0}`,
  ];
  if (isProduction || req.secure) options.push("Secure");
  if (!active) options.push("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  return options.join("; ");
}

function setSessionCookie(req, res, token) {
  res.setHeader("Set-Cookie", cookieOptions(req, token, SESSION_DURATION_MS));
}

function clearSessionCookie(req, res) {
  res.setHeader("Set-Cookie", cookieOptions(req, "", 0));
}

function requireAuth(req, res, next) {
  const username = getSessionUser(req);
  if (!username) return res.status(401).json({ error: "Please sign in to manage products." });
  req.adminUsername = username;
  next();
}

function requireWritableCatalog(req, res, next) {
  if (readOnlyCatalog) {
    return res.status(405).json({ error: "This catalogue is managed through Git. Edit public/products.json and redeploy." });
  }
  next();
}

function requireSameOrigin(req, res, next) {
  const origin = req.get("origin");
  const expectedOrigin = `${req.protocol}://${req.get("host")}`;
  if (!origin || origin !== expectedOrigin) {
    return res.status(403).json({ error: "Request origin could not be verified." });
  }
  next();
}

function loginRateLimit(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const recentAttempts = (loginAttempts.get(key) || []).filter(
    (timestamp) => now - timestamp < LOGIN_WINDOW_MS,
  );

  if (recentAttempts.length >= LOGIN_ATTEMPT_LIMIT) {
    const waitSeconds = Math.ceil((LOGIN_WINDOW_MS - (now - recentAttempts[0])) / 1000);
    res.setHeader("Retry-After", String(waitSeconds));
    return res.status(429).json({ error: "Too many sign-in attempts. Try again later." });
  }

  req.loginAttemptKey = key;
  req.recentLoginAttempts = recentAttempts;
  next();
}

function recordLoginFailure(req) {
  loginAttempts.set(req.loginAttemptKey, [...req.recentLoginAttempts, Date.now()]);
}

function requireText(value, field, maxLength, required = false) {
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw createHttpError(400, `${field} is required.`);
  if (text.length > maxLength) throw createHttpError(400, `${field} is too long.`);
  return text;
}

function parseNumber(value, field, defaultValue, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  if (value === undefined || value === null || value === "") return defaultValue;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw createHttpError(400, `${field} must be a number between ${min} and ${max}.`);
  }
  if (integer && !Number.isInteger(number)) {
    throw createHttpError(400, `${field} must be a whole number.`);
  }
  return number;
}

function validateImageUrl(value) {
  const image = requireText(value, "Image URL", 1000, true);
  if (
    (/^\/assets\/images\/[A-Za-z0-9._/-]+$/.test(image) || /^\/uploads\/[A-Za-z0-9._/-]+$/.test(image)) &&
    !image.split("/").includes("..")
  ) {
    return image;
  }
  try {
    const parsed = new URL(image);
    if (parsed.protocol === "https:") return image;
  } catch {
    // Fall through to the validation error.
  }
  throw createHttpError(400, "Image must use an HTTPS URL or a local catalogue image path.");
}

async function getImageMimeType(filePath) {
  const handle = await fs.open(filePath, "r");
  const header = Buffer.alloc(12);
  let bytesRead;
  try {
    ({ bytesRead } = await handle.read(header, 0, header.length, 0));
  } finally {
    await handle.close();
  }

  if (bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytesRead >= 8 &&
    header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (bytesRead >= 12 && header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

async function validateUploadedImages(files) {
  for (const file of files) {
    const actualMimeType = await getImageMimeType(file.path);
    if (actualMimeType !== file.mimetype) {
      throw createHttpError(400, "One of the uploaded files is not a valid JPEG, PNG, or WebP image.");
    }
  }
}

async function removeUploadedFiles(files) {
  await Promise.all((files || []).map(async (file) => {
    try {
      await fs.unlink(file.path);
    } catch (error) {
      if (error.code !== "ENOENT") console.error("Could not remove an unused upload:", error);
    }
  }));
}

function parseImageUrls(input) {
  const value = input.imageUrls ?? input.images ?? (input.image ? [input.image] : []);
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) throw new Error("Expected an array.");
    return parsed;
  } catch {
    throw createHttpError(400, "Image URLs must be sent as a JSON array.");
  }
}

function validateProduct(input, uploadedImageCount = 0) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw createHttpError(400, "Product data must be an object.");
  }

  const category = requireText(input.category, "Category", 60, true).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category)) {
    throw createHttpError(400, "Category must use lowercase letters, numbers, and hyphens.");
  }

  const rawSpecs = Array.isArray(input.specs)
    ? input.specs
    : typeof input.specs === "string"
      ? input.specs.split(/\r?\n/)
      : [];
  if (rawSpecs.length > 20) throw createHttpError(400, "A product can have at most 20 specifications.");
  const specs = rawSpecs
    .map((spec) => requireText(spec, "Specification", 240))
    .filter(Boolean);

  const imageUrls = parseImageUrls(input).map((image) => validateImageUrl(image));
  if (imageUrls.length + uploadedImageCount < 1) {
    throw createHttpError(400, "Add at least one image URL or upload an image.");
  }
  if (imageUrls.length + uploadedImageCount > MAX_PRODUCT_IMAGES) {
    throw createHttpError(400, `A product can have at most ${MAX_PRODUCT_IMAGES} images.`);
  }

  const badgeClass = requireText(input.badgeClass, "Badge style", 40) || "badge-blue";
  if (!["badge-amber", "badge-blue", "badge-emerald", "badge-dark"].includes(badgeClass)) {
    throw createHttpError(400, "Choose a supported badge style.");
  }

  return {
    name: requireText(input.name, "Product name", 180, true),
    brand: requireText(input.brand, "Brand", 100, true),
    category,
    price: parseNumber(input.price, "Price", 0, { integer: true }),
    oldPrice: parseNumber(input.oldPrice, "Old price", 0, { integer: true }),
    rating: parseNumber(input.rating, "Rating", 0, { min: 0, max: 5 }),
    reviews: parseNumber(input.reviews, "Request count", 0, { integer: true }),
    badge: requireText(input.badge, "Badge", 80),
    badgeClass,
    importStatus: requireText(input.importStatus, "Import status", 80) || "Import on Order",
    specs,
    imageUrls,
    description: requireText(input.description, "Description", 2400),
    origin: requireText(input.origin, "Origin", 160) || "Sourced on request",
  };
}

async function readProducts() {
  if (readOnlyCatalog) return gitProducts;
  let content;
  try {
    content = await fs.readFile(CATALOG_PATH, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    content = await fs.readFile(STARTER_CATALOG_PATH, "utf8");
  }
  const products = JSON.parse(content);
  if (!Array.isArray(products)) throw new Error("The product catalogue file must contain a JSON array.");
  return products;
}

async function writeProducts(products) {
  await fs.mkdir(path.dirname(CATALOG_PATH), { recursive: true });
  try {
    await fs.copyFile(CATALOG_PATH, BACKUP_PATH);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const temporaryPath = `${CATALOG_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(temporaryPath, `${JSON.stringify(products, null, 2)}\n`, "utf8");
  await fs.rename(temporaryPath, CATALOG_PATH);
}

function changeProducts(change) {
  const operation = catalogMutationQueue.then(async () => {
    const products = await readProducts();
    const result = change(products);
    await writeProducts(result.products);
    return result.value;
  });
  catalogMutationQueue = operation.catch(() => undefined);
  return operation;
}

function makeProduct(fields, uploadedFiles, id) {
  const { imageUrls, ...productFields } = fields;
  const images = [
    ...imageUrls,
    ...uploadedFiles.map((file) => `/uploads/${file.filename}`),
  ];
  return { id, ...productFields, image: images[0], images };
}

app.get("/api/products", async (req, res, next) => {
  try {
    res.json(await readProducts());
  } catch (error) {
    next(error);
  }
});

app.get("/products.json", async (req, res, next) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    res.json(await readProducts());
  } catch (error) {
    next(error);
  }
});

app.get("/api/catalog-mode", (req, res) => {
  res.json({ mode: readOnlyCatalog ? "git" : "dashboard", writable: !readOnlyCatalog });
});

app.get("/api/auth/session", (req, res) => {
  if (readOnlyCatalog) return res.json({ authenticated: false, username: null });
  const username = getSessionUser(req);
  res.json({ authenticated: Boolean(username), username: username || null });
});

app.post("/api/auth/login", requireWritableCatalog, requireSameOrigin, loginRateLimit, (req, res) => {
  const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
  const password = typeof req.body.password === "string" ? req.body.password : "";
  if (!safeEqual(username, ADMIN_USERNAME) || !safeEqual(password, ADMIN_PASSWORD)) {
    recordLoginFailure(req);
    return res.status(401).json({ error: "The username or password is incorrect." });
  }

  loginAttempts.delete(req.loginAttemptKey);
  setSessionCookie(req, res, createSessionToken());
  res.json({ authenticated: true, username: ADMIN_USERNAME });
});

app.post("/api/auth/logout", requireWritableCatalog, requireSameOrigin, (req, res) => {
  clearSessionCookie(req, res);
  res.json({ authenticated: false });
});

app.post(
  "/api/admin/products",
  requireWritableCatalog,
  requireSameOrigin,
  requireAuth,
  productImageUpload.array("galleryFiles", MAX_PRODUCT_IMAGES),
  async (req, res, next) => {
    const uploadedFiles = req.files || [];
    let saved = false;
    try {
      await validateUploadedImages(uploadedFiles);
      const fields = validateProduct(req.body, uploadedFiles.length);
      const product = await changeProducts((products) => {
        const nextId = Math.max(100, ...products.map((item) => Number(item.id) || 0)) + 1;
        const created = makeProduct(fields, uploadedFiles, nextId);
        return { products: [...products, created], value: created };
      });
      saved = true;
      res.status(201).json(product);
    } catch (error) {
      if (!saved) await removeUploadedFiles(uploadedFiles);
      next(error);
    }
  },
);

app.put(
  "/api/admin/products/:id",
  requireWritableCatalog,
  requireSameOrigin,
  requireAuth,
  productImageUpload.array("galleryFiles", MAX_PRODUCT_IMAGES),
  async (req, res, next) => {
    const uploadedFiles = req.files || [];
    let saved = false;
    try {
      const id = Number(req.params.id);
      if (!Number.isSafeInteger(id) || id <= 0) throw createHttpError(400, "Product ID is invalid.");
      await validateUploadedImages(uploadedFiles);
      const fields = validateProduct(req.body, uploadedFiles.length);
      const product = await changeProducts((products) => {
        const index = products.findIndex((item) => Number(item.id) === id);
        if (index < 0) throw createHttpError(404, "Product was not found.");
        const updated = makeProduct(fields, uploadedFiles, id);
        const nextProducts = [...products];
        nextProducts[index] = updated;
        return { products: nextProducts, value: updated };
      });
      saved = true;
      res.json(product);
    } catch (error) {
      if (!saved) await removeUploadedFiles(uploadedFiles);
      next(error);
    }
  },
);

app.delete("/api/admin/products/:id", requireWritableCatalog, requireSameOrigin, requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw createHttpError(400, "Product ID is invalid.");
    const deleted = await changeProducts((products) => {
      const exists = products.some((item) => Number(item.id) === id);
      if (!exists) throw createHttpError(404, "Product was not found.");
      return { products: products.filter((item) => Number(item.id) !== id), value: true };
    });
    res.json({ deleted });
  } catch (error) {
    next(error);
  }
});

app.get("/admin", (req, res) => res.redirect(302, "/admin.html"));

const publicFiles = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/shop.html", "shop.html"],
  ["/cart.html", "cart.html"],
  ["/product-detail.html", "product-detail.html"],
  ["/custom-import.html", "custom-import.html"],
  ["/contact.html", "contact.html"],
  ["/about.html", "about.html"],
  ["/admin.html", "admin.html"],
  ["/styles.css", "styles.css"],
  ["/admin.css", "admin.css"],
  ["/script.js", "script.js"],
  ["/store-config.js", "store-config.js"],
  ["/theme.js", "theme.js"],
  ["/admin.js", "admin.js"],
]);

app.get([...publicFiles.keys()], (req, res, next) => {
  const file = publicFiles.get(req.path);
  if (!file) return next();
  res.sendFile(path.join(PUBLIC_ROOT, file));
});

app.use("/assets", express.static(path.join(PUBLIC_ROOT, "assets"), { dotfiles: "deny", fallthrough: false }));

app.get("/uploads/:filename", (req, res, next) => {
  if (readOnlyCatalog) return res.status(404).type("text").send("Image not found.");
  if (!/^[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(req.params.filename)) {
    return res.status(404).type("text").send("Image not found.");
  }
  res.sendFile(path.join(UPLOAD_DIR, req.params.filename), (error) => {
    if (error) next(error);
  });
});

app.use((req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API endpoint not found." });
  res.status(404).type("text").send("Page not found.");
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError) {
    const tooLarge = error.code === "LIMIT_FILE_SIZE";
    const message = tooLarge
      ? "Each uploaded image must be 8 MB or smaller."
      : error.code === "LIMIT_FILE_COUNT" || error.code === "LIMIT_UNEXPECTED_FILE"
        ? `Upload at most ${MAX_PRODUCT_IMAGES} images per product.`
        : "The image upload could not be processed.";
    return res.status(tooLarge ? 413 : 400).json({ error: message });
  }
  if (error instanceof SyntaxError && Object.hasOwn(error, "body")) {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  if (error.status && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: "The server could not complete the request." });
});

async function startServer() {
  if (!readOnlyCatalog) {
    await fs.mkdir(path.dirname(CATALOG_PATH), { recursive: true });
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    try {
      await fs.access(CATALOG_PATH);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await fs.copyFile(STARTER_CATALOG_PATH, CATALOG_PATH);
    }
  }

  await new Promise((resolve, reject) => {
    app.listen(PORT, HOST, (error) => {
      if (error) return reject(error);
      resolve();
    });
  });
  console.log(`Kato Store server listening on http://localhost:${PORT}`);
  console.log(`Catalogue mode: ${readOnlyCatalog ? "Git-managed" : "dashboard"}`);
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Could not start the Kato Store server:", error);
    process.exitCode = 1;
  });
}

module.exports = app;
