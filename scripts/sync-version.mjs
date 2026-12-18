import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const file = 'client.js';
const source = readFileSync(file, 'utf8');
const marker = /const PLUGIN_VERSION = '[^']*';/;
if (!marker.test(source)) {
  console.warn('PLUGIN_VERSION not found in client.js');
} else {
  const next = source.replace(marker, `const PLUGIN_VERSION = '${pkg.version}';`);
  writeFileSync(file, next);
  console.log(`client PLUGIN_VERSION -> ${pkg.version}`);
}
