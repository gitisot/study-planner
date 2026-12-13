(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('#theme-toggle');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let theme = root.dataset.theme === 'dark' ? 'dark' : 'light';

  function renderTheme() {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.title = dark ? 'Açık moda geç' : 'Karanlık moda geç';
  }

  renderTheme();
  toggle.hidden = false;

  toggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';

    try {
      localStorage.setItem(root.dataset.themeKey, theme);
    } catch {
      // The selected theme still applies to this page.
    }

    if (!reducedMotion.matches && typeof document.startViewTransition === 'function') {
      document.startViewTransition(renderTheme);
    } else {
      renderTheme();
    }
  });
})();
