import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeSchema, closeDb } from './db.js';
import libraryRoutes from './routes/library.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '50mb' }));

app.use('/api/v1/library', libraryRoutes);
// app.use('/api/v1/catalogue', catalogueRoutes);  // TODO
// app.use('/api/v1/schedule', scheduleRoutes);     // TODO
// app.use('/api/v1/hymnal', hymnalRoutes);         // TODO
// app.use('/api/v1/import', importRoutes);         // TODO

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../dist/index.html'));
  });
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '0.1.0' });
});

initializeSchema();

const server = app.listen(PORT, () => {
  console.log(`Choir Meta running at http://localhost:${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('Shutting down...');
  server.close(() => { closeDb(); process.exit(0); });
});