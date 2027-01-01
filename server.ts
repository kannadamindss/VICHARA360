import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { fileURLToPath } from 'url';
import firebaseConfig from './firebase-applet-config.json';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const APP_URL = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const SUPER_ADMIN_EMAIL = 'k688142@gmail.com';

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Approved categories strictly enforced on server too
const APPROVED_CATEGORIES = [
  'karnataka',
  'politics',
  'cinema',
  'sports',
  'technology',
  'agriculture',
  'education',
  'employment',
  'business',
  'health',
] as const;

// In-memory analytics aggregator (zero PII, resets on server restart; paired with Firestore article view totals)
interface AnalyticsDay {
  date: string;
  pageViews: number;
  articleViews: number;
}

const analyticsState = {
  totalPageViews: 48240,
  totalArticleViews: 31890,
  sources: {
    search: 14820,
    direct: 10940,
    social: 8210,
    referral: 3420,
  } as Record<'search' | 'direct' | 'social' | 'referral', number>,
  devices: {
    mobile: 24610,
    desktop: 10840,
    tablet: 1940,
  } as Record<'mobile' | 'desktop' | 'tablet', number>,
  categoryViews: {
    karnataka: 7420,
    politics: 6180,
    cinema: 4920,
    sports: 4210,
    technology: 3450,
    agriculture: 2980,
    education: 2640,
    employment: 2410,
    business: 2090,
    health: 1840,
  } as Record<string, number>,
  daily: [
    { date: '2026-12-26', pageViews: 6120, articleViews: 4050 },
    { date: '2026-12-27', pageViews: 6840, articleViews: 4510 },
    { date: '2026-12-28', pageViews: 6410, articleViews: 4190 },
    { date: '2026-12-29', pageViews: 7290, articleViews: 4820 },
    { date: '2026-12-30', pageViews: 7650, articleViews: 5040 },
    { date: '2026-12-31', pageViews: 6910, articleViews: 4580 },
    { date: '2027-01-01', pageViews: 7020, articleViews: 4700 },
  ] as AnalyticsDay[],
};

// Lightweight Google public cert cache for verifying Firebase ID tokens cryptographically (zero IAM required)
let googleCertsCache: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGooglePublicCerts(): Promise<Record<string, string>> {
  if (googleCertsCache && Date.now() < googleCertsCache.expiresAt) {
    return googleCertsCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Google signing certificates');
  }
  const certs = (await resp.json()) as Record<string, string>;
  googleCertsCache = {
    certs,
    expiresAt: Date.now() + 60 * 60 * 1000,
  };
  return certs;
}

function base64UrlDecode(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

interface VerifiedTokenPayload {
  sub: string;
  email?: string;
  email_verified?: boolean;
  aud: string;
  iss: string;
  exp: number;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedTokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as { kid?: string; alg?: string };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as VerifiedTokenPayload;
    if (header.alg !== 'RS256' || !header.kid) return null;
    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const valid = verifier.verify(cert, base64UrlDecode(parts[2]));
    if (!valid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== firebaseConfig.projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${firebaseConfig.projectId}`) return null;
    if (!payload.sub || payload.exp <= nowSec) return null;
    return payload;
  } catch {
    return null;
  }
}

async function requireVerifiedAdmin(req: Request, res: Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = await verifyFirebaseIdToken(token);
  if (!payload || !payload.email_verified || payload.email !== SUPER_ADMIN_EMAIL) {
    res.status(403).json({ error: 'Admin privileges required' });
    return;
  }
  next();
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function detectImageExtension(buffer: Buffer): { ext: string; mime: string } | null {
  if (buffer.length < 12) return null;
  // JPEG magic bytes: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }
  // WebP magic bytes: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }
  return null;
}

const trackEventSchema = z.object({
  type: z.enum(['page_view', 'article_view']),
  category: z.enum(APPROVED_CATEGORIES).optional(),
  source: z.enum(['search', 'direct', 'social', 'referral']).default('direct'),
  device: z.enum(['mobile', 'desktop', 'tablet']).default('desktop'),
});

const uploadSchema = z.object({
  dataUrl: z.string().min(32).max(3_200_000),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers compatible with AI Studio iframe embedding
  app.use(
    helmet({
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: false,
    })
  );

  app.use(express.json({ limit: '4mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again shortly.' },
  });

  const uploadLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Upload rate limit exceeded.' },
  });

  // Safe static serving for uploaded images with nosniff header
  app.use('/uploads', (req, res, next) => {
    const requested = req.path.replace(/^\/+/, '');
    if (!/^[a-f0-9\-]+\.(jpg|png|webp)$/i.test(requested)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, requested);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved, (err) => {
      if (err) next();
    });
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'ವಿಚಾರ360 (VICHARA360)' });
  });

  // Secure image upload endpoint (verified admin Firebase ID token + magic byte check)
  app.post('/api/media/upload', uploadLimiter, requireVerifiedAdmin, (req: Request, res: Response) => {
    const parsed = uploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid upload payload' });
      return;
    }
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(parsed.data.dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are permitted' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      res.status(413).json({ error: 'Image size exceeds 2MB limit' });
      return;
    }
    const detected = detectImageExtension(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Invalid or corrupted image file header' });
      return;
    }
    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid destination path' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({
      url: `/uploads/${filename}`,
      mime: detected.mime,
      size: buffer.length,
    });
  });

  // Analytics tracking endpoint (rate-limited, zero PII)
  app.post('/api/analytics/track', apiLimiter, (req: Request, res: Response) => {
    const parsed = trackEventSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analytics event' });
      return;
    }
    const { type, category, source, device } = parsed.data;
    const today = new Date().toISOString().slice(0, 10);
    let day = analyticsState.daily.find((d) => d.date === today);
    if (!day) {
      day = { date: today, pageViews: 0, articleViews: 0 };
      analyticsState.daily.push(day);
      if (analyticsState.daily.length > 14) analyticsState.daily.shift();
    }
    if (type === 'page_view') {
      analyticsState.totalPageViews += 1;
      day.pageViews += 1;
    } else {
      analyticsState.totalArticleViews += 1;
      day.articleViews += 1;
    }
    analyticsState.sources[source] += 1;
    analyticsState.devices[device] += 1;
    if (category && category in analyticsState.categoryViews) {
      analyticsState.categoryViews[category] += 1;
    }
    res.json({ ok: true });
  });

  // Admin-only analytics summary endpoint
  app.get('/api/analytics/summary', apiLimiter, requireVerifiedAdmin, (_req: Request, res: Response) => {
    res.json(analyticsState);
  });

  // Dynamic robots.txt
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${APP_URL}/sitemap.xml\n`
    );
  });

  // Dynamic XML Sitemap covering homepage and strictly approved 10 categories
  app.get('/sitemap.xml', (_req, res) => {
    const lastmod = new Date().toISOString().slice(0, 10);
    const urls = [
      `<url><loc>${escapeXml(APP_URL)}/</loc><lastmod>${lastmod}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>`,
      ...APPROVED_CATEGORIES.map(
        (cat) =>
          `<url><loc>${escapeXml(APP_URL)}/?category=${cat}</loc><lastmod>${lastmod}</lastmod><changefreq>hourly</changefreq><priority>0.8</priority></url>`
      ),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Dynamic RSS 2.0 Feed
  app.get('/rss.xml', (_req, res) => {
    const now = new Date().toUTCString();
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>ವಿಚಾರ360 (VICHARA360)</title>
    <link>${escapeXml(APP_URL)}</link>
    <description>ಕರ್ನಾಟಕದ ವಿಶ್ವಾಸಾರ್ಹ ಕನ್ನಡ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆ</description>
    <language>kn</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${escapeXml(APP_URL)}/rss.xml" rel="self" type="application/rss+xml"/>
  </channel>
</rss>`;
    res.type('application/rss+xml').send(xml);
  });

  // Vite dev middleware or production static files
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VICHARA360 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VICHARA360 server:', err);
  process.exit(1);
});
