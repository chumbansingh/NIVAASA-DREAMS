import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { THEME_KEY, savedTheme, resolveTheme, applyTheme, persistTheme } from '../src/services/theme.js';
import { observeHomeMotion } from '../src/services/homeMotion.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
function fakeBrowser(value = null, dark = false) {
  const store = new Map(value === null ? [] : [[THEME_KEY, value]]);
  return {
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, next) => store.set(key, next) },
    matchMedia: () => ({ matches: dark })
  };
}
function fakeDoc() {
  const doc = { documentElement: { dataset: {}, style: {} }, meta: {} };
  doc.querySelector = () => ({ setAttribute: (key, value) => { doc.meta[key] = value; } });
  return doc;
}
test('explicit preference overrides system and invalid stored values do not', () => {
  assert.equal(resolveTheme(fakeBrowser('dark', false)), 'dark');
  assert.equal(resolveTheme(fakeBrowser('light', true)), 'light');
  assert.equal(resolveTheme(fakeBrowser('invalid', true)), 'dark');
  assert.equal(resolveTheme(fakeBrowser(null, false)), 'light');
});
test('theme choice persists and storage failures do not prevent rendering', () => {
  const browser = fakeBrowser();
  assert.equal(persistTheme(browser, 'dark'), true);
  assert.equal(savedTheme(browser), 'dark');
  assert.equal(persistTheme(browser, 'unknown'), false);
  assert.equal(savedTheme(browser), 'dark');
  const blocked = { get localStorage() { throw new Error('blocked'); }, matchMedia: () => ({ matches: true }) };
  assert.equal(resolveTheme(blocked), 'dark');
  assert.equal(persistTheme(blocked, 'light'), false);
});
test('early bootstrap matches application policy and updates native color scheme', () => {
  for (const value of [null, 'light', 'dark', 'invalid']) for (const dark of [false, true]) {
    const browser = fakeBrowser(value, dark);
    const document = fakeDoc();
    vm.runInNewContext(read('public/theme-init.js'), { window: browser, document });
    assert.equal(document.documentElement.dataset.theme, resolveTheme(browser));
    const expected = fakeDoc();
    applyTheme(expected, resolveTheme(browser));
    assert.deepEqual(document, { ...expected, querySelector: document.querySelector });
  }
});
test('the same-origin bootstrap executes before the application module', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('src="/theme-init.js"') > 0);
  assert.ok(html.indexOf('src="/theme-init.js"') < html.indexOf('src="/src/main.jsx"'));
  assert.doesNotMatch(html, /<script\b[^>]*\basync\b/);
  assert.match(read('src/components/Navbar.jsx'), /<ThemeToggle\s*\/>/);
  assert.match(read('src/components/ThemeToggle.jsx'), /aria-pressed=\{dark\}/);
});
test('observer animates each item once, and disconnects on unmount', () => {
  const seen = [], removed = [], classes = [];
  let callback, disconnected = false;
  const element = { classList: { add: name => classes.push(name) } };
  const root = { querySelectorAll: selector => { assert.equal(selector, '[data-nd-reveal]'); return [element]; } };
  const browser = { matchMedia: () => ({ matches: false }), IntersectionObserver: class {
    constructor(fn) { callback = fn; }
    observe(item) { seen.push(item); }
    unobserve(item) { removed.push(item); }
    disconnect() { disconnected = true; }
  } };
  const cleanup = observeHomeMotion(root, browser);
  assert.deepEqual(seen, [element]);
  callback([{ target: element, isIntersecting: false }]);
  assert.equal(classes.length, 0);
  callback([{ target: element, isIntersecting: true }]);
  assert.deepEqual(classes, ['nd-revealed']);
  assert.deepEqual(removed, [element]);
  cleanup();
  assert.equal(disconnected, true);
});
test('reduced motion and unsupported observers leave content accessible', () => {
  const root = { querySelectorAll() { throw new Error('should not observe'); } };
  observeHomeMotion(root, {})();
  observeHomeMotion(root, { IntersectionObserver: class {}, matchMedia: () => ({ matches: true }) })();
  const motion = read('src/styles/Motion.css');
  assert.match(motion, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(motion, /opacity:\s*0\s*[;}]/);
});
function luminance(hex) {
  const channels = hex.match(/[\da-f]{2}/gi).map(value => parseInt(value, 16) / 255)
    .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
}
function ratio(a, b) {
  const sorted = [luminance(a), luminance(b)].sort((x,y) => y-x);
  return (sorted[0] + .05) / (sorted[1] + .05);
}
test('the core text, action and status token pairs meet 4.5:1 contrast', () => {
  const colors = css => Object.fromEntries([...css.matchAll(/(--nd-[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(m => [m[1],m[2]]));
  const theme = read('src/styles/Theme.css');
  const light = { ...colors(read('src/styles/DesignSystem.css').split('html {')[0]), ...colors(theme.split(':root[data-theme="dark"]')[0]), '--nd-paper':'#ffffff' };
  const dark = { ...light, ...colors(theme.split(':root[data-theme="dark"] {')[1].split('}')[0]) };
  for (const mode of [light,dark]) {
    for (const fg of ['--nd-ink','--nd-muted','--nd-blue','--nd-navy']) for (const bg of ['--nd-paper','--nd-surface','--nd-ice']) assert.ok(ratio(mode[fg],mode[bg])>=4.5, `${fg}/${bg}`);
    for (const state of ['info','success','error']) assert.ok(ratio(mode[`--nd-${state}-ink`],mode[`--nd-${state}-bg`])>=4.5, state);
    for (const key of ['--nd-action','--nd-action-hover']) assert.ok(ratio('#ffffff',mode[key])>=4.5,key);
  }
});
