import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicDir = path.resolve(__dirname, 'public');
const distDir = path.resolve(__dirname, 'dist');
const isDev =
  process.env.NODE_ENV === 'development' || process.env.npm_lifecycle_event === 'dev';
const isProduction =
  !isDev && (process.env.NODE_ENV === 'production' || fs.existsSync(path.join(distDir, 'index.html')));
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function startServer() {
  const app = express();

  const staticRoot = isProduction ? distDir : publicDir;
  const assetLinksPath = path.join(staticRoot, '.well-known', 'assetlinks.json');

  // Serve Android Digital Asset Links before Vite middleware and any SPA fallback.
  // Explicitly allow dotfiles and force JSON Content-Type so TWA verification succeeds.
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const fileToServe = fs.existsSync(assetLinksPath)
      ? assetLinksPath
      : path.join(publicDir, '.well-known', 'assetlinks.json');

    if (!fs.existsSync(fileToServe)) {
      res.status(404).type('application/json; charset=utf-8').send('[]');
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).sendFile(fileToServe, { dotfiles: 'allow' });
  });

  // Also expose other files under /.well-known/ with dotfiles allowed before SPA fallback.
  app.use(
    '/.well-known',
    express.static(path.join(staticRoot, '.well-known'), {
      dotfiles: 'allow',
      fallthrough: true,
    })
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        dotfiles: 'allow',
        index: 'index.html',
      })
    );

    // SPA fallback for client routes only (never intercept /.well-known/)
    app.get('*', (req, res) => {
      if (req.path.startsWith('/.well-known/')) {
        res.status(404).type('application/json; charset=utf-8').send('{"error":"Not found"}');
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
