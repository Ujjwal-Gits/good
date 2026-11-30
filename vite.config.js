import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Same routes as vercel.json, for `npm run dev` / `npm run preview`: /rajdwar/<names> and /chitra/<names>.
const routes = () => {
  const rewrite = (req, _res, next) => {
    const m = req.url.match(/^\/(rajdwar|chitra)\/[^/?]+\/?(\?.*)?$/);
    if (m) req.url = `/${m[1]}.html${m[2] || ''}`;
    next();
  };
  return { name: 'routes', configureServer(s) { s.middlewares.use(rewrite); }, configurePreviewServer(s) { s.middlewares.use(rewrite); } };
};

export default defineConfig({
  plugins: [routes()],
  build: {
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        rajdwar: resolve(import.meta.dirname, 'rajdwar.html'),
        chitra: resolve(import.meta.dirname, 'chitra.html'),
      },
    },
  },
});
