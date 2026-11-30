import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { getAdminToken } from './helpers.js';

test('shareable size and colour filters respond to a counter sellout without changing a selected variant', async ({ page, context, request }) => {
  const headers = { Authorization: `Bearer ${await getAdminToken(request)}` };
  const id = randomUUID();
  const search = `Fit check ${id.slice(0, 8)}`;
  async function createProduct(suffix, blackMedium) {
    const response = await request.post('/api/admin/products', {
      headers,
      data: {
        slug: `fit-check-${id}-${suffix}`,
        name: `${search} ${suffix}`,
        category: 'men',
        type: 't-shirts',
        description: 'Fictional catalogue fixture.',
        priceCents: 2500,
        variants: [
          { color: 'Black', colorHex: '#1c1c1e', size: 'M', stock: blackMedium },
          { color: 'Black', colorHex: '#1c1c1e', size: 'L', stock: 3 },
          { color: 'Cream', colorHex: '#f1e8d4', size: 'M', stock: 3 },
        ],
      },
    });
    expect(response.status()).toBe(201);
    return response.json();
  }
  const available = await createProduct('available', 1);
  const split = await createProduct('split', 0);
  const connected = (browserPage) => browserPage.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/inventory/events' && response.ok(),
  );

  const firstConnection = connected(page);
  const searchParams = new URLSearchParams({ q: search, category: 'men', type: 't-shirts', sort: 'price-asc' });
  await page.goto('/shop?' + searchParams);
  await firstConnection;
  const productHeading = (browserPage, product) => browserPage.getByRole('heading', { name: product.name, exact: true });
  await expect(productHeading(page, available)).toBeVisible();
  await expect(productHeading(page, split)).toBeVisible();
  await page.getByRole('combobox', { name: 'Size', exact: true }).selectOption('M');
  await page.getByRole('combobox', { name: 'Colour', exact: true }).selectOption('Black');
  await expect(page.getByText('Black · M in stock')).toHaveCount(1);
  await expect(productHeading(page, split)).toHaveCount(0);

  const shared = await context.newPage();
  const secondConnection = connected(shared);
  await shared.goto(page.url());
  await secondConnection;
  await expect(shared.getByRole('combobox', { name: 'Size', exact: true })).toHaveValue('M');
  await expect(shared.getByRole('combobox', { name: 'Colour', exact: true })).toHaveValue('Black');
  await expect(productHeading(shared, available)).toBeVisible();
  await expect(productHeading(shared, split)).toHaveCount(0);
  expect(await shared.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await productHeading(page, available).getByRole('link').click();
  const colours = page.getByRole('group', { name: /^Colour:/ });
  const medium = page.getByRole('button', { name: 'M', exact: true });
  await expect(medium).toHaveAttribute('aria-pressed', 'true');
  await expect(colours.getByRole('button', { name: 'Black', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Only 1 left in Black, M.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add to bag', exact: true })).toBeEnabled();

  const matchingVariant = available.variants.find(({ color, size }) => color === 'Black' && size === 'M');
  const sale = await request.post('/api/admin/counter-sales', {
    headers: { ...headers, 'Idempotency-Key': randomUUID() },
    data: { items: [{ variantId: matchingVariant.id, qty: 1 }], cashReceivedCents: 2500, expectedTotalCents: 2500 },
  });
  expect(sale.status(), await sale.text()).toBe(201);
  await expect(shared.getByText('No pieces are in stock for these filters.')).toBeVisible();
  await expect(productHeading(shared, available)).toHaveCount(0);
  await expect(medium).toBeDisabled();
  await expect(medium).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Sold out', exact: true })).toBeDisabled();

  await page.reload();
  await expect(medium).toBeDisabled();
  await expect(medium).toHaveAttribute('aria-pressed', 'true');
  await colours.getByRole('button', { name: 'Cream', exact: true }).click();
  await expect(medium).toBeEnabled();
  await expect(medium).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Add to bag', exact: true })).toBeEnabled();

  await shared.getByRole('button', { name: 'Clear size and colour', exact: true }).click();
  await expect(productHeading(shared, available)).toBeVisible();
  await expect(productHeading(shared, split)).toBeVisible();
  expect(new URL(shared.url()).searchParams.toString()).toBe(searchParams.toString());
  await shared.close();
});
