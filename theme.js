/** Shared light and dark appearance for the storefront and admin page. */
(() => {
  const storageKey = 'kato-store-theme';
  const preference = window.matchMedia('(prefers-color-scheme: dark)');

  function savedTheme() {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }

  function applyTheme(theme) {
    const current = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = current;
    document.documentElement.style.colorScheme = current;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = current === 'dark' ? '#0e1422' : '#f5f3f1';
    document.querySelectorAll('.theme-toggle').forEach(button => {
      const next = current === 'dark' ? 'light' : 'dark';
      button.setAttribute('aria-label', `Switch to ${next} theme`);
      button.setAttribute('title', `Switch to ${next} theme`);
      button.setAttribute('aria-pressed', String(current === 'dark'));
      button.querySelector('.theme-icon').textContent = current === 'dark' ? '☀' : '☾';
      button.querySelector('.theme-label').textContent = current === 'dark' ? 'Light' : 'Dark';
    });
  }

  applyTheme(savedTheme() || (preference.matches ? 'dark' : 'light'));

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(document.documentElement.dataset.theme);
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(storageKey, next); } catch { /* Appearance still changes for this page. */ }
        applyTheme(next);
      });
    });
  });

  preference.addEventListener('change', event => {
    if (!savedTheme()) applyTheme(event.matches ? 'dark' : 'light');
  });
})();
