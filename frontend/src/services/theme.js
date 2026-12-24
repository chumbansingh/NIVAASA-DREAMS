export const THEME_KEY = 'nivaasa.theme';
export const THEME_QUERY = '(prefers-color-scheme: dark)';

export function savedTheme(browser) {
  try {
    const value = browser.localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch { return null; }
}

export function resolveTheme(browser) {
  return savedTheme(browser) ?? (browser.matchMedia?.(THEME_QUERY).matches ? 'dark' : 'light');
}

export function applyTheme(doc, theme) {
  if (theme !== 'light' && theme !== 'dark') return;
  doc.documentElement.dataset.theme = theme;
  doc.documentElement.style.colorScheme = theme;
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0c1422' : '#0f3276');
}

export function persistTheme(browser, theme) {
  if (theme !== 'light' && theme !== 'dark') return false;
  try { browser.localStorage.setItem(THEME_KEY, theme); return true; }
  catch { return false; }
}
