import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { observeHomeMotion } from '../src/services/homeMotion.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('compact logo assets exist in both themes and share intrinsic proportions', () => {
  const nav = read('src/components/Navbar.jsx');
  const css = read('src/styles/Header.css');
  for (const mode of ['light', 'dark']) {
    const file = new URL(`../public/brand/nav-logo-${mode}.webp`, import.meta.url);
    assert.ok(statSync(file).size < 65000);
    assert.match(nav, new RegExp(`nav-logo-${mode}\\.webp`));
  }
  assert.equal((nav.match(/width="480" height="144"/g) || []).length, 2);
  assert.match(css, /aspect-ratio: 10 \/ 3/);
  assert.match(css, /data-theme="dark"[^\n]+nd-brand-logo--light[^\n]+display: none/);
  assert.match(css, /data-theme="dark"[^\n]+nd-brand-logo--dark[^\n]+display: block/);
});

test('header retains account destinations, password restriction, theme and mobile controls', () => {
  const nav = read('src/components/Navbar.jsx');
  for (const path of ['/account/profile', '/change-password', '/consultation', '/login']) assert.ok(nav.includes(path));
  assert.match(nav, /dashboardPath\(user\?\.role\)/);
  assert.match(nav, /!user\.password_change_required && <Link to="\/account\/profile"/);
  assert.match(nav, /await logout\(\)/);
  assert.match(nav, /Sign out on all devices/);
  assert.match(nav, /<ThemeToggle\s*\/>/);
  assert.match(nav, /aria-expanded=\{open\}/);
  assert.match(nav, /querySelector\('a'\)\?\.focus/);
  assert.match(nav, /document\.addEventListener\('pointerdown', dismiss\)/);
  assert.match(nav, /accountToggle\.current\?\.focus\(\)/);
  assert.match(nav, /menuToggle\.current\?\.focus\(\)/);
  assert.match(nav, /user\?\.role === 'engineer' \? workspace/);
});

test('scroll restoration leaves visible and above-viewport content unmodified', () => {
  const make = top => {
    const classes = new Set();
    return { classes, getBoundingClientRect: () => ({ top }), classList: {
      contains: name => classes.has(name), add: name => classes.add(name), remove: name => classes.delete(name)
    } };
  };
  const above = make(-20), visible = make(300), below = make(900);
  let callback;
  const observed = [], unobserved = [];
  const cleanup = observeHomeMotion({ querySelectorAll: () => [above,visible,below] }, {
    innerHeight: 800, matchMedia: () => ({ matches: false }),
    IntersectionObserver: class {
      constructor(fn) { callback = fn; }
      observe(e) { observed.push(e); }
      unobserve(e) { unobserved.push(e); }
      disconnect() {}
    }
  });
  assert.deepEqual(observed, [below]);
  assert.equal(above.classes.size + visible.classes.size, 0);
  assert.equal(below.classes.has('nd-reveal-ready'), true);
  callback([{target:below, isIntersecting:true}]);
  assert.equal(below.classes.has('nd-revealed'), true);
  assert.deepEqual(unobserved, [below]);
  cleanup();
  assert.equal(below.classes.has('nd-reveal-ready'), false);
});

test('hero retains accessible image priority and reduced-motion support', () => {
  const home = read('src/pages/Home.jsx');
  const motion = read('src/styles/Motion.css');
  assert.equal((home.match(/className="nd-hero-line"/g) || []).length, 3);
  assert.match(home, /fetchPriority="high"/);
  assert.match(motion, /nd-r4-headline \.86s/);
  assert.match(motion, /nd-r4-image 1\.55s/);
  assert.match(motion, /prefers-reduced-motion: reduce/);
  assert.match(motion, /:focus-within/);
  assert.doesNotMatch(motion, /opacity:\s*0\s*[;}]/);
});
