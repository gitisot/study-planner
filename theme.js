(() => {
  const themeKey = 'study-planner.theme';
  const root = document.documentElement;

  try {
    if (localStorage.getItem(themeKey) === 'dark') {
      root.dataset.theme = 'dark';
    }
  } catch {
    // Keep the light theme when browser storage is unavailable.
  }

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#theme-toggle');

    function updateButton() {
      const dark = root.dataset.theme === 'dark';
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.title = dark ? 'Açık moda geç' : 'Karanlık moda geç';
    }

    updateButton();
    toggle.hidden = false;

    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = theme;
      updateButton();

      try {
        localStorage.setItem(themeKey, theme);
      } catch {
        // The selected theme still applies to this page.
      }
    });
  });
})();
