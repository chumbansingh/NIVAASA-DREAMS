import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export function inspectManifest(manifest, fileExists) {
  const entry = Object.entries(manifest).find(([key, item]) => key === 'index.html' && item.isEntry);
  if (!entry) throw new Error('The index.html entry is missing from the Vite manifest.');
  const staticGraph = new Set();
  const reachable = new Set();
  function visit(key, seen, dynamic) {
    if (seen.has(key)) return;
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Missing manifest entry: ${key}`);
    seen.add(key);
    for (const dependency of chunk.imports || []) visit(dependency, seen, dynamic);
    if (dynamic) for (const dependency of chunk.dynamicImports || []) visit(dependency, seen, dynamic);
  }
  visit(entry[0], staticGraph, false);
  visit(entry[0], reachable, true);
  const initialFiles = new Set([...staticGraph].map(key => manifest[key].file));
  const workspaces = ['Profile', 'AdminDashboard', 'EngineerDashboard'];
  for (const name of workspaces) {
    const key = `src/pages/${name}.jsx`;
    const chunk = manifest[key];
    if (!chunk?.isDynamicEntry || !reachable.has(key) || initialFiles.has(chunk.file)) throw new Error(`${name} is not a deferred route chunk.`);
  }
  for (const chunk of Object.values(manifest)) {
    for (const file of [chunk.file, ...(chunk.css || []), ...(chunk.assets || [])]) {
      if (!file || !fileExists(file)) throw new Error(`Missing built asset: ${file}`);
    }
  }
  for (const file of ['index.html','robots.txt','theme-init.js','brand/architecture-640.webp','brand/architecture-960.webp','brand/architecture.webp','brand/nivaasa-logo.webp','brand/nav-logo-light.webp','brand/nav-logo-dark.webp']) {
    if (!fileExists(file)) throw new Error(`Missing public asset: ${file}`);
  }
  return { initialFiles: [...initialFiles], workspaces: workspaces.map(name => manifest[`src/pages/${name}.jsx`].file) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const dist = fileURLToPath(new URL('../dist/', import.meta.url));
    const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));
    const report = inspectManifest(manifest, file => existsSync(resolve(dist, file)) && statSync(resolve(dist, file)).isFile());
    const jsBytes = report.initialFiles.filter(file => /\.[cm]?js$/.test(file)).reduce((n, file) => n + statSync(resolve(dist, file)).size, 0);
    console.log('Build verification passed.');
    console.log('Initial JavaScript bytes (uncompressed):', jsBytes);
    console.log('Deferred workspace chunks:', report.workspaces.join(', '));
  } catch (error) {
    console.error('Build verification failed:', error.message);
    console.error('Run npm run build -- --manifest successfully before this check.');
    process.exitCode = 1;
  }
}
