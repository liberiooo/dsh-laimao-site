import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const file = 'client.js';
const source = readFileSync(file, 'utf8');
const next = source.replace(/const PLUGIN_VERSION = '[^']*';/, `const PLUGIN_VERSION = '${pkg.version}';`);
if (next === source) {
  console.warn('PLUGIN_VERSION not found in client.js');
} else {
  writeFileSync(file, next);
  console.log(`client PLUGIN_VERSION -> ${pkg.version}`);
}
