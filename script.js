/** Storefront Demo: sample catalogue and request flow. */
const STORE_NAME = "Storefront Demo";
async function copyDemoRequest(message) {
  try {
    await navigator.clipboard.writeText(message);
    showToast("Sample request copied to clipboard. No message was sent.");
  } catch {
    window.prompt("Copy this sample request:", message);
  }
}

// Global Products Array
let PRODUCTS = [];

// Helper Functions
async function fetchProductsJSON() {
  try {
    const response = await fetch("/api/products", { cache: "no-store" });
    if (!response.ok) throw new Error(`Catalogue request failed (${response.status}).`);
    const products = await response.json();
    if (!Array.isArray(products)) throw new Error("Catalogue response is invalid.");
    PRODUCTS = products;
  } catch (error) {
    console.error("Could not load the product catalogue:", error);
    PRODUCTS = [];
    showToast("The catalogue could not be loaded. Please refresh and try again.");
  }
  return PRODUCTS;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Format Currency in UGX
function formatUGX(amount) {
  const value = Number(amount) || 0;
  if (value === 0) return "Price on Request / Quote";
  return `UGX ${Math.round(value).toLocaleString("en-US")}`;
}

// Compact Card Price Formatter
function formatUGXCard(amount) {
  const valNum = Number(amount) || 0;
  if (valNum === 0) {
    return `<span class="price-val" style="font-size: 0.95rem; color: var(--primary-blue); font-weight: 700;">Price on Request</span>`;
  }
  if (valNum >= 1000000) {
    const val = (valNum / 1000000).toFixed(valNum % 1000000 === 0 ? 0 : 1);
    return `<span class="price-currency">UGX</span> <span class="price-val">${val}</span><span class="price-unit">M</span>`;
  } else if (valNum >= 1000) {
    const val = (valNum / 1000).toFixed(valNum % 1000 === 0 ? 0 : 1);
    return `<span class="price-currency">UGX</span> <span class="price-val">${val}</span><span class="price-unit">K</span>`;
  }
  return `<span class="price-currency">UGX</span> <span class="price-val">${Math.round(valNum)}</span>`;
}

// ==========================================
// IMPORT REQUEST CART / QUOTE LIST
// ==========================================
class QuoteCart {
  constructor() {
    this.items = JSON.parse(localStorage.getItem("storefront_demo_cart")) || [];
    this.init();
  }

  init() {
    this.updateCartUI();
  }

  save() {
    localStorage.setItem("storefront_demo_cart", JSON.stringify(this.items));
    this.updateCartUI();
  }

  addItem(productId, quantity = 1) {
    const product = PRODUCTS.find((p) => p.id === Number(productId));
    if (!product) return;

    const existingItem = this.items.find((item) => item.id === Number(productId));
    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        image: product.image,
        category: product.category,
        importStatus: product.importStatus || "Import on Order",
        quantity: quantity,
      });
    }

    this.save();
    showToast(`Added "${product.name}" to Import Request List`);
  }

  removeItem(productId) {
    this.items = this.items.filter((item) => item.id !== Number(productId));
    this.save();
  }

  updateQuantity(productId, delta) {
    const item = this.items.find((item) => item.id === Number(productId));
    if (item) {
      item.quantity += delta;
      if (item.quantity <= 0) {
        this.removeItem(productId);
      } else {
        this.save();
      }
    }
  }

  getTotalCount() {
    return this.items.reduce((total, item) => total + item.quantity, 0);
  }

  getSubtotal() {
    return this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  updateCartUI() {
    const cartBadges = document.querySelectorAll(".cart-count");
    const totalCount = this.getTotalCount();
    cartBadges.forEach((badge) => {
      badge.textContent = totalCount;
    });

    const cartContainer = document.getElementById("cart-drawer-items");
    const cartSubtotalEl = document.getElementById("cart-drawer-subtotal");

    if (cartContainer) {
      if (this.items.length === 0) {
        cartContainer.innerHTML = `
          <div style="text-align: center; padding: 3rem 1rem; color: var(--text-secondary);">
            <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="margin: 0 auto 1rem; opacity: 0.5; display: block;">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
            </svg>
            <h4 style="font-weight: 700; color: var(--text-main); margin-bottom: 0.35rem;">Your Import Request List is empty</h4>
            <p style="font-size: 0.88rem;">Browse our catalogue or request a custom import from global suppliers to Example Country.</p>
          </div>
        `;
      } else {
        cartContainer.innerHTML = this.items
          .map(
            (item) => `
          <div class="cart-item">
            <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}" class="cart-item-img">
            <div class="cart-item-info">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--primary-blue); text-transform: uppercase;">${escapeHTML(item.brand)} &bull; ${escapeHTML(item.importStatus)}</div>
              <div class="cart-item-title">${escapeHTML(item.name)}</div>
              <div class="cart-item-price">${item.price > 0 ? formatUGX(item.price) : "Price on Request"}</div>
              <div class="cart-qty-controls">
                <button class="qty-btn" onclick="cart.updateQuantity(${Number(item.id) || 0}, -1)">-</button>
                <span>${Number(item.quantity) || 0}</span>
                <button class="qty-btn" onclick="cart.updateQuantity(${Number(item.id) || 0}, 1)">+</button>
              </div>
            </div>
            <button class="close-btn" style="font-size: 1.2rem;" onclick="cart.removeItem(${Number(item.id) || 0})">&times;</button>
          </div>
        `,
          )
          .join("");
      }
    }

    if (cartSubtotalEl) {
      const subtotal = this.getSubtotal();
      cartSubtotalEl.textContent = subtotal > 0 ? formatUGX(subtotal) : "RFQ / Price on Request";
    }
  }
}

// Global Cart Instance
const cart = new QuoteCart();

// Toast Notifications
function showToast(message) {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `
    <svg width="20" height="20" fill="none" stroke="#38bdf8" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
    </svg>
    <span></span>
  `;
  toast.querySelector("span").textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(10px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==========================================
// WHATSAPP SOURCING & RFQ GENERATORS
// ==========================================

// 1. Single Product Direct WhatsApp Sourcing Inquiry
function requestProductViaWhatsApp(productId, customNote = "") {
  const product = PRODUCTS.find((p) => p.id === Number(productId));
  if (!product) return;

  let message = `🇨🇳 *IMPORT INQUIRY & QUOTE REQUEST — Storefront Demo*\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `*Product:* ${product.name}\n`;
  message += `*Brand / Category:* ${product.brand} (${product.category})\n`;
  if (product.specs && product.specs.length > 0) {
    message += `*Key Specs:* ${product.specs.join(" | ")}\n`;
  }
  if (product.price > 0) {
    message += `*Estimated Catalogue Price:* ${formatUGX(product.price)}\n`;
  } else {
    message += `*Pricing:* Requesting custom quote & import breakdown\n`;
  }
  message += `*Import Status:* ${product.importStatus || "Import on Order"}\n`;
  if (customNote) {
    message += `*Customer Note:* ${customNote}\n`;
  }
  message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `📍 *Delivery Target:* Example City, Example Country (Office: Sample Office / Store: Sample Store)\n`;
  message += `🤝 *Hello Demo Team (Team, Storefront Demo), please provide availability, final quote, and import timelines for this item.*`;


  copyDemoRequest(message);
}

// 2. Multi-Item Import Request List WhatsApp RFQ
function checkoutViaWhatsApp(discountAmount = 0, promoCodeApplied = "") {
  if (cart.items.length === 0) {
    showToast("Your Import Request List is empty.");
    return;
  }

  const subtotal = cart.getSubtotal();

  let message = `📦 *IMPORT ON ORDER REQUEST LIST — Storefront Demo*\n`;
  message += `*Store:* Storefront Demo (sample only)\n`;
  message += `*Locations:* Sample Office (Office) & Sample Store (Store), Example City Road\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  message += `*SAMPLE REQUESTED ITEMS:*\n\n`;

  cart.items.forEach((item, index) => {
    message += `${index + 1}. *[${item.brand}] ${item.name}*\n`;
    message += `   • Qty: ${item.quantity}\n`;
    message += `   • Status: ${item.importStatus}\n`;
    if (item.price > 0) {
      message += `   • Est. Unit Price: ${formatUGX(item.price)}\n`;
      message += `   • Est. Total: ${formatUGX(item.price * item.quantity)}\n`;
    } else {
      message += `   • Price: Custom Quote Requested\n`;
    }
    message += `\n`;
  });

  message += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  if (subtotal > 0) {
    message += `*ESTIMATED TOTAL:* ${formatUGX(subtotal)}\n`;
    if (discountAmount > 0) {
      message += `*Promo Sourcing Voucher:* -${formatUGX(discountAmount)} (${promoCodeApplied})\n`;
    }
  }
  message += `\n🚚 *Please confirm availability, custom specifications, freight schedule from global suppliers, and final quote for Example City delivery.*`;


  copyDemoRequest(message);
}

// 3. Custom Sourcing Form Submission -> WhatsApp
function submitCustomImportRequest(formData) {
  let msg = `🇨🇳 *NEW BESPOKE SOURCING REQUEST — Storefront Demo*\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `👤 *Client Name:* ${formData.name || "Client"}\n`;
  msg += `📞 *Phone / WhatsApp:* ${formData.phone || "Not provided"}\n`;
  msg += `📧 *Email:* ${formData.email || "Not provided"}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `📦 *PRODUCT TO SOURCE:*\n`;
  msg += `• *Item:* ${formData.productName}\n`;
  if (formData.brand) msg += `• *Preferred Brand:* ${formData.brand}\n`;
  if (formData.model) msg += `• *Model / Version:* ${formData.model}\n`;
  if (formData.specs) msg += `• *Desired Specs:* ${formData.specs}\n`;
  if (formData.quantity) msg += `• *Quantity Required:* ${formData.quantity}\n`;
  if (formData.budget) msg += `• *Target Budget:* ${formData.budget}\n`;
  if (formData.referenceUrl) msg += `• *Reference Link / URL:* ${formData.referenceUrl}\n`;
  if (formData.notes) msg += `• *Additional Notes:* ${formData.notes}\n`;
  msg += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  msg += `📍 *Delivery City:* Example City, Example Country\n`;
  msg += `🤝 *Hello Storefront Demo team (Demo Team), please search your supplier network in global suppliers and share pricing & import options.*`;

  copyDemoRequest(msg);
}

// ==========================================
// FLOATING UI & NAVIGATION INJECTORS
// ==========================================

// Floating WhatsApp Button
function injectFloatingWhatsApp() { /* No external contact destination in the demo. */ }

// Mobile App Bottom Navigation Bar
function injectAppMobileBottomNav() {
  if (document.getElementById("mobile-bottom-nav")) return;

  const currentPath = window.location.pathname.split("/").pop() || "index.html";

  const bottomNav = document.createElement("nav");
  bottomNav.id = "mobile-bottom-nav";
  bottomNav.className = "mobile-bottom-nav";
  bottomNav.innerHTML = `
    <a href="index.html" class="bottom-nav-item ${currentPath === "index.html" || currentPath === "" ? "active" : ""}">
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
      </svg>
      <span>Home</span>
    </a>

    <a href="shop.html" class="bottom-nav-item ${currentPath === "shop.html" ? "active" : ""}">
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
      </svg>
      <span>Catalogue</span>
    </a>

    <a href="custom-import.html" class="bottom-nav-item ${currentPath === "custom-import.html" ? "active" : ""}">
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
      </svg>
      <span>Request RFQ</span>
    </a>

    <a href="contact.html" class="bottom-nav-item">
      <svg width="22" height="22" fill="currentColor" viewBox="0 0 24 24">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.893 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
      </svg>
      <span>Contact</span>
    </a>

    <a href="#" class="bottom-nav-item cart-toggle-btn ${currentPath === "cart.html" ? "active" : ""}">
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
      </svg>
      <span>RFQ List</span>
      <span class="cart-count">0</span>
    </a>
  `;

  document.body.appendChild(bottomNav);
  cart.updateCartUI();
}

// ==========================================
// RENDER PRODUCT CARDS (Demo Theme)
// ==========================================
function renderProducts(productList, targetElementId = "products-container") {
  const container = document.getElementById(targetElementId);
  if (!container) return;

  const itemsToRender = Array.isArray(productList) ? productList : PRODUCTS;

  if (itemsToRender.length === 0) {
    container.innerHTML = `
      <div class="empty-search-box" style="grid-column: 1 / -1; text-align: center; padding: 4rem 1.5rem; background: #ffffff; border: 1px dashed var(--border-dark); border-radius: var(--radius-lg);">
        <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">🔍📦</div>
        <h3 style="font-size: 1.35rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.5rem;">Can't find what you're looking for?</h3>
        <p style="color: var(--text-secondary); max-width: 540px; margin: 0 auto 1.5rem; font-size: 0.95rem;">
          Storefront Demo has access to thousands of products beyond what is showcased here. Tell us the exact model or specs you need, and we will source it directly from global suppliers!
        </p>
        <a href="custom-import.html" class="btn btn-primary" style="padding: 0.8rem 1.8rem;">
          Request a Custom Import
          <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/>
          </svg>
        </a>
      </div>
    `;
    return;
  }

  container.innerHTML = itemsToRender
    .map(
      (product) => `
    <div class="product-card" data-category="${escapeHTML(product.category)}">
      <div class="product-thumb">
        <span class="product-import-badge">${escapeHTML(product.importStatus || "Import on Order")}</span>
        <span class="product-brand-tag">${escapeHTML(product.brand)}</span>
        ${Array.isArray(product.images) && product.images.length > 1 ? `<span class="product-gallery-count">${product.images.length} photos</span>` : ""}
        <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy" onerror="this.src='/assets/images/box.svg'">

        <div class="product-actions-overlay">
          <button type="button" class="overlay-btn" title="Add to Import Request List" data-add-to-cart="${Number(product.id)}">
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
          </button>
          <a href="product-detail.html?id=${Number(product.id)}" class="overlay-btn" title="View Full Specs">
            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
            </svg>
          </a>
        </div>
      </div>

      <div class="product-details">
        <div class="product-category-row">
          <span class="product-cat-label">${escapeHTML(String(product.category).replace("-", " "))}</span>
          <span class="origin-tag">Direct global suppliers Sourcing</span>
        </div>

        <h3 class="product-title">
          <a href="product-detail.html?id=${Number(product.id)}">${escapeHTML(product.name)}</a>
        </h3>

        <div class="product-specs-pills">
          ${(product.specs || []).slice(0, 3).map((spec) => `<span class="spec-pill">${escapeHTML(spec)}</span>`).join("")}
        </div>

        <div class="product-rating">
          ${"★".repeat(Math.floor(Number(product.rating) || 0))}
          <span>${Number(product.rating) || 0} (${Number(product.reviews) || 0} requests)</span>
        </div>

        <div class="product-footer">
          <div class="product-price-box">
            <div class="product-price">${formatUGXCard(product.price)}</div>
            ${product.oldPrice && product.oldPrice > 0 ? `<div class="product-price-old">${formatUGXCard(product.oldPrice)}</div>` : ""}
          </div>

          <div class="product-btn-group">
            <button type="button" class="btn-rfq-whatsapp" onclick="requestProductViaWhatsApp(${Number(product.id)})" title="Copy sample request">
              <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.893 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
              </svg>
              <span>Quote</span>
            </button>
            <button type="button" class="add-cart-btn" data-add-to-cart="${Number(product.id)}">
              + Add RFQ
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
    )
    .join("");

  container.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    button.addEventListener("click", () => {
      cart.addItem(Number(button.dataset.addToCart));
    });
  });
}

// ==========================================
// DOM SETUP & GLOBAL EVENT LISTENERS
// ==========================================
document.addEventListener("DOMContentLoaded", async () => {
  injectFloatingWhatsApp();
  injectAppMobileBottomNav();

  // Mobile drawer toggle
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const navMenu = document.getElementById("nav-menu");

  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener("click", () => {
      navMenu.classList.toggle("open");
    });
  }

  // Quote Drawer logic
  const cartButtons = document.querySelectorAll(".cart-toggle-btn");
  const cartDrawerOverlay = document.getElementById("cart-drawer-overlay");
  const closeCartBtn = document.getElementById("close-cart-btn");

  cartButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (cartDrawerOverlay) {
        cartDrawerOverlay.classList.add("open");
      }
    });
  });

  if (closeCartBtn && cartDrawerOverlay) {
    closeCartBtn.addEventListener("click", () => {
      cartDrawerOverlay.classList.remove("open");
    });

    cartDrawerOverlay.addEventListener("click", (e) => {
      if (e.target === cartDrawerOverlay) {
        cartDrawerOverlay.classList.remove("open");
      }
    });
  }
});
