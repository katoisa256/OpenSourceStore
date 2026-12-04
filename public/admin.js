const loginPanel = document.getElementById("login-panel");
const dashboardPanel = document.getElementById("dashboard-panel");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const productForm = document.getElementById("product-form");
const dashboardMessage = document.getElementById("dashboard-message");
const productsTableBody = document.getElementById("products-table-body");
const productsEmpty = document.getElementById("products-empty");
const productCount = document.getElementById("product-count");
const productSearch = document.getElementById("product-search");
const productIdInput = document.getElementById("product-id");
const imageUrlsInput = document.getElementById("product-image-urls");
const imageFilesInput = document.getElementById("product-image-files");
const imagePreview = document.getElementById("product-image-preview");
const formSubmitButton = productForm.querySelector('button[type="submit"]');

let products = [];
let previewObjectUrls = [];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[character];
  });
}

async function apiRequest(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

function showLogin(message = "") {
  dashboardPanel.hidden = true;
  loginPanel.hidden = false;
  loginError.textContent = message;
  loginError.hidden = !message;
  loginForm.querySelector('[name="username"]').focus();
}

function showDashboard(username) {
  loginPanel.hidden = true;
  dashboardPanel.hidden = false;
  document.getElementById("signed-in-user").textContent = `Signed in as ${username}`;
}

function showMessage(message, type = "success") {
  dashboardMessage.textContent = message;
  dashboardMessage.className = `admin-message ${type === "error" ? "admin-message-error" : "admin-message-success"}`;
  dashboardMessage.hidden = !message;
}

function showRequestError(error) {
  if (error.status === 401) {
    showLogin("Your session has expired. Please sign in again.");
    return;
  }
  showMessage(error.message || "The request could not be completed.", "error");
}

function formatPrice(price) {
  const amount = Number(price) || 0;
  return amount > 0 ? `${window.STORE_CONFIG.currency} ${Math.round(amount).toLocaleString("en-US")}` : "Price on Request";
}

function renderProducts() {
  const query = productSearch.value.trim().toLowerCase();
  const filtered = products.filter((product) => {
    const searchable = [
      product.name,
      product.brand,
      product.category,
      product.description,
      ...(product.specs || []),
    ].join(" ").toLowerCase();
    return searchable.includes(query);
  });

  productCount.textContent = `${filtered.length} of ${products.length} product${products.length === 1 ? "" : "s"}`;
  productsEmpty.hidden = filtered.length !== 0;
  productsTableBody.innerHTML = filtered.map((product) => `
    <tr>
      <td data-label="Product">
        <div class="admin-product-cell">
          <img class="admin-product-image" src="${escapeHTML(product.image)}" alt="" loading="lazy">
          <span>
            <strong class="admin-product-name">${escapeHTML(product.name)}</strong>
            <span class="admin-product-brand">${escapeHTML(product.brand)}</span>
          </span>
        </div>
      </td>
      <td data-label="Category"><span class="admin-category-label">${escapeHTML(String(product.category).replaceAll("-", " "))}</span></td>
      <td class="admin-price-cell" data-label="Price">${escapeHTML(formatPrice(product.price))}</td>
      <td data-label="Actions">
        <div class="admin-row-actions">
          <button class="admin-row-button" type="button" data-action="edit" data-id="${Number(product.id)}">Edit</button>
          <button class="admin-row-button admin-row-button-danger" type="button" data-action="delete" data-id="${Number(product.id)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join("");

  const categories = [...new Set(products.map((product) => product.category))].sort();
  document.getElementById("category-list").innerHTML = categories
    .map((category) => `<option value="${escapeHTML(category)}"></option>`)
    .join("");
}

async function loadProducts() {
  const response = await apiRequest("/api/products", { cache: "no-store" });
  products = Array.isArray(response) ? response : [];
  renderProducts();
}

function resetProductForm() {
  productForm.reset();
  productIdInput.value = "";
  document.getElementById("product-price").value = "0";
  document.getElementById("product-old-price").value = "0";
  document.getElementById("product-rating").value = "0";
  document.getElementById("product-reviews").value = "0";
  document.getElementById("product-badge-class").value = "badge-blue";
  document.getElementById("product-import-status").value = "Import on Order";
  document.getElementById("product-origin").value = "Sourced on request";
  document.getElementById("editor-title").textContent = "Add a product";
  formSubmitButton.textContent = "Save product";
  renderImagePreview();
}

function editProduct(product) {
  productIdInput.value = String(product.id);
  document.getElementById("product-name").value = product.name || "";
  document.getElementById("product-brand").value = product.brand || "";
  document.getElementById("product-category").value = product.category || "";
  document.getElementById("product-price").value = String(product.price ?? 0);
  document.getElementById("product-old-price").value = String(product.oldPrice ?? 0);
  document.getElementById("product-rating").value = String(product.rating ?? 0);
  document.getElementById("product-reviews").value = String(product.reviews ?? 0);
  document.getElementById("product-badge").value = product.badge || "";
  document.getElementById("product-badge-class").value = product.badgeClass || "badge-blue";
  document.getElementById("product-import-status").value = product.importStatus || "Import on Order";
  imageUrlsInput.value = (Array.isArray(product.images) && product.images.length ? product.images : [product.image || ""])
    .filter(Boolean)
    .join("\n");
  imageFilesInput.value = "";
  document.getElementById("product-description").value = product.description || "";
  document.getElementById("product-specs").value = (product.specs || []).join("\n");
  document.getElementById("product-origin").value = product.origin || "Sourced on request";
  document.getElementById("editor-title").textContent = "Edit product";
  formSubmitButton.textContent = "Save changes";
  renderImagePreview();
  document.getElementById("product-name").focus();
}

function renderImagePreview() {
  previewObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  previewObjectUrls = [];

  const imageUrls = imageUrlsInput.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
  const selectedFiles = [...imageFilesInput.files];
  const previews = [
    ...imageUrls.map((src, index) => ({ type: "url", src, label: src, index })),
    ...selectedFiles.map((file, index) => {
      const src = URL.createObjectURL(file);
      previewObjectUrls.push(src);
      return { type: "file", src, label: file.name, index };
    }),
  ];

  imagePreview.innerHTML = previews.map((preview, index) => {
    const safePreview = /^https:\/\//i.test(preview.src) || /^\/(?:assets\/images|uploads)\//.test(preview.src) || preview.type === "file";
    const removeAttribute = preview.type === "url" ? `data-remove-url="${preview.index}"` : `data-remove-file="${preview.index}"`;
    return `
      <div class="admin-image-preview-item">
        ${safePreview
          ? `<img src="${escapeHTML(preview.src)}" alt="" loading="lazy">`
          : `<span class="admin-image-placeholder">Preview unavailable</span>`}
        <span class="admin-image-preview-info">
          <strong>Image ${index + 1}</strong>
          <span title="${escapeHTML(preview.label)}">${escapeHTML(preview.label)}</span>
        </span>
        <button class="admin-row-button admin-row-button-danger" type="button" ${removeAttribute}>Remove</button>
      </div>
    `;
  }).join("");

  if (previews.length === 0) {
    imagePreview.innerHTML = '<p class="admin-image-empty">Add image URLs or select image files to preview the product gallery.</p>';
  }
  if (previews.length > 8) {
    imagePreview.insertAdjacentHTML("afterbegin", '<p class="admin-image-limit">Choose 8 images or fewer.</p>');
  }
}

function getProductFormData() {
  return {
    name: document.getElementById("product-name").value.trim(),
    brand: document.getElementById("product-brand").value.trim(),
    category: document.getElementById("product-category").value.trim().toLowerCase(),
    price: document.getElementById("product-price").value,
    oldPrice: document.getElementById("product-old-price").value,
    rating: document.getElementById("product-rating").value,
    reviews: document.getElementById("product-reviews").value,
    badge: document.getElementById("product-badge").value.trim(),
    badgeClass: document.getElementById("product-badge-class").value,
    importStatus: document.getElementById("product-import-status").value.trim(),
    imageUrls: imageUrlsInput.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean),
    description: document.getElementById("product-description").value.trim(),
    specs: document.getElementById("product-specs").value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
    origin: document.getElementById("product-origin").value.trim(),
  };
}

function buildProductFormData() {
  const values = getProductFormData();
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    formData.append(key, key === "imageUrls" ? JSON.stringify(value) : String(value));
  }
  [...imageFilesInput.files].forEach((file) => formData.append("galleryFiles", file));
  return formData;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const submitButton = loginForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = "Signing in…";

  const formData = new FormData(loginForm);
  try {
    const result = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });
    showDashboard(result.username);
    await loadProducts();
  } catch (error) {
    loginError.textContent = error.message;
    loginError.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});

productForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  formSubmitButton.disabled = true;
  const id = productIdInput.value;
  try {
    await apiRequest(id ? `/api/admin/products/${encodeURIComponent(id)}` : "/api/admin/products", {
      method: id ? "PUT" : "POST",
      body: buildProductFormData(),
    });
    resetProductForm();
    showMessage(id ? "Product updated." : "Product added to the catalogue.");
    await loadProducts();
  } catch (error) {
    showRequestError(error);
  } finally {
    formSubmitButton.disabled = false;
  }
});

productsTableBody.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action][data-id]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const product = products.find((item) => Number(item.id) === id);
  if (!product) return;

  if (button.dataset.action === "edit") {
    editProduct(product);
    return;
  }

  if (button.dataset.action === "delete" && window.confirm(`Remove “${product.name}” from the catalogue?`)) {
    button.disabled = true;
    try {
      await apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (Number(productIdInput.value) === id) resetProductForm();
      showMessage("Product removed from the catalogue.");
      await loadProducts();
    } catch (error) {
      showRequestError(error);
    } finally {
      button.disabled = false;
    }
  }
});

document.getElementById("new-product-btn").addEventListener("click", () => {
  resetProductForm();
  document.getElementById("product-name").focus();
  document.getElementById("editor-card").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.getElementById("cancel-edit-btn").addEventListener("click", resetProductForm);
document.getElementById("reset-product-btn").addEventListener("click", resetProductForm);
productSearch.addEventListener("input", renderProducts);
imageUrlsInput.addEventListener("input", renderImagePreview);
imageFilesInput.addEventListener("change", renderImagePreview);

imagePreview.addEventListener("click", (event) => {
  const removeUrlButton = event.target.closest("button[data-remove-url]");
  if (removeUrlButton) {
    const imageUrls = imageUrlsInput.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
    imageUrls.splice(Number(removeUrlButton.dataset.removeUrl), 1);
    imageUrlsInput.value = imageUrls.join("\n");
    renderImagePreview();
    return;
  }

  const removeFileButton = event.target.closest("button[data-remove-file]");
  if (removeFileButton) {
    const files = [...imageFilesInput.files].filter((file, index) => index !== Number(removeFileButton.dataset.removeFile));
    const transfer = new DataTransfer();
    files.forEach((file) => transfer.items.add(file));
    imageFilesInput.files = transfer.files;
    renderImagePreview();
  }
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  try {
    await apiRequest("/api/auth/logout", { method: "POST", body: "{}" });
  } catch {
    // Clear the local dashboard view even if the session has already expired.
  }
  products = [];
  loginForm.reset();
  showLogin();
});

renderImagePreview();

async function initializeDashboard() {
  try {
    let catalogMode;
    try {
      catalogMode = await apiRequest("/api/catalog-mode", { cache: "no-store" });
    } catch (error) {
      if (error.status !== 404) throw error;
      catalogMode = { mode: "git", writable: false };
    }
    if (!catalogMode.writable) {
      document.getElementById("git-panel").hidden = false;
      return;
    }
    const session = await apiRequest("/api/auth/session", { cache: "no-store" });
    if (!session.authenticated) {
      showLogin();
      return;
    }
    showDashboard(session.username);
    await loadProducts();
  } catch (error) {
    showLogin(error.message || "Could not connect to the catalogue server.");
  }
}

initializeDashboard();
