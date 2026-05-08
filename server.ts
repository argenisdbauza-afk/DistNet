import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // Mock database (local file)
  const VERSIONS_FILE = path.join(process.cwd(), 'versions.json');
  if (!fs.existsSync(VERSIONS_FILE)) {
    fs.writeFileSync(VERSIONS_FILE, JSON.stringify([]));
  }

  // API Endpoints
  app.get('/api/versions', (req, res) => {
    const data = fs.readFileSync(VERSIONS_FILE, 'utf-8');
    res.json(JSON.parse(data));
  });

  app.post('/api/versions', (req, res) => {
    const data = JSON.parse(fs.readFileSync(VERSIONS_FILE, 'utf-8'));
    const newVersion = {
      ...req.body,
      id: `v-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    data.push(newVersion);
    fs.writeFileSync(VERSIONS_FILE, JSON.stringify(data, null, 2));
    res.json(newVersion);
  });

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
