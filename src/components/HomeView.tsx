import { ArrowRight, Clock, Eye, TrendingUp } from 'lucide-react';
import {
  ARTICLE_CATEGORIES,
  CATEGORY_LABEL_MAP,
  formatKannadaDate,
  type Advertisement,
  type Article,
  type NavCategorySlug,
  type SiteSettings,
} from '../lib/types';
import { ArticleMedia } from './ArticleMedia';
import { AdSlot } from './AdSlot';

interface HomeViewProps {
  articles: Article[];
  ads: Advertisement[];
  settings: SiteSettings;
  activeCategory: NavCategorySlug;
  searchQuery: string;
  onSelectCategory: (cat: NavCategorySlug) => void;
  onOpenArticle: (article: Article) => void;
  onClearSearch: () => void;
}

export function HomeView({
  articles,
  ads,
  settings,
  activeCategory,
  searchQuery,
  onSelectCategory,
  onOpenArticle,
  onClearSearch,
}: HomeViewProps) {
  const trimmedSearch = searchQuery.trim().toLowerCase();

  // Search results view
  if (trimmedSearch) {
    const matched = articles.filter((a) => {
      const hay = `${a.title} ${a.subtitle} ${a.excerpt} ${a.authorName} ${CATEGORY_LABEL_MAP[a.category]} ${a.tags.join(' ')}`.toLowerCase();
      return hay.includes(trimmedSearch);
    });

    return (
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b-2 border-ink mb-8">
          <div>
            <p className="text-xs font-semibold text-press mb-1">ಹುಡುಕಾಟದ ಫಲಿತಾಂಶಗಳು</p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-ink">
              “{searchQuery}” — {matched.length} ಸುದ್ದಿಗಳು
            </h1>
          </div>
          <button
            type="button"
            onClick={onClearSearch}
            className="px-4 py-2 text-xs font-semibold border border-ink text-ink hover:bg-ink hover:text-paper transition-colors cursor-pointer"
          >
            ಎಲ್ಲಾ ಸುದ್ದಿಗಳನ್ನು ನೋಡಿ
          </button>
        </div>

        {matched.length === 0 ? (
          <div className="py-16 text-center border border-rule bg-cream">
            <p className="font-editorial text-xl text-ink font-semibold">
              ಯಾವುದೇ ಸುದ್ದಿಗಳು ಕಂಡುಬಂದಿಲ್ಲ
            </p>
            <p className="text-sm text-muted mt-2">
              ಬೇರೆ ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್ ಪದಗಳನ್ನು ಬಳಸಿ ಮತ್ತೆ ಹುಡುಕಿ.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {matched.map((article) => (
              <ArticleCard key={article.id} article={article} onOpen={() => onOpenArticle(article)} />
            ))}
          </div>
        )}
      </section>
    );
  }

  // Dedicated Category Page View (for any of the 10 approved sections)
  if (activeCategory !== 'home') {
    const categoryMeta = ARTICLE_CATEGORIES.find((c) => c.slug === activeCategory);
    const categoryArticles = articles.filter((a) => a.category === activeCategory);
    const mostRead = [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);

    return (
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="pb-5 border-b-2 border-ink mb-8">
          <p className="text-xs font-semibold text-press mb-1">ವಿಭಾಗ</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-ink">
            {categoryMeta?.nameKn || CATEGORY_LABEL_MAP[activeCategory]}
          </h1>
          {categoryMeta?.descriptionKn && (
            <p className="text-sm text-muted mt-2 max-w-2xl">{categoryMeta.descriptionKn}</p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
            {categoryArticles.length === 0 ? (
              <div className="py-16 text-center border border-rule bg-cream">
                <p className="font-editorial text-lg font-semibold text-ink">
                  ಈ ವಿಭಾಗದಲ್ಲಿ ಸದ್ಯಕ್ಕೆ ಹೊಸ ಸುದ್ದಿಗಳು ಪ್ರಕಟವಾಗಿಲ್ಲ.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectCategory('home')}
                  className="mt-4 px-4 py-2 text-xs font-semibold bg-ink text-paper cursor-pointer"
                >
                  ಮುಖಪುಟಕ್ಕೆ ಮರಳಿ
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Featured top story in category */}
                <article
                  onClick={() => onOpenArticle(categoryArticles[0])}
                  className="group cursor-pointer pb-8 border-b border-rule"
                >
                  <ArticleMedia
                    src={categoryArticles[0].imageUrl}
                    alt={categoryArticles[0].imageAlt || categoryArticles[0].title}
                    category={categoryArticles[0].category}
                    title={categoryArticles[0].title}
                    aspectClass="aspect-[16/9]"
                    priority
                  />
                  <div className="mt-4 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-semibold text-press">
                        {CATEGORY_LABEL_MAP[categoryArticles[0].category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatKannadaDate(categoryArticles[0].publishedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{categoryArticles[0].readingTime} ನಿಮಿಷ ಓದು</span>
                    </div>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-ink leading-snug group-hover:text-press transition-colors">
                      {categoryArticles[0].title}
                    </h2>
                    <p className="text-base text-ink-soft leading-relaxed">
                      {categoryArticles[0].subtitle || categoryArticles[0].excerpt}
                    </p>
                    <p className="text-xs text-muted">{categoryArticles[0].authorName}</p>
                  </div>
                </article>

                {categoryArticles.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    {categoryArticles.slice(1).map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        onOpen={() => onOpenArticle(article)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-8">
            <AdSlot placement="sidebar" ads={ads} publisherId={settings.adsensePublisherId} />
            <MostReadRail items={mostRead} onOpenArticle={onOpenArticle} />
          </aside>
        </div>
      </section>
    );
  }

  // Homepage Editorial Broadsheet Layout
  const leadStory =
    articles.find((a) => a.leadStory) || articles.find((a) => a.imageUrl) || articles[0];
  const secondaryStories = articles
    .filter((a) => a.id !== leadStory?.id)
    .slice(0, 3);
  const latestNews = [...articles].slice(0, 6);
  const trendingArticles = [...articles]
    .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.views || 0) - (a.views || 0))
    .slice(0, 4);
  const mostReadArticles = [...articles]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 5);

  return (
    <div className="w-full">
      {/* Header Ad Placement */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-5">
        <div className="hidden sm:block">
          <AdSlot placement="header" ads={ads} publisherId={settings.adsensePublisherId} compact />
        </div>
        <div className="sm:hidden">
          <AdSlot placement="mobile_banner" ads={ads} publisherId={settings.adsensePublisherId} compact />
        </div>
      </div>

      {/* Primary Broadsheet Front-Page Grid (3-Tier Editorial Salience) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {leadStory ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-rule">
            {/* Lead Story (Dominant Focal Anchor) */}
            <article
              onClick={() => onOpenArticle(leadStory)}
              className="lg:col-span-7 group cursor-pointer flex flex-col"
            >
              <ArticleMedia
                src={leadStory.imageUrl}
                alt={leadStory.imageAlt || leadStory.title}
                category={leadStory.category}
                title={leadStory.title}
                aspectClass="aspect-[16/10]"
                priority
              />
              {leadStory.imageCaption && (
                <p className="text-[11px] text-muted mt-2 leading-relaxed">
                  {leadStory.imageCaption}
                  {leadStory.imageCredit ? ` (${leadStory.imageCredit})` : ''}
                </p>
              )}
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-semibold text-press">
                    {CATEGORY_LABEL_MAP[leadStory.category]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>ಪ್ರಮುಖ ವರದಿ</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatKannadaDate(leadStory.publishedAt)}</span>
                </div>
                <h1 className="font-editorial text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-ink leading-[1.3] group-hover:text-press transition-colors">
                  {leadStory.title}
                </h1>
                <p className="text-base text-ink-soft leading-relaxed">
                  {leadStory.subtitle || leadStory.excerpt}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted pt-1">
                  <span className="font-medium text-ink-soft">{leadStory.authorName}</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {leadStory.readingTime} ನಿಮಿಷ ಓದು
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    {(leadStory.views || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </article>

            {/* Secondary Featured Stories Column */}
            <div className="lg:col-span-5 flex flex-col divide-y divide-rule border-t lg:border-t-0 lg:border-l border-rule pt-6 lg:pt-0 lg:pl-8">
              <div className="pb-3 flex items-center justify-between">
                <h2 className="font-editorial text-base font-bold text-ink">ಪ್ರಮುಖ ಸುದ್ದಿಗಳು</h2>
                <span className="text-[11px] font-mono text-muted">ವಿಚಾರ360</span>
              </div>
              {secondaryStories.map((story) => (
                <article
                  key={story.id}
                  onClick={() => onOpenArticle(story)}
                  className="py-5 first:pt-4 last:pb-0 group cursor-pointer grid grid-cols-12 gap-4 items-start"
                >
                  <div className="col-span-7 space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] text-muted">
                      <span className="font-semibold text-press">
                        {CATEGORY_LABEL_MAP[story.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{story.readingTime} ನಿಮಿಷ</span>
                    </div>
                    <h3 className="font-editorial text-base sm:text-[17px] font-bold text-ink leading-snug group-hover:text-press transition-colors line-clamp-3">
                      {story.title}
                    </h3>
                    <p className="text-xs text-muted line-clamp-1">{story.authorName}</p>
                  </div>
                  <div className="col-span-5">
                    <ArticleMedia
                      src={story.imageUrl}
                      alt={story.imageAlt || story.title}
                      category={story.category}
                      title={story.title}
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="py-16 text-center border border-rule bg-cream">
            <p className="font-editorial text-xl font-bold text-ink">
              ವಿಚಾರ360 ಆವೃತ್ತಿ ಸಿದ್ಧವಾಗುತ್ತಿದೆ.
            </p>
          </div>
        )}

        {/* Latest News + Trending + Sidebar Rail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10">
          {/* Latest News Feed */}
          <div className="lg:col-span-8 space-y-8">
            <div className="flex items-end justify-between pb-3 border-b-2 border-ink">
              <h2 className="font-editorial text-2xl font-bold text-ink">ಇತ್ತೀಚಿನ ಸುದ್ದಿಗಳು</h2>
              <span className="text-xs text-muted">ನಿರಂತರ ನವೀಕರಣ</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {latestNews.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  onOpen={() => onOpenArticle(article)}
                />
              ))}
            </div>

            {/* Homepage Banner Ad */}
            <div className="pt-2">
              <AdSlot
                placement="homepage_banner"
                ads={ads}
                publisherId={settings.adsensePublisherId}
              />
            </div>

            {/* Trending Strip */}
            <div className="pt-4">
              <div className="flex items-center gap-2 pb-3 border-b border-rule-strong mb-6">
                <TrendingUp className="w-4 h-4 text-press" aria-hidden="true" />
                <h2 className="font-editorial text-xl font-bold text-ink">ಟ್ರೆಂಡಿಂಗ್ ಲೇಖನಗಳು</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {trendingArticles.map((art, index) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onOpenArticle(art)}
                    className="text-left group pb-5 border-b border-rule flex gap-4 items-start cursor-pointer"
                  >
                    <span className="font-editorial text-2xl font-bold text-rule-strong tabular-nums leading-none shrink-0">
                      0{index + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <span className="text-[11px] font-semibold text-press">
                        {CATEGORY_LABEL_MAP[art.category]}
                      </span>
                      <h3 className="font-editorial text-base font-bold text-ink leading-snug group-hover:text-press transition-colors line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="text-[11px] text-muted tabular-nums">
                        {(art.views || 0).toLocaleString('en-IN')} ಓದುಗರು
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Most Read + Sponsor Ad */}
          <aside className="lg:col-span-4 space-y-8">
            <MostReadRail items={mostReadArticles} onOpenArticle={onOpenArticle} />
            <AdSlot placement="sidebar" ads={ads} publisherId={settings.adsensePublisherId} />

            {/* Editorial Brief Block */}
            <div className="border border-rule bg-cream p-6 space-y-3">
              <h3 className="font-editorial text-lg font-bold text-ink">ವಿಚಾರ360 ಬಗ್ಗೆ</h3>
              <p className="text-sm text-ink-soft leading-relaxed">
                ಕರ್ನಾಟಕದ ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳ ವಿಶ್ವಾಸಾರ್ಹ, ವಸ್ತುನಿಷ್ಠ ಮತ್ತು ಸಮಗ್ರ ಕನ್ನಡ ಸುದ್ದಿಗಳನ್ನು
                ನಿಮಗೆ ತಲುಪಿಸುವ ಸ್ವತಂತ್ರ ಡಿಜಿಟಲ್ ದಿನಪತ್ರಿಕೆ.
              </p>
              <div className="pt-2 border-t border-rule text-xs text-muted space-y-1">
                <p>ಸಂಪಾದಕೀಯ ಸಂಪರ್ಕ: {settings.contactEmail}</p>
                <p className="leading-relaxed">{settings.officeAddress}</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Warm Cream Editorial Sections Band covering ALL 10 Approved News Categories */}
      <section className="w-full bg-cream border-t border-b border-rule py-12 mt-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-12">
          <div className="pb-4 border-b-2 border-ink flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-press mb-1">ವಿಭಾಗವಾರು ಸುದ್ದಿ ಸಂಗ್ರಹ</p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-ink">
                ಕರ್ನಾಟಕದಿಂದ ಆರೋಗ್ಯದವರೆಗೆ — ಸಮಗ್ರ ನೋಟ
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
            {ARTICLE_CATEGORIES.map((category) => {
              const catItems = articles.filter((a) => a.category === category.slug);
              if (catItems.length === 0) return null;
              const primary = catItems[0];
              const extras = catItems.slice(1, 3);

              return (
                <div key={category.slug} className="bg-paper border border-rule p-6 flex flex-col">
                  <div className="flex items-center justify-between pb-3 mb-5 border-b border-ink">
                    <h3 className="font-editorial text-xl font-bold text-ink">{category.nameKn}</h3>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(category.slug)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-press hover:text-press-dark cursor-pointer"
                    >
                      ಎಲ್ಲವನ್ನೂ ನೋಡಿ
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <article
                    onClick={() => onOpenArticle(primary)}
                    className="group cursor-pointer flex-1 flex flex-col"
                  >
                    <ArticleMedia
                      src={primary.imageUrl}
                      alt={primary.imageAlt || primary.title}
                      category={primary.category}
                      title={primary.title}
                      aspectClass="aspect-[16/9]"
                    />
                    <div className="mt-4 space-y-2 flex-1">
                      <h4 className="font-editorial text-lg font-bold text-ink leading-snug group-hover:text-press transition-colors">
                        {primary.title}
                      </h4>
                      <p className="text-sm text-ink-soft leading-relaxed line-clamp-2">
                        {primary.excerpt || primary.subtitle}
                      </p>
                    </div>
                    <div className="mt-3 pt-3 border-t border-rule flex items-center justify-between text-xs text-muted">
                      <span>{primary.authorName}</span>
                      <span>{formatKannadaDate(primary.publishedAt)}</span>
                    </div>
                  </article>

                  {extras.length > 0 && (
                    <ul className="mt-4 pt-3 border-t border-rule space-y-2.5">
                      {extras.map((extra) => (
                        <li key={extra.id}>
                          <button
                            type="button"
                            onClick={() => onOpenArticle(extra)}
                            className="text-left text-sm font-medium text-ink hover:text-press transition-colors leading-snug cursor-pointer"
                          >
                            {extra.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer Banner Ad */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        <AdSlot placement="footer" ads={ads} publisherId={settings.adsensePublisherId} compact />
      </div>
    </div>
  );
}

function ArticleCard({ article, onOpen }: { article: Article; onOpen: () => void }) {
  return (
    <article
      onClick={onOpen}
      className="group cursor-pointer flex flex-col pb-5 border-b border-rule"
    >
      <ArticleMedia
        src={article.imageUrl}
        alt={article.imageAlt || article.title}
        category={article.category}
        title={article.title}
        aspectClass="aspect-[4/3]"
      />
      <div className="mt-3.5 space-y-2 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="font-semibold text-press">{CATEGORY_LABEL_MAP[article.category]}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readingTime} ನಿಮಿಷ ಓದು</span>
        </div>
        <h3 className="font-editorial text-lg font-bold text-ink leading-snug group-hover:text-press transition-colors line-clamp-3">
          {article.title}
        </h3>
        <p className="text-sm text-ink-soft leading-relaxed line-clamp-2 flex-1">
          {article.excerpt || article.subtitle}
        </p>
        <div className="flex items-center justify-between text-xs text-muted pt-1">
          <span>{article.authorName}</span>
          <span>{formatKannadaDate(article.publishedAt)}</span>
        </div>
      </div>
    </article>
  );
}

function MostReadRail({
  items,
  onOpenArticle,
}: {
  items: Article[];
  onOpenArticle: (article: Article) => void;
}) {
  return (
    <div className="border-t-2 border-ink pt-4">
      <h2 className="font-editorial text-xl font-bold text-ink mb-4">ಹೆಚ್ಚು ಓದಿದ ಸುದ್ದಿಗಳು</h2>
      <ol className="divide-y divide-rule">
        {items.map((item, idx) => (
          <li key={item.id} className="py-4 first:pt-1">
            <button
              type="button"
              onClick={() => onOpenArticle(item)}
              className="text-left w-full group flex gap-3.5 items-start cursor-pointer"
            >
              <span className="font-editorial text-xl font-bold text-press tabular-nums shrink-0 leading-none mt-0.5">
                {idx + 1}
              </span>
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-semibold text-muted">
                  {CATEGORY_LABEL_MAP[item.category]}
                </p>
                <h3 className="font-editorial text-[15px] font-bold text-ink leading-snug group-hover:text-press transition-colors">
                  {item.title}
                </h3>
                <p className="text-[11px] text-muted tabular-nums">
                  {(item.views || 0).toLocaleString('en-IN')} ವೀಕ್ಷಣೆಗಳು
                </p>
              </div>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
