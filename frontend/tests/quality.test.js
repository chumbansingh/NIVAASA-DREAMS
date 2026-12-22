import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { applyPageMetadata, pageMetadata, projectPageMetadata } from '../src/services/pageMetadata.js';

function fakeDocument() {
  const elements = [];
  return { title: '', elements, head: {
    querySelector(selector) {
      const [, attribute, name] = selector.match(/^meta\[(\w+)="([^"]+)"\]$/);
      return elements.find(e => e.attributes[attribute] === name);
    },
    appendChild(element) { elements.push(element); },
  }, createElement(tag) {
    assert.equal(tag, 'meta');
    return { attributes: {}, setAttribute(key, value) { this.attributes[key] = value; } };
  } };
}

test('public routes have distinct descriptive and indexable metadata', () => {
  const paths = ['/', '/about', '/services', '/projects', '/projects/42', '/contact', '/consultation'];
  const entries = paths.map(pageMetadata);
  assert.equal(new Set(entries.map(e => e.title)).size, paths.length);
  for (const entry of entries) { assert.equal(entry.indexable, true); assert.ok(entry.title.includes('Nivaasa Dreams')); assert.ok(entry.description.length > 25); }
});

test('account, workspace, unknown and malformed project routes are noindex', () => {
  for (const path of ['/login','/register','/profile','/engineer/dashboard','/admin','/admin/dashboard','/admin/users','/ADMIN/dashboard/','/unknown','/projects/no','/projects/0','/projects/2147483648']) assert.equal(pageMetadata(path).indexable, false, path);
});

test('case-insensitive routes and trailing slash normalize consistently', () => {
  assert.deepEqual(pageMetadata('/SERVICES/'), pageMetadata('/services'));
  assert.deepEqual(pageMetadata('/PROFILE/'), pageMetadata('/profile'));
});

test('route metadata updates existing elements and clears private robots state', () => {
  const doc = fakeDocument();
  applyPageMetadata(doc, pageMetadata('/admin/dashboard'));
  const robots = doc.head.querySelector('meta[name="robots"]');
  assert.equal(robots.attributes.content, 'noindex, nofollow');
  applyPageMetadata(doc, pageMetadata('/services'));
  assert.equal(doc.elements.length, 4);
  assert.equal(robots.attributes.content, 'index, follow');
  assert.equal(doc.title, pageMetadata('/services').title);
  assert.equal(doc.head.querySelector('meta[property="og:title"]').attributes.content, doc.title);
  assert.equal(doc.head.querySelector('meta[name="description"]').attributes.content, pageMetadata('/services').description);
});

test('project title uses only public title and unavailable records are noindex', () => {
  const meta = projectPageMetadata({ title: 'Published project', client_name: 'Private client', description: 'Other field' });
  assert.equal(meta.title, 'Published project | Nivaasa Dreams');
  assert.equal(JSON.stringify(meta).includes('Private client'), false);
  assert.equal(projectPageMetadata(null, 404).indexable, false);
  assert.equal(projectPageMetadata(null, 400).indexable, false);
});

test('home is eager and every other page is lazy-loaded behind the error boundary', () => {
  const source = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.match(source, /import Home from '\.\/pages\/Home\.jsx'/);
  for (const name of ['About','Services','Projects','ProjectDetails','Contact','Consultation','Login','Register','Profile','EngineerDashboard','AdminDashboard']) {
    assert.ok(source.includes(`const ${name} = lazy(() => import('./pages/${name}.jsx'))`), name);
    assert.ok(!source.includes(`import ${name} from`), name);
  }
  assert.match(source, /<RouteErrorBoundary key=\{pathname\}><Suspense fallback=/);
  assert.match(source, /<ProtectedRoute roles=\{\['engineer'\]\}><EngineerDashboard/);
  assert.match(source, /<ProtectedRoute roles=\{\['admin'\]\}><AdminDashboard/);
});

test('responsive hero sources exist and retain the desktop fallback', () => {
  for (const size of ['-640', '-960', '']) assert.ok(existsSync(new URL(`../public/brand/architecture${size}.webp`, import.meta.url)));
  const home = readFileSync(new URL('../src/pages/Home.jsx', import.meta.url), 'utf8');
  assert.match(home, /architecture-640\.webp 640w/);
  assert.match(home, /architecture-960\.webp 960w/);
  assert.match(home, /architecture\.webp 1800w/);
  assert.match(home, /fetchPriority="high"/);
});

test('build manifest checker verifies deferred staff/client chunks and missing assets', async () => {
  const { inspectManifest } = await import('../scripts/verify-build.mjs');
  const names = ['Profile','AdminDashboard','EngineerDashboard'];
  const keys = names.map(name => `src/pages/${name}.jsx`);
  const manifest = { 'index.html': { isEntry: true, file: 'assets/main.js', imports: ['_shared.js'], dynamicImports: keys }, '_shared.js': { file: 'assets/shared.js' } };
  for (const [i,key] of keys.entries()) manifest[key] = { isDynamicEntry: true, file: `assets/workspace${i}.js`, imports: ['_shared.js'] };
  const result = inspectManifest(manifest, () => true);
  assert.deepEqual(result.initialFiles, ['assets/main.js','assets/shared.js']);
  assert.equal(result.workspaces.length, 3);
  assert.throws(() => inspectManifest(manifest, file => file !== 'robots.txt'), /Missing public asset: robots.txt/);
  assert.throws(() => inspectManifest(manifest, file => file !== 'assets/shared.js'), /Missing built asset/);
  manifest['index.html'].imports.push(keys[1]);
  assert.throws(() => inspectManifest(manifest, () => true), /AdminDashboard is not a deferred route chunk/);
});
