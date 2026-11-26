import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedMimeTypes: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = allowedMimeTypes[file.mimetype] || '.jpg';
    const randomId = crypto.randomBytes(12).toString('hex');
    cb(null, `${Date.now()}-${randomId}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per image
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Formato de imagem inválido. Envie apenas JPG, PNG ou WebP.'));
    }
  },
});

app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));

// Serve uploaded customer and product images safely
app.get('/uploads/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    res.status(400).json({ error: 'Nome de arquivo inválido.' });
    return;
  }

  const resolvedPath = path.resolve(uploadsDir, safeName);
  if (!resolvedPath.startsWith(uploadsDir + path.sep)) {
    res.status(403).json({ error: 'Acesso negado.' });
    return;
  }

  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'Arquivo não encontrado.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolvedPath);
});

// Real file upload endpoint for customer tribute photos and admin product photos
app.post('/api/upload', (req, res) => {
  upload.array('photos', 10)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Cada imagem deve ter no máximo 10 MB.' });
        return;
      }
      res.status(400).json({ error: 'Erro ao processar envio de arquivos.' });
      return;
    }
    if (err) {
      res.status(400).json({ error: err.message || 'Falha no envio da imagem.' });
      return;
    }

    const uploadedFiles = (req.files as Express.Multer.File[]) || [];
    if (uploadedFiles.length === 0) {
      res.status(400).json({ error: 'Nenhuma imagem foi recebida.' });
      return;
    }

    const envAppUrl = process.env.APP_URL?.trim().replace(/\/$/, '');
    const hostHeader = req.get('x-forwarded-host') || req.get('host');
    const protoHeader = req.get('x-forwarded-proto') || req.protocol || 'https';
    const baseUrl = envAppUrl && envAppUrl !== 'MY_APP_URL'
      ? envAppUrl
      : hostHeader
        ? `${protoHeader}://${hostHeader}`
        : '';

    const files = uploadedFiles.map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      relativePath: `/uploads/${file.filename}`,
      url: baseUrl ? `${baseUrl}/uploads/${file.filename}` : `/uploads/${file.filename}`,
    }));

    res.json({ files });
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bandeira Porcelanas server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
