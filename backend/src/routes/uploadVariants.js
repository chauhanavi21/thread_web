import { randomUUID } from 'node:crypto';
import { access, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { dataDir } from '../db.js';
import { HttpError } from '../http.js';
import { encodePhoto, photoWidths, uploadVariantPrefix } from '../imageEncoding.js';

export const UPLOAD_DIR = path.join(dataDir, 'uploads');
const variantDir = path.join(dataDir, 'upload-variants', path.basename(uploadVariantPrefix));
const rendering = new Map();
const router = Router();

async function renderVariant(name, width, target) {
  let original;
  try {
    original = await readFile(path.join(UPLOAD_DIR, name));
  } catch (error) {
    if (error.code === 'ENOENT') throw new HttpError(404, 'Photo not found.');
    throw error;
  }

  let bytes;
  try {
    ({ data: bytes } = await encodePhoto(original, width));
  } catch {
    throw new HttpError(422, 'A responsive version of this photo is unavailable.');
  }

  await mkdir(variantDir, { recursive: true });
  const temporary = path.join(variantDir, `${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, bytes, { flag: 'wx' });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}

router.get('/:name/:size', async (req, res) => {
  const { name, size } = req.params;
  const width = Number(size.slice(0, -5));
  if (!/^[a-f0-9]{24}\.(jpg|png|webp)$/.test(name) || !photoWidths.includes(width) || size !== `${width}.webp`) {
    throw new HttpError(404, 'Photo not found.');
  }

  const target = path.join(variantDir, `${name}.${size}`);
  try {
    await access(target);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    if (!rendering.has(target)) {
      rendering.set(target, renderVariant(name, width, target).finally(() => rendering.delete(target)));
    }
    await rendering.get(target);
  }
  res.sendFile(target, {
    maxAge: '1y',
    immutable: true,
    headers: { 'X-Content-Type-Options': 'nosniff' },
  });
});

export default router;
