import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePhoto, photoWidths, uploadVariantPrefix } from '../src/imageEncoding.js';

const frontend = fileURLToPath(new URL('../../frontend/', import.meta.url));
const products = path.join(frontend, 'public', 'images', 'products');
const output = path.join(frontend, 'public', 'images', 'responsive');
const catalog = {};
const generated = new Set();

await mkdir(output, { recursive: true });
for (const file of (await readdir(products)).sort()) {
  if (!/^[a-z0-9-]+\.jpg$/.test(file)) continue;
  const original = await readFile(path.join(products, file));
  const variants = new Map();
  for (const width of photoWidths) {
    const { data, info } = await encodePhoto(original, width);
    variants.set(info.width, data);
    if (info.width < width) break;
  }

  const digest = createHash('sha256');
  for (const data of variants.values()) digest.update(data);
  const base = `${path.parse(file).name}.${digest.digest('hex').slice(0, 16)}`;
  for (const [width, data] of variants) {
    const name = `${base}.${width}.webp`;
    await writeFile(path.join(output, name), data);
    generated.add(name);
  }
  catalog[`/images/products/${file}`] = { base: `/images/responsive/${base}`, widths: [...variants.keys()] };
}

const manifest = { catalog, uploads: { prefix: uploadVariantPrefix, widths: photoWidths } };
await writeFile(path.join(frontend, 'src', 'photo-variants.json'), JSON.stringify(manifest, null, 2) + '\n');
for (const file of await readdir(output)) {
  if (/^[a-z0-9-]+\.[a-f0-9]{16}\.\d+\.webp$/.test(file) && !generated.has(file)) {
    await rm(path.join(output, file));
  }
}
console.log(`Prepared ${generated.size} WebP images for ${Object.keys(catalog).length} product photos.`);
