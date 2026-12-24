/* Synchronous, same-origin theme bootstrap; compatible with script-src 'self'. */
(() => {
  let theme;
  try { theme = window.localStorage.getItem('nivaasa.theme'); } catch { /* Storage may be disabled. */ }
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c1422' : '#0f3276');
})();
