import { Facebook, Twitter, Instagram, Youtube, Rss } from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  ARTICLE_CATEGORIES,
  LEGAL_PAGES,
  type LegalPageSlug,
  type NavCategorySlug,
  type SiteSettings,
  isValidSafeHref,
} from '../lib/types';

interface FooterProps {
  settings: SiteSettings;
  onSelectCategory: (cat: NavCategorySlug) => void;
  onOpenLegal: (slug: LegalPageSlug) => void;
  onOpenHome: () => void;
}

export function Footer({
  settings,
  onSelectCategory,
  onOpenLegal,
  onOpenHome,
}: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink text-paper mt-12 border-t-4 border-press no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-paper/15">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <button type="button" onClick={onOpenHome} className="cursor-pointer">
              <BrandMark inverted />
            </button>
            <p className="text-sm text-paper/75 leading-relaxed max-w-sm">
              {settings.tagline}. ಕರ್ನಾಟಕದ ಸಮಗ್ರ ಬೆಳವಣಿಗೆ, ಜನಪರ ವರದಿಗಾರಿಕೆ ಮತ್ತು
              ನಿಖರ ವಿಶ್ಲೇಷಣೆಗಾಗಿ ವಿಚಾರ360 ಸದಾ ನಿಮ್ಮೊಂದಿಗೆ.
            </p>
            <div className="text-xs text-paper/65 space-y-1">
              <p>{settings.officeAddress}</p>
              <p>ಇಮೇಲ್: {settings.contactEmail}</p>
            </div>
            <div className="flex items-center gap-4 pt-2">
              {isValidSafeHref(settings.socialTwitter) && (
                <a
                  href={settings.socialTwitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X / Twitter"
                  className="text-paper/75 hover:text-white transition-colors"
                >
                  <Twitter className="w-4 h-4" />
                </a>
              )}
              {isValidSafeHref(settings.socialFacebook) && (
                <a
                  href={settings.socialFacebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="text-paper/75 hover:text-white transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {isValidSafeHref(settings.socialInstagram) && (
                <a
                  href={settings.socialInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="text-paper/75 hover:text-white transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {isValidSafeHref(settings.socialYoutube) && (
                <a
                  href={settings.socialYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="text-paper/75 hover:text-white transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              <a
                href="/rss.xml"
                aria-label="RSS Feed"
                className="text-paper/75 hover:text-white transition-colors"
              >
                <Rss className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* News Categories Column (ONLY the 10 approved categories) */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="font-editorial text-base font-bold text-paper pb-2 border-b border-paper/15">
              ಸುದ್ದಿ ವಿಭಾಗಗಳು
            </h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-paper/80">
              {ARTICLE_CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.nameKn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies & Info Column */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="font-editorial text-base font-bold text-paper pb-2 border-b border-paper/15">
              ನೀತಿಗಳು ಮತ್ತು ಮಾಹಿತಿ
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-paper/80">
              {LEGAL_PAGES.map((page) => (
                <li key={page.slug}>
                  <button
                    type="button"
                    onClick={() => onOpenLegal(page.slug)}
                    className="text-left hover:text-white transition-colors cursor-pointer"
                  >
                    {page.titleKn}
                  </button>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex items-center gap-4 text-xs text-paper/60">
              <a href="/sitemap.xml" className="hover:text-white transition-colors">
                Sitemap (XML)
              </a>
              <span aria-hidden="true">·</span>
              <a href="/robots.txt" className="hover:text-white transition-colors">
                Robots.txt
              </a>
              <span aria-hidden="true">·</span>
              <a href="/rss.xml" className="hover:text-white transition-colors">
                RSS Feed
              </a>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-paper/65">
          <p>© {year} ವಿಚಾರ360 (VICHARA360). ಎಲ್ಲಾ ಹಕ್ಕುಗಳನ್ನು ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.</p>
          <p>ವಿಶ್ವಾಸಾರ್ಹ ಕನ್ನಡ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆ</p>
        </div>
      </div>
    </footer>
  );
}
