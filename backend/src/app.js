import express from 'express';
import cors from 'cors';
import { HttpError } from './http.js';
import productsRouter from './routes/products.js';
import authRouter from './routes/auth.js';
import ordersRouter from './routes/orders.js';
import siteRouter from './routes/site.js';
import adminRouter from './routes/admin.js';
import uploadVariants, { UPLOAD_DIR } from './routes/uploadVariants.js';
import { uploadVariantPrefix } from './imageEncoding.js';
import { adminReturnsRouter, customerReturnsRouter } from './routes/returns.js';
import counterSalesRouter from './routes/counterSales.js';
import inventoryRouter from './routes/inventory.js';
import pickupsRouter from './routes/pickups.js';
import { expirePickupReservations } from './pickup.js';

export const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',') }));
app.use(uploadVariantPrefix, uploadVariants);
app.use('/api/uploads', express.static(UPLOAD_DIR, { index: false, maxAge: '7d', immutable: true, setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff') }));
app.use(express.json({ limit: '50kb' }));
// Expire holds before answering reads or attempting any stock mutation.
app.use('/api', (_req, _res, next) => { expirePickupReservations(); next(); });

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/products', productsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/admin/counter-sales', counterSalesRouter);
app.use('/api/admin/pickups', pickupsRouter);
app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/returns', customerReturnsRouter);
app.use('/api/admin/returns', adminReturnsRouter);
app.use('/api/site', siteRouter);
app.use('/api/admin', adminRouter);
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found.')));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
