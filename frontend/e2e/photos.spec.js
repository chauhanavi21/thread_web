import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getAdminToken } from './helpers.js';

const loadedPhoto = (image) => image.evaluate((element) =>
  element.complete && element.naturalWidth > 0 ? new URL(element.currentSrc).pathname : ''
);

test('the shop prioritizes a responsive photo and lazily loads the rest', async ({ page, request }) => {
  await page.goto('/shop');
  const first = page.locator('main article img[fetchpriority="high"]');
  await expect(first).toHaveAttribute('loading', 'eager');
  await expect.poll(() => loadedPhoto(first)).toMatch(/^\/images\/responsive\/[^/]+\.webp$/);
  await expect(page.locator('main article img[loading="lazy"]').first()).toHaveAttribute('sizes', /^auto, /);
  const response = await request.get(await loadedPhoto(first));
  expect(response.headers()['content-type']).toBe('image/webp');
  expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
});

test('the product falls back to the original photo, then to a garment drawing', async ({ page }) => {
  await page.route('**/images/responsive/wrap-midi-dress.*.webp', (route) => route.abort());
  await page.goto('/product/wrap-midi-dress');
  const photo = page.locator('main img[fetchpriority="high"]');
  await expect.poll(() => loadedPhoto(photo)).toBe('/images/products/wrap-midi-dress.jpg');

  await page.route('**/images/products/wrap-midi-dress.jpg', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('img', { name: /^Wrap Midi Dress in / }).first()).toHaveJSProperty('tagName', 'svg');
});

test('replacing an upload publishes a new responsive URL with a warm browser cache', async ({ page, request }) => {
  const authorization = { Authorization: `Bearer ${await getAdminToken(request)}` };
  const product = {
    slug: `photo-${randomUUID()}`,
    name: 'Photo Fixture',
    category: 'men',
    type: 't-shirts',
    description: 'Product photo replacement fixture.',
    priceCents: 2500,
    variants: [{ color: 'Ink', colorHex: '#111111', size: 'M', stock: 5 }],
  };
  const upload = async (filename) => {
    const bytes = await readFile(new URL(`../public/images/products/${filename}`, import.meta.url));
    const response = await request.post('/api/admin/uploads', {
      headers: { ...authorization, 'Content-Type': 'image/jpeg' },
      data: bytes,
    });
    expect(response.status()).toBe(201);
    return (await response.json()).url;
  };

  const first = await upload('wrap-midi-dress.jpg');
  const created = await request.post('/api/admin/products', {
    headers: authorization,
    data: { ...product, image: first },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  await page.goto(`/product/${product.slug}`);
  const photo = page.locator('main img[fetchpriority="high"]');
  await expect.poll(() => loadedPhoto(photo)).toContain(`/api/uploads/responsive-v1/${path.basename(first)}/`);
  const firstVariant = await loadedPhoto(photo);

  const replacement = await upload('classic-trench.jpg');
  const updated = await request.put(`/api/admin/products/${id}`, {
    headers: authorization,
    data: { ...product, image: replacement },
  });
  expect(updated.ok()).toBeTruthy();
  await page.reload();
  await expect.poll(() => loadedPhoto(photo)).toContain(`/api/uploads/responsive-v1/${path.basename(replacement)}/`);
  expect(await loadedPhoto(photo)).not.toBe(firstVariant);
});
