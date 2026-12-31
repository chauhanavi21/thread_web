import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const directory = mkdtempSync(join(tmpdir(), 'threads-history-load-'));
process.env.THREADS_DATA_DIR = directory;
process.env.JWT_SECRET = 'threads-history-load-fixture-only';

let db;
let server;
try {
  const database = await import('../src/db.js');
  const { app } = await import('../src/app.js');
  const { signToken } = await import('../src/auth.js');
  db = database.db;
  const user = db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
  const customer = Number(user.run('Test Customer', 'history@example.test', 'unused', 'customer').lastInsertRowid);
  const archived = Number(user.run('Archive Customer', 'archive@example.test', 'unused', 'customer').lastInsertRowid);
  const product = db.prepare("INSERT INTO products (slug,name,category,type,description,price_cents) VALUES ('history-tee','History Tee','men','t-shirts','Synthetic product',2500)").run().lastInsertRowid;
  const variant = db.prepare("INSERT INTO variants (product_id,color,color_hex,size,stock) VALUES (?,'Cream','#eeeeee','M',100)").run(product).lastInsertRowid;
  const order = db.prepare(`INSERT INTO orders (user_id,subtotal_cents,shipping_cents,total_cents,status,ship_name,ship_address,ship_city,ship_zip,completed_at)
    VALUES (?,2500,0,2500,'delivered','Example Name','12 Example Street','Example City','12345',?)`);
  const item = db.prepare(`INSERT INTO order_items (order_id,product_id,variant_id,name,color,color_hex,size,price_cents,qty)
    VALUES (?,?,?,'History Tee','Cream','#eeeeee','M',2500,1)`);
  const completedAt = new Date().toISOString();
  const ownOrders = 80;
  const archiveOrders = 25_000;
  database.transaction(() => {
    for (let i = 0; i < archiveOrders + ownOrders; i++) {
      const { lastInsertRowid } = order.run(i < archiveOrders ? archived : customer, completedAt);
      item.run(lastInsertRowid, product, variant);
    }
  });
  console.log(db.prepare('EXPLAIN QUERY PLAN SELECT * FROM order_items WHERE order_id=? ORDER BY id').all(1).map(({ detail }) => detail).join(' / '));
  console.log(db.prepare("EXPLAIN QUERY PLAN SELECT id FROM orders WHERE user_id=? AND channel='online' ORDER BY id DESC").all(customer).map(({ detail }) => detail).join(' / '));

  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api/orders`;
  const headers = { Authorization: `Bearer ${signToken({ id: customer })}` };
  async function read() {
    const started = performance.now();
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    assert.equal(response.status, 200);
    const orders = await response.json();
    assert.equal(orders.length, ownOrders);
    assert.equal(orders[0].id, archiveOrders + ownOrders);
    assert.equal(orders.at(-1).id, archiveOrders + 1);
    assert.ok(orders.every(({ items }) => items.length === 1 && items[0].name === 'History Tee'));
    return performance.now() - started;
  }
  const clients = 4;
  const requests = 32;
  for (let i = 0; i < clients; i++) await read();
  const started = performance.now();
  const timings = [];
  const workers = Array.from({ length: clients }, async () => {
    for (let i = 0; i < requests / clients; i++) timings.push(await read());
  });
  const results = await Promise.allSettled(workers);
  const failed = results.find((result) => result.status === 'rejected');
  if (failed) throw failed.reason;
  const throughput = requests * 1000 / (performance.now() - started);
  timings.sort((a, b) => a - b);
  const p95 = timings[Math.ceil(timings.length * 0.95) - 1];
  console.log(`${requests} successful requests at ${clients} concurrent clients, p95 ${p95.toFixed(2)} ms, ${throughput.toFixed(1)} requests/s`);
} finally {
  if (server?.listening) await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  db?.close();
  assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
  rmSync(directory, { recursive: true, force: true });
}
