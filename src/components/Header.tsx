import { useState, useMemo } from 'react';
import {
  Menu,
  X,
  Search,
  Pause,
  Play,
  Shield,
  Calendar,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import {
  NAV_CATEGORIES,
  type BreakingNewsItem,
  type NavCategorySlug,
  type SiteSettings,
  isValidSafeHref,
} from '../lib/types';

interface HeaderProps {
  activeCategory: NavCategorySlug;
  onSelectCategory: (cat: NavCategorySlug) => void;
  onOpenHome: () => void;
  onOpenAdmin: () => void;
  onOpenArticleBySlug: (slug: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  breakingNews: BreakingNewsItem[];
  settings: SiteSettings;
  isAdminUser: boolean;
}

export function Header({
  activeCategory,
  onSelectCategory,
  onOpenHome,
  onOpenAdmin,
  onOpenArticleBySlug,
  searchQuery,
  onSearchChange,
  breakingNews,
  settings,
  isAdminUser,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tickerPaused, setTickerPaused] = useState(false);

  const kannadaToday = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('kn-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toLocaleDateString('en-IN');
    }
  }, []);

  const activeItems = breakingNews.filter((b) => b.active);

  return (
    <header className="w-full bg-paper border-b border-rule no-print">
      {/* Top Utility Bar */}
      <div className="bg-cream border-b border-rule">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2 min-w-0">
            <Calendar className="w-3.5 h-3.5 shrink-0 text-press" aria-hidden="true" />
            <span className="truncate">{kannadaToday}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-3">
              {isValidSafeHref(settings.socialTwitter) && (
                <a
                  href={settings.socialTwitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X / Twitter"
                  className="text-muted hover:text-ink transition-colors"
                >
                  <Twitter className="w-3.5 h-3.5" />
                </a>
              )}
              {isValidSafeHref(settings.socialFacebook) && (
                <a
                  href={settings.socialFacebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="text-muted hover:text-ink transition-colors"
                >
                  <Facebook className="w-3.5 h-3.5" />
                </a>
              )}
              {isValidSafeHref(settings.socialInstagram) && (
                <a
                  href={settings.socialInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="text-muted hover:text-ink transition-colors"
                >
                  <Instagram className="w-3.5 h-3.5" />
                </a>
              )}
              {isValidSafeHref(settings.socialYoutube) && (
                <a
                  href={settings.socialYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="text-muted hover:text-ink transition-colors"
                >
                  <Youtube className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <span className="hidden sm:inline text-rule-strong" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 font-medium text-ink-soft hover:text-press transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAdminUser ? 'ಆಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'ಸಂಪಾದಕೀಯ ಲಾಗಿನ್'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Masthead Row: Left-aligned VICHARA360 logo + Search + Mobile menu */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={onOpenHome}
          className="text-left focus-visible:outline-press cursor-pointer"
          aria-label="ವಿಚಾರ360 ಮುಖಪುಟ"
        >
          <BrandMark />
        </button>

        <div className="hidden md:flex flex-col items-center text-center min-w-0">
          <p className="font-editorial text-sm text-ink-soft truncate">
            {settings.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center border border-rule bg-cream/60 focus-within:border-ink transition-colors px-3 h-10 w-56 lg:w-72">
            <Search className="w-4 h-4 text-muted shrink-0 mr-2" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ಸುದ್ದಿ ಹುಡುಕಿ..."
              aria-label="ಸುದ್ದಿ ಹುಡುಕಿ"
              className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ"
                className="text-muted hover:text-ink ml-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="ಹುಡುಕಾಟ"
            className="sm:hidden inline-flex items-center justify-center w-10 h-10 border border-rule text-ink hover:bg-cream cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="ಮೆನು ತೆರೆಯಿರಿ"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 border border-rule text-ink hover:bg-cream cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {searchOpen && (
        <div className="sm:hidden px-4 pb-3 border-t border-rule pt-3 bg-cream">
          <div className="flex items-center border border-rule bg-paper px-3 h-10">
            <Search className="w-4 h-4 text-muted mr-2 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ಕನ್ನಡ ಸುದ್ದಿ ಹುಡುಕಿ..."
              className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
            />
            {searchQuery && (
              <button type="button" onClick={() => onSearchChange('')} aria-label="ತೆರವುಗೊಳಿಸಿ">
                <X className="w-4 h-4 text-muted" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Primary Multi-level Category Navigation Bar (ONLY 11 Approved Categories) */}
      <nav
        aria-label="ಮುಖ್ಯ ಸುದ್ದಿ ವಿಭಾಗಗಳು"
        className="border-t-2 border-ink border-b border-b-rule bg-paper sticky top-0 z-30"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <ul className="hidden lg:flex items-center justify-between gap-2 h-12 overflow-x-auto no-scrollbar">
            {NAV_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.slug;
              return (
                <li key={cat.slug} className="shrink-0 h-full flex items-center">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    className={`relative h-full px-2.5 text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center ${
                      isActive ? 'text-press' : 'text-ink hover:text-press'
                    }`}
                  >
                    {cat.nameKn}
                    {isActive && (
                      <span
                        className="absolute bottom-0 left-0 right-0 h-[3px] bg-press"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Compact horizontal scroll strip for tablets/mobile */}
          <ul className="flex lg:hidden items-center gap-4 h-11 overflow-x-auto no-scrollbar">
            {NAV_CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.slug;
              return (
                <li key={cat.slug} className="shrink-0 h-full flex items-center">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.slug)}
                    className={`relative h-full px-1 text-[13px] font-semibold whitespace-nowrap shrink-0 flex items-center cursor-pointer ${
                      isActive ? 'text-press' : 'text-ink-soft'
                    }`}
                  >
                    {cat.nameKn}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-press" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Full Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-rule bg-cream px-4 py-4">
            <div className="grid grid-cols-2 gap-1">
              {NAV_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.slug);
                      setMobileMenuOpen(false);
                    }}
                    className={`text-left px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer border-b border-rule/70 ${
                      isActive ? 'text-press bg-paper' : 'text-ink hover:text-press'
                    }`}
                  >
                    {cat.nameKn}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Breaking News Ticker */}
      {activeItems.length > 0 && (
        <div className="bg-ink text-paper border-b border-ink">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-10 flex items-center gap-4 overflow-hidden">
            <span className="inline-flex items-center shrink-0 text-xs font-bold bg-press text-paper px-2.5 py-1 whitespace-nowrap">
              ತಾಜಾ ಸುದ್ದಿ
            </span>

            <div className="flex-1 overflow-hidden relative">
              <div className={`ticker-track gap-10 items-center ${tickerPaused ? 'ticker-paused' : ''}`}>
                {[...activeItems, ...activeItems].map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (item.articleSlug) onOpenArticleBySlug(item.articleSlug);
                    }}
                    className="text-xs sm:text-sm text-paper/95 hover:text-white whitespace-nowrap inline-flex items-center gap-3 cursor-pointer"
                  >
                    <span>{item.title}</span>
                    <span className="text-press" aria-hidden="true">
                      •
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTickerPaused((p) => !p)}
              aria-label={tickerPaused ? 'ಟಿಕ್ಕರ್ ಪ್ರಾರಂಭಿಸಿ' : 'ಟಿಕ್ಕರ್ ನಿಲ್ಲಿಸಿ'}
              className="shrink-0 w-7 h-7 inline-flex items-center justify-center text-paper/80 hover:text-white border border-paper/20 cursor-pointer"
            >
              {tickerPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
