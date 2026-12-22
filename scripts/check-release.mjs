// Run before any public launch: concept mockups must never go out as real products.
import { readFileSync } from 'node:fs';

const config = readFileSync(new URL('../src/data/packaging.ts', import.meta.url), 'utf8');
const concepts = [...config.matchAll(/status: 'concept', src: (\w+)/g)].map((m) => m[1]);

if (concepts.length) {
  console.error(`Not ready to publish: concept packaging is still in use for ${concepts.join(', ')}.`);
  console.error('Replace it in src/data/packaging.ts with approved product photography (status: "photo").');
  process.exit(1);
}
console.log('No concept packaging in use.');
