import { z } from 'zod';

/**
 * STRICTLY APPROVED NAVIGATION CATEGORIES ONLY (11 items including ಮುಖಪುಟ home).
 * Never add International, National, Bengaluru, Crime, Lifestyle, Special Articles, Live TV, or Video News.
 */
export const ARTICLE_CATEGORY_SLUGS = [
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

export type ArticleCategorySlug = (typeof ARTICLE_CATEGORY_SLUGS)[number];
export type NavCategorySlug = 'home' | ArticleCategorySlug;

export interface NavCategory {
  slug: NavCategorySlug;
  nameKn: string;
  descriptionKn: string;
  order: number;
}

export const NAV_CATEGORIES: NavCategory[] = [
  { slug: 'home', nameKn: 'ಮುಖಪುಟ', descriptionKn: 'ದಿನದ ಪ್ರಮುಖ ಸುದ್ದಿಗಳು ಮತ್ತು ಮುಖ್ಯಾಂಶಗಳು', order: 0 },
  { slug: 'karnataka', nameKn: 'ಕರ್ನಾಟಕ', descriptionKn: 'ರಾಜ್ಯದ ಪ್ರಮುಖ ಬೆಳವಣಿಗೆಗಳು, ಜಿಲ್ಲಾ ಸುದ್ದಿಗಳು ಮತ್ತು ಅಭಿವೃದ್ಧಿ', order: 1 },
  { slug: 'politics', nameKn: 'ರಾಜಕೀಯ', descriptionKn: 'ರಾಜಕೀಯ ವಿಶ್ಲೇಷಣೆ, ವಿಧಾನಸಭೆ ಮತ್ತು ಸರ್ಕಾರದ ನೀತಿಗಳು', order: 2 },
  { slug: 'cinema', nameKn: 'ಸಿನಿಮಾ', descriptionKn: 'ಕನ್ನಡ ಚಿತ್ರರಂಗ, ವಿಮರ್ಶೆಗಳು ಮತ್ತು ಕಲಾವಿದರ ಸಂದರ್ಶನಗಳು', order: 3 },
  { slug: 'sports', nameKn: 'ಕ್ರೀಡೆ', descriptionKn: 'ಕ್ರಿಕೆಟ್, ಕಬಡ್ಡಿ, ಅಥ್ಲೆಟಿಕ್ಸ್ ಮತ್ತು ರಾಜ್ಯದ ಕ್ರೀಡಾಪಟುಗಳು', order: 4 },
  { slug: 'technology', nameKn: 'ತಂತ್ರಜ್ಞಾನ', descriptionKn: 'ನಾವೀನ್ಯತೆ, ಸ್ಟಾರ್ಟ್‌ಅಪ್, ಡಿಜಿಟಲ್ ಜಗತ್ತು ಮತ್ತು ವಿಜ್ಞಾನ', order: 5 },
  { slug: 'agriculture', nameKn: 'ಕೃಷಿ', descriptionKn: 'ರೈತರ ಸುದ್ದಿ, ಮಳೆ-ಬೆಳೆ, ಮಾರುಕಟ್ಟೆ ದರ ಮತ್ತು ಕೃಷಿ ಯೋಜನೆಗಳು', order: 6 },
  { slug: 'education', nameKn: 'ಶಿಕ್ಷಣ', descriptionKn: 'ಪರೀಕ್ಷೆ, ಫಲಿತಾಂಶ, ವಿಶ್ವವಿದ್ಯಾಲಯ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿ ವೇತನ', order: 7 },
  { slug: 'employment', nameKn: 'ಉದ್ಯೋಗ', descriptionKn: 'ಸರ್ಕಾರಿ ನೇಮಕಾತಿ, ಉದ್ಯೋಗ ಮೇಳ ಮತ್ತು ವೃತ್ತಿ ಮಾರ್ಗದರ್ಶನ', order: 8 },
  { slug: 'business', nameKn: 'ವ್ಯಾಪಾರ', descriptionKn: 'ಆರ್ಥಿಕತೆ, ಮಾರುಕಟ್ಟೆ, ಕೈಗಾರಿಕೆ ಮತ್ತು ಹೂಡಿಕೆ ಸುದ್ದಿಗಳು', order: 9 },
  { slug: 'health', nameKn: 'ಆರೋಗ್ಯ', descriptionKn: 'ವೈದ್ಯಕೀಯ ಸಂಶೋಧನೆ, ಕ್ಷೇಮ, ಆಹಾರ ಪದ್ಧತಿ ಮತ್ತು ಆರೋಗ್ಯ ಸಲಹೆ', order: 10 },
];

export const ARTICLE_CATEGORIES = NAV_CATEGORIES.filter(
  (c): c is NavCategory & { slug: ArticleCategorySlug } => c.slug !== 'home'
);

export const CATEGORY_LABEL_MAP: Record<NavCategorySlug, string> = NAV_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.slug] = item.nameKn;
    return acc;
  },
  {} as Record<NavCategorySlug, string>
);

export type ArticleStatus = 'draft' | 'scheduled' | 'published';

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  content: string;
  category: ArticleCategorySlug;
  tags: string[];
  authorName: string;
  authorId: string;
  imageUrl: string;
  imageAlt: string;
  imageCaption: string;
  imageCredit: string;
  status: ArticleStatus;
  featured: boolean;
  leadStory: boolean;
  views: number;
  readingTime: number;
  seoTitle: string;
  seoDescription: string;
  publishedAt: string;
  scheduledFor: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  updatedAtDisplay?: string;
}

export interface BreakingNewsItem {
  id: string;
  title: string;
  articleSlug: string;
  priority: number;
  active: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryRecord {
  id: string;
  slug: ArticleCategorySlug;
  nameKn: string;
  descriptionKn: string;
  order: number;
  active: boolean;
  updatedAt?: unknown;
}

export type AdPlacement =
  | 'header'
  | 'homepage_banner'
  | 'sidebar'
  | 'article_inline'
  | 'footer'
  | 'mobile_banner';

export const AD_PLACEMENT_LABELS: Record<AdPlacement, string> = {
  header: 'ಶಿರೋನಾಮೆ ಜಾಹೀರಾತು (Header)',
  homepage_banner: 'ಮುಖಪುಟ ಬ್ಯಾನರ್ (Homepage Banner)',
  sidebar: 'ಪಾರ್ಶ್ವ ಪಟ್ಟಿ (Sidebar)',
  article_inline: 'ಲೇಖನದ ಒಳಗಿನ ಜಾಹೀರಾತು (Article Inline)',
  footer: 'ಅಡಿಟಿಪ್ಪಣಿ ಜಾಹೀರಾತು (Footer)',
  mobile_banner: 'ಮೊಬೈಲ್ ಬ್ಯಾನರ್ (Mobile Banner)',
};

export interface Advertisement {
  id: string;
  title: string;
  placement: AdPlacement;
  advertiser: string;
  headline: string;
  description: string;
  imageUrl: string;
  targetUrl: string;
  adCodeType: 'native_card' | 'adsense_ready';
  active: boolean;
  impressions: number;
  clicks: number;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  altText: string;
  caption: string;
  credit: string;
  category: string;
  authorId: string;
  createdAt?: unknown;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  contactEmail: string;
  officeAddress: string;
  ga4MeasurementId: string;
  adsensePublisherId: string;
  socialTwitter: string;
  socialFacebook: string;
  socialInstagram: string;
  socialYoutube: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface BackupLog {
  id: string;
  label: string;
  action: 'export' | 'restore';
  articleCount: number;
  categoryCount: number;
  adCount: number;
  createdBy: string;
  createdAt?: unknown;
}

export type LegalPageSlug =
  | 'about'
  | 'contact'
  | 'editorial-policy'
  | 'privacy-policy'
  | 'terms'
  | 'disclaimer'
  | 'corrections-policy'
  | 'advertisement-policy';

export interface LegalPageDef {
  slug: LegalPageSlug;
  titleKn: string;
}

export const LEGAL_PAGES: LegalPageDef[] = [
  { slug: 'about', titleKn: 'ನಮ್ಮ ಬಗ್ಗೆ' },
  { slug: 'contact', titleKn: 'ಸಂಪರ್ಕಿಸಿ' },
  { slug: 'editorial-policy', titleKn: 'ಸಂಪಾದಕೀಯ ನೀತಿ' },
  { slug: 'privacy-policy', titleKn: 'ಗೌಪ್ಯತಾ ನೀತಿ' },
  { slug: 'terms', titleKn: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು' },
  { slug: 'disclaimer', titleKn: 'ಹಕ್ಕುತ್ಯಾಗ (Disclaimer)' },
  { slug: 'corrections-policy', titleKn: 'ತಿದ್ದುಪಡಿ ನೀತಿ' },
  { slug: 'advertisement-policy', titleKn: 'ಜಾಹೀರಾತು ನೀತಿ' },
];

// Validation schemas synchronized verbatim with firebase-blueprint.json
export const safeUrlSchema = z
  .string()
  .max(500)
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/src/assets/') ||
      val.startsWith('/uploads/'),
    { message: 'ಮಾನ್ಯವಾದ http(s), /src/assets/ ಅಥವಾ /uploads/ URL ನಮೂದಿಸಿ' }
  );

export const articleInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(180)
    .regex(/^[a-z0-9\-]+$/, 'Slug ನಲ್ಲಿ ಕೇವಲ ಸಣ್ಣ ಇಂಗ್ಲಿಷ್ ಅಕ್ಷರಗಳು, ಸಂಖ್ಯೆಗಳು ಮತ್ತು ಹೈಫನ್ (-) ಬಳಸಿ'),
  title: z.string().min(3, 'ಶೀರ್ಷಿಕೆ ಕನಿಷ್ಠ 3 ಅಕ್ಷರಗಳಿರಬೇಕು').max(220),
  subtitle: z.string().max(400),
  excerpt: z.string().max(500),
  content: z.string().min(10, 'ಲೇಖನದ ವಿಷಯ ಕನಿಷ್ಠ 10 ಅಕ್ಷರಗಳಿರಬೇಕು').max(60000),
  category: z.enum(ARTICLE_CATEGORY_SLUGS),
  tags: z.array(z.string().min(1).max(50)).max(10),
  authorName: z.string().min(2).max(100),
  imageUrl: safeUrlSchema,
  imageAlt: z.string().max(220),
  imageCaption: z.string().max(300),
  imageCredit: z.string().max(150),
  status: z.enum(['draft', 'scheduled', 'published']),
  featured: z.boolean(),
  leadStory: z.boolean(),
  readingTime: z.number().int().min(1).max(60),
  seoTitle: z.string().max(160),
  seoDescription: z.string().max(320),
  publishedAt: z.string().max(40),
  scheduledFor: z.string().max(40),
});

export function estimateReadingTimeKn(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(60, Math.round(words / 160)));
}

export function slugifyLatin(input: string, fallbackPrefix = 'vichara'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  if (cleaned.length >= 2) return cleaned;
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

export function formatKannadaDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('kn-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}

export function formatKannadaDateTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('kn-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString('en-IN');
  }
}

export function isValidSafeHref(url: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}
