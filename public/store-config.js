// Edit this file when setting up the catalogue for your business.
window.STORE_CONFIG = Object.freeze({
  name: "Kato Store",
  whatsappNumber: "256705207718", // International digits only, without + or spaces.
  whatsappDisplay: "0705 207 718",
  currency: "UGX",
  priceBands: [1000000, 5000000, 15000000], // Catalogue price filter limits.
});

(function applyStoreConfig() {
  const config = window.STORE_CONFIG;
  if (!/^\d{7,15}$/.test(config.whatsappNumber)) {
    throw new Error("STORE_CONFIG.whatsappNumber must contain 7–15 international digits.");
  }
  if (!Array.isArray(config.priceBands) || config.priceBands.length !== 3 ||
      config.priceBands.some((amount, index) => !Number.isFinite(amount) || amount <= 0 ||
        (index > 0 && amount <= config.priceBands[index - 1]))) {
    throw new Error("STORE_CONFIG.priceBands must contain three increasing positive numbers.");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const replacements = {
      "Kato Store": config.name,
      "0705 207 718": config.whatsappDisplay,
      UGX: config.currency,
    };
    const replaceStarterText = (value) => value.replace(
      /Kato Store|0705 207 718|UGX/g,
      (starter) => replacements[starter],
    );

    document.title = replaceStarterText(document.title);
    const textNodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (textNodes.nextNode()) {
      const node = textNodes.currentNode;
      if (!node.parentElement?.closest("script, style, noscript")) {
        node.nodeValue = replaceStarterText(node.nodeValue);
      }
    }
    document.querySelectorAll("[aria-label], [placeholder], [title]").forEach((element) => {
      for (const attribute of ["aria-label", "placeholder", "title"]) {
        if (element.hasAttribute(attribute)) {
          element.setAttribute(attribute, replaceStarterText(element.getAttribute(attribute)));
        }
      }
    });
    document.querySelectorAll("[data-whatsapp-link]").forEach((link) => {
      const message = link.dataset.whatsappMessage;
      link.href = `https://wa.me/${config.whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
    });
  });
})();
