import type { Article } from './types';

function setMeta(selector: string, attribute: string, value: string) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    if (selector.includes('property=')) {
      const prop = /property="([^"]+)"/.exec(selector)?.[1];
      if (prop) el.setAttribute('property', prop);
    } else if (selector.includes('name=')) {
      const name = /name="([^"]+)"/.exec(selector)?.[1];
      if (name) el.setAttribute('name', name);
    }
    document.head.appendChild(el);
  }
  el.setAttribute(attribute, value);
}

function setCanonical(url: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function updateHomeSeo(title?: string, description?: string) {
  const finalTitle = title || 'ವಿಚಾರ360 (VICHARA360) – ಕನ್ನಡ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆ';
  const finalDesc =
    description ||
    'ಕರ್ನಾಟಕದ ವಿಶ್ವಾಸಾರ್ಹ ಕನ್ನಡ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆ ವಿಚಾರ360. ರಾಜಕೀಯ, ಕರ್ನಾಟಕ, ಸಿನಿಮಾ, ಕ್ರೀಡೆ, ತಂತ್ರಜ್ಞಾನ, ಕೃಷಿ, ಶಿಕ್ಷಣ, ಉದ್ಯೋಗ, ವ್ಯಾಪಾರ ಮತ್ತು ಆರೋಗ್ಯದ ನಿಖರ ಸುದ್ದಿಗಳನ್ನು ಓದಿ.';

  document.title = finalTitle;
  setMeta('meta[name="description"]', 'content', finalDesc);
  setMeta('meta[property="og:title"]', 'content', finalTitle);
  setMeta('meta[property="og:description"]', 'content', finalDesc);
  setMeta('meta[property="og:type"]', 'content', 'website');
  setMeta('meta[name="twitter:title"]', 'content', finalTitle);
  setMeta('meta[name="twitter:description"]', 'content', finalDesc);
  setCanonical(window.location.origin + window.location.pathname);

  const existingSchema = document.getElementById('article-jsonld');
  if (existingSchema) existingSchema.remove();
}

export function updateArticleSeo(article: Article) {
  const title = article.seoTitle || `${article.title} | ವಿಚಾರ360 (VICHARA360)`;
  const description = article.seoDescription || article.excerpt || article.subtitle;
  const canonical = `${window.location.origin}/?article=${encodeURIComponent(article.slug)}`;

  document.title = title;
  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:type"]', 'content', 'article');
  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', description);
  setCanonical(canonical);

  let script = document.getElementById('article-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'article-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description,
    inLanguage: 'kn',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical,
    },
    datePublished: article.publishedAt || new Date().toISOString(),
    author: {
      '@type': 'Person',
      name: article.authorName,
    },
    publisher: {
      '@type': 'NewsMediaOrganization',
      name: 'ವಿಚಾರ360 (VICHARA360)',
    },
    ...(article.imageUrl
      ? {
          image: [
            article.imageUrl.startsWith('http')
              ? article.imageUrl
              : `${window.location.origin}${article.imageUrl}`,
          ],
        }
      : {}),
  };
  script.textContent = JSON.stringify(schema);
}

export function detectDeviceType(): 'mobile' | 'desktop' | 'tablet' {
  const w = window.innerWidth;
  if (w < 768) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

export function trackAnalyticsEvent(
  type: 'page_view' | 'article_view',
  category?: string
): void {
  const referrer = document.referrer || '';
  let source: 'search' | 'direct' | 'social' | 'referral' = 'direct';
  if (/google|bing|yahoo|duckduckgo/i.test(referrer)) source = 'search';
  else if (/facebook|twitter|x\.com|instagram|youtube|whatsapp/i.test(referrer)) source = 'social';
  else if (referrer && !referrer.includes(window.location.host)) source = 'referral';

  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type,
      category,
      source,
      device: detectDeviceType(),
    }),
  }).catch(() => {
    // Non-blocking analytics failure must never break reader experience
  });
}
