import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import photoVariants from './src/photo-variants.json' with { type: 'json' };

const versionedPhotos = new Set(Object.values(photoVariants.catalog).flatMap(({ base, widths }) =>
  widths.map((width) => `${base}.${width}.webp`)
));

function cacheVersionedPhotos(server) {
  server.middlewares.use((req, res, next) => {
    if (versionedPhotos.has(req.url?.split('?')[0])) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    next();
  });
}

export default defineConfig({
  plugins: [react(), {
    name: 'cache-versioned-photos',
    configureServer: cacheVersionedPhotos,
    configurePreviewServer: cacheVersionedPhotos,
  }],
  server: {
    port: 5173,
    proxy: { '/api': process.env.THREADS_API_URL || 'http://localhost:4000' },
  },
});
