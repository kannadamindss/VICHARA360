import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, isVerifiedSuperAdmin, testConnection } from './lib/firebase';
import {
  fetchActiveAds,
  fetchActiveBreakingNews,
  fetchPublicSettings,
  fetchPublishedArticles,
} from './lib/repository';
import {
  DEFAULT_SETTINGS,
  INITIAL_ADS,
  INITIAL_ARTICLES,
  INITIAL_BREAKING_NEWS,
} from './lib/seedData';
import {
  ARTICLE_CATEGORY_SLUGS,
  CATEGORY_LABEL_MAP,
  type Advertisement,
  type Article,
  type BreakingNewsItem,
  type LegalPageSlug,
  type NavCategorySlug,
  type SiteSettings,
} from './lib/types';
import { trackAnalyticsEvent, updateArticleSeo, updateHomeSeo } from './lib/seo';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ArticleView } from './components/ArticleView';
import { Footer } from './components/Footer';
import { LegalPageView } from './components/LegalPageView';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';

type ViewMode =
  | { kind: 'home' }
  | { kind: 'article'; slug: string }
  | { kind: 'legal'; slug: LegalPageSlug }
  | { kind: 'admin' };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewMode>({ kind: 'home' });
  const [activeCategory, setActiveCategory] = useState<NavCategorySlug>('home');
  const [searchQuery, setSearchQuery] = useState('');

  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [breakingNews, setBreakingNews] = useState<BreakingNewsItem[]>(INITIAL_BREAKING_NEWS);
  const [ads, setAds] = useState<Advertisement[]>(INITIAL_ADS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  const loadPublicContent = useCallback(async () => {
    const [dbArticles, dbBreaking, dbAds, dbSettings] = await Promise.all([
      fetchPublishedArticles(),
      fetchActiveBreakingNews(),
      fetchActiveAds(),
      fetchPublicSettings(),
    ]);
    if (dbArticles.length > 0) setArticles(dbArticles);
    if (dbBreaking.length > 0) setBreakingNews(dbBreaking);
    if (dbAds.length > 0) setAds(dbAds);
    if (dbSettings) setSettings(dbSettings);
  }, []);

  // Boot connection test + auth subscription + initial URL routing
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    loadPublicContent();

    const params = new URLSearchParams(window.location.search);
    const articleSlug = params.get('article');
    const categoryParam = params.get('category');
    const adminParam = params.get('admin');

    if (adminParam === '1') {
      setView({ kind: 'admin' });
    } else if (articleSlug) {
      setView({ kind: 'article', slug: articleSlug });
    } else if (
      categoryParam &&
      (ARTICLE_CATEGORY_SLUGS as readonly string[]).includes(categoryParam)
    ) {
      setActiveCategory(categoryParam as NavCategorySlug);
    }

    trackAnalyticsEvent('page_view', categoryParam || undefined);
    return unsub;
  }, [loadPublicContent]);

  // Dynamic SEO updates
  useEffect(() => {
    if (view.kind === 'article') {
      const found = articles.find((a) => a.slug === view.slug);
      if (found) {
        updateArticleSeo(found);
        trackAnalyticsEvent('article_view', found.category);
      }
    } else if (view.kind === 'home') {
      if (activeCategory === 'home') {
        updateHomeSeo();
      } else {
        updateHomeSeo(
          `${CATEGORY_LABEL_MAP[activeCategory]} ಸುದ್ದಿಗಳು | ವಿಚಾರ360 (VICHARA360)`,
          `ವಿಚಾರ360 ಯಲ್ಲಿ ${CATEGORY_LABEL_MAP[activeCategory]} ವಿಭಾಗದ ಇತ್ತೀಚಿನ ಕನ್ನಡ ಸುದ್ದಿಗಳನ್ನು ಓದಿ.`
        );
      }
    } else if (view.kind === 'admin') {
      document.title = 'ಆಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ | ವಿಚಾರ360 (VICHARA360)';
    }
  }, [view, activeCategory, articles]);

  const navigateHome = () => {
    setView({ kind: 'home' });
    setActiveCategory('home');
    setSearchQuery('');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: NavCategorySlug) => {
    setActiveCategory(cat);
    setSearchQuery('');
    setView({ kind: 'home' });
    const nextUrl = cat === 'home' ? '/' : `/?category=${encodeURIComponent(cat)}`;
    window.history.pushState({}, '', nextUrl);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticle = (article: Article) => {
    setView({ kind: 'article', slug: article.slug });
    window.history.pushState({}, '', `/?article=${encodeURIComponent(article.slug)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticleBySlug = (slug: string) => {
    const found = articles.find((a) => a.slug === slug);
    if (found) {
      handleOpenArticle(found);
    }
  };

  const handleOpenLegal = (slug: LegalPageSlug) => {
    setView({ kind: 'legal', slug });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    setView({ kind: 'admin' });
    window.history.pushState({}, '', '/?admin=1');
    window.scrollTo({ top: 0 });
  };

  if (view.kind === 'admin') {
    return (
      <ErrorBoundary>
        <AdminDashboard
          user={user}
          onExit={navigateHome}
          onDataChanged={loadPublicContent}
        />
      </ErrorBoundary>
    );
  }

  const activeArticle =
    view.kind === 'article'
      ? articles.find((a) => a.slug === view.slug) || articles[0]
      : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-paper text-ink">
        <Header
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          onOpenHome={navigateHome}
          onOpenAdmin={handleOpenAdmin}
          onOpenArticleBySlug={handleOpenArticleBySlug}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (view.kind !== 'home') setView({ kind: 'home' });
          }}
          breakingNews={breakingNews}
          settings={settings}
          isAdminUser={isVerifiedSuperAdmin(user)}
        />

        <main className="flex-1 w-full">
          {view.kind === 'article' && activeArticle ? (
            <ArticleView
              article={activeArticle}
              allArticles={articles}
              ads={ads}
              settings={settings}
              onBack={navigateHome}
              onSelectArticle={handleOpenArticle}
              onSelectCategory={(cat) => handleSelectCategory(cat)}
            />
          ) : view.kind === 'legal' ? (
            <LegalPageView
              slug={view.slug}
              settings={settings}
              onBack={navigateHome}
            />
          ) : (
            <HomeView
              articles={articles}
              ads={ads}
              settings={settings}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              onSelectCategory={handleSelectCategory}
              onOpenArticle={handleOpenArticle}
              onClearSearch={() => setSearchQuery('')}
            />
          )}
        </main>

        <Footer
          settings={settings}
          onSelectCategory={handleSelectCategory}
          onOpenLegal={handleOpenLegal}
          onOpenHome={navigateHome}
        />
      </div>
    </ErrorBoundary>
  );
}
