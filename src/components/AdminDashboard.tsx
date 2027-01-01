import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  LayoutDashboard,
  FileText,
  PenSquare,
  Radio,
  FolderTree,
  Image as ImageIcon,
  Megaphone,
  BarChart3,
  Settings,
  ShieldCheck,
  LogOut,
  Plus,
  Trash2,
  Edit3,
  Download,
  Upload,
  ArrowLeft,
  Database,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import {
  AD_PLACEMENT_LABELS,
  ARTICLE_CATEGORIES,
  CATEGORY_LABEL_MAP,
  type AdPlacement,
  type Advertisement,
  type Article,
  type BackupLog,
  type BreakingNewsItem,
  type CategoryRecord,
  type MediaAsset,
  type SiteSettings,
} from '../lib/types';
import {
  authFetch,
  isVerifiedSuperAdmin,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  fetchAllAdsAdmin,
  fetchAllArticlesAdmin,
  fetchAllBreakingNewsAdmin,
  fetchAllCategoriesAdmin,
  fetchBackupLogsAdmin,
  fetchMediaAdmin,
  fetchPublicSettings,
  logBackupAction,
  removeAd,
  removeArticle,
  removeBreakingNews,
  removeMediaAsset,
  restoreArticlesFromBackup,
  saveAd,
  saveBreakingNews,
  saveCategory,
  saveMediaAsset,
  savePublicSettings,
  seedStarterEdition,
  syncUserProfile,
} from '../lib/repository';
import { DEFAULT_SETTINGS, INITIAL_MEDIA } from '../lib/seedData';
import { ArticleEditor } from './ArticleEditor';
import { BrandMark } from './BrandMark';

type AdminTab =
  | 'overview'
  | 'articles'
  | 'editor'
  | 'breaking'
  | 'categories'
  | 'media'
  | 'ads'
  | 'analytics'
  | 'settings'
  | 'security';

interface AnalyticsSummary {
  totalPageViews: number;
  totalArticleViews: number;
  sources: Record<string, number>;
  devices: Record<string, number>;
  categoryViews: Record<string, number>;
  daily: { date: string; pageViews: number; articleViews: number }[];
}

interface AdminDashboardProps {
  user: User | null;
  onExit: () => void;
  onDataChanged: () => void;
}

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'ಅವಲೋಕನ', icon: LayoutDashboard },
  { id: 'articles', label: 'ಸುದ್ದಿಗಳು ಮತ್ತು ಕರಡುಗಳು', icon: FileText },
  { id: 'editor', label: 'ಹೊಸ ಸುದ್ದಿ ಬರೆಯಿರಿ', icon: PenSquare },
  { id: 'breaking', label: 'ತಾಜಾ ಸುದ್ದಿ ಟಿಕ್ಕರ್', icon: Radio },
  { id: 'categories', label: 'ವಿಭಾಗಗಳ ನಿರ್ವಹಣೆ', icon: FolderTree },
  { id: 'media', label: 'ಮಾಧ್ಯಮ ಸಂಗ್ರಹ', icon: ImageIcon },
  { id: 'ads', label: 'ಜಾಹೀರಾತುಗಳು', icon: Megaphone },
  { id: 'analytics', label: 'ವಿಶ್ಲೇಷಣೆ', icon: BarChart3 },
  { id: 'settings', label: 'ಜಾಲತಾಣ ಸೆಟ್ಟಿಂಗ್ಸ್', icon: Settings },
  { id: 'security', label: 'ಸುರಕ್ಷತೆ ಮತ್ತು ಬ್ಯಾಕಪ್', icon: ShieldCheck },
];

export function AdminDashboard({ user, onExit, onDataChanged }: AdminDashboardProps) {
  const isAdmin = isVerifiedSuperAdmin(user);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'scheduled'>('all');

  const [articles, setArticles] = useState<Article[]>([]);
  const [breakingNews, setBreakingNews] = useState<BreakingNewsItem[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [backups, setBackups] = useState<BackupLog[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Forms state
  const [newTickerTitle, setNewTickerTitle] = useState('');
  const [newTickerSlug, setNewTickerSlug] = useState('');
  const [newTickerPriority, setNewTickerPriority] = useState(1);

  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdAdvertiser, setNewAdAdvertiser] = useState('');
  const [newAdHeadline, setNewAdHeadline] = useState('');
  const [newAdDesc, setNewAdDesc] = useState('');
  const [newAdPlacement, setNewAdPlacement] = useState<AdPlacement>('homepage_banner');
  const [newAdTargetUrl, setNewAdTargetUrl] = useState('');
  const [newAdType, setNewAdType] = useState<'native_card' | 'adsense_ready'>('native_card');

  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaAlt, setNewMediaAlt] = useState('');

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      await syncUserProfile();
      const [arts, brk, cats, adList, medList, pubSet, bkpList] = await Promise.all([
        fetchAllArticlesAdmin(),
        fetchAllBreakingNewsAdmin(),
        fetchAllCategoriesAdmin(),
        fetchAllAdsAdmin(),
        fetchMediaAdmin(),
        fetchPublicSettings(),
        fetchBackupLogsAdmin(),
      ]);
      setArticles(arts);
      setBreakingNews(brk);
      setCategories(cats);
      setAds(adList);
      setMedia(medList);
      if (pubSet) setSettings(pubSet);
      setBackups(bkpList);

      try {
        const res = await authFetch('/api/analytics/summary');
        if (res.ok) {
          setAnalytics((await res.json()) as AnalyticsSummary);
        }
      } catch {
        // Non-fatal
      }
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Sign-in gate when unauthenticated or non-admin
  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-paper border border-rule p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-rule pb-4">
            <BrandMark compact />
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              ಜಾಲತಾಣಕ್ಕೆ ಮರಳಿ
            </button>
          </div>

          <div className="space-y-2">
            <h1 className="font-editorial text-2xl font-bold text-ink">
              ಆಡ್ಮಿನ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಪ್ರವೇಶ
            </h1>
            <p className="text-sm text-ink-soft leading-relaxed">
              ವಿಚಾರ360 ಸಂಪಾದಕೀಯ ನಿರ್ವಹಣೆ ಕೇವಲ ಅಧಿಕೃತ ಗೂಗಲ್ ಖಾತೆಗೆ ಮಾತ್ರ ಸೀಮಿತವಾಗಿದೆ.
            </p>
          </div>

          {user && !isAdmin && (
            <div className="p-3.5 border border-press bg-press-soft text-xs text-press space-y-1">
              <p className="font-semibold">ಅನಧಿಕೃತ ಖಾತೆ</p>
              <p>
                {user.email} ಖಾತೆಗೆ ಸಂಪಾದಕೀಯ ಅನುಮತಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ಅಧಿಕೃತ ಆಡ್ಮಿನ್ ಖಾತೆಯಿಂದ
                ಲಾಗಿನ್ ಮಾಡಿ.
              </p>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="underline font-semibold mt-1 cursor-pointer"
              >
                ಲಾಗ್ ಔಟ್ ಮಾಡಿ
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle();
              } catch (err) {
                showToast('err', err instanceof Error ? err.message : 'ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ.');
              }
            }}
            className="w-full py-3 bg-ink text-paper text-sm font-semibold hover:bg-ink-soft transition-colors cursor-pointer"
          >
            ಗೂಗಲ್ ಖಾತೆಯ ಮೂಲಕ ಲಾಗಿನ್ ಮಾಡಿ
          </button>

          {toast && (
            <p className="text-xs text-press text-center">{toast.text}</p>
          )}
        </div>
      </div>
    );
  }

  const publishedCount = articles.filter((a) => a.status === 'published').length;
  const draftCount = articles.filter((a) => a.status === 'draft').length;
  const scheduledCount = articles.filter((a) => a.status === 'scheduled').length;
  const totalArticleViewsFromDb = articles.reduce((sum, a) => sum + (a.views || 0), 0);

  const filteredArticles =
    statusFilter === 'all' ? articles : articles.filter((a) => a.status === statusFilter);

  const handleSeedStarter = async () => {
    setBusy(true);
    try {
      await seedStarterEdition();
      await loadAll();
      onDataChanged();
      showToast('ok', 'ಆರಂಭಿಕ ಕನ್ನಡ ಆವೃತ್ತಿಯ ಎಲ್ಲಾ ಸುದ್ದಿಗಳು ಮತ್ತು ವಿಭಾಗಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'ಸೇರಿಸಲು ವಿಫಲವಾಗಿದೆ.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = async () => {
    const snapshot = {
      brand: 'VICHARA360',
      exportedAt: new Date().toISOString(),
      articles: articles.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
      breakingNews: breakingNews.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
      categories: categories.map(({ updatedAt: _u, ...rest }) => rest),
      ads: ads.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
      settings: { ...settings, updatedAt: undefined },
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vichara360-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    try {
      await logBackupAction({
        label: `JSON ಬ್ಯಾಕಪ್ (${new Date().toLocaleDateString('en-IN')})`,
        action: 'export',
        articleCount: articles.length,
        categoryCount: categories.length,
        adCount: ads.length,
      });
      await loadAll();
      showToast('ok', 'ಸಂಪೂರ್ಣ JSON ಬ್ಯಾಕಪ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ.');
    } catch {
      showToast('ok', 'ಬ್ಯಾಕಪ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ.');
    }
  };

  const handleRestoreBackup = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { articles?: Article[] };
      if (!Array.isArray(parsed.articles)) {
        throw new Error('ಮಾನ್ಯವಾದ ವಿಚಾರ360 ಬ್ಯಾಕಪ್ JSON ಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ.');
      }
      const restored = await restoreArticlesFromBackup(parsed.articles);
      await logBackupAction({
        label: `ಮರುಸ್ಥಾಪನೆ: ${file.name.slice(0, 40)}`,
        action: 'restore',
        articleCount: restored,
        categoryCount: categories.length,
        adCount: ads.length,
      });
      await loadAll();
      onDataChanged();
      showToast('ok', `${restored} ಲೇಖನಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಮರುಸ್ಥಾಪಿಸಲಾಗಿದೆ.`);
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'ಬ್ಯಾಕಪ್ ಮರುಸ್ಥಾಪನೆ ವಿಫಲವಾಗಿದೆ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col lg:flex-row">
      {/* Admin Left Sidebar */}
      <aside className="w-full lg:w-64 bg-ink text-paper shrink-0 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-ink">
        <div>
          <div className="px-5 py-4 border-b border-paper/15 flex items-center justify-between">
            <BrandMark compact inverted />
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'editor') setEditingArticle(null);
                    setActiveTab(tab.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-press text-paper'
                      : 'text-paper/80 hover:bg-paper/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-paper/15 hidden lg:block space-y-3 text-xs">
          <p className="text-paper/70 truncate">{user.email}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onExit}
              className="flex-1 py-2 border border-paper/25 text-paper hover:bg-paper/10 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              ಜಾಲತಾಣ
            </button>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="px-3 py-2 border border-paper/25 text-paper hover:bg-paper/10 inline-flex items-center justify-center cursor-pointer"
              aria-label="ಲಾಗ್ ಔಟ್"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 space-y-6">
        {/* Top bar inside admin */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
          <div>
            <p className="text-xs font-semibold text-press">ವಿಚಾರ360 ಸಂಪಾದಕೀಯ ನಿರ್ವಹಣೆ</p>
            <h1 className="font-editorial text-2xl font-bold text-ink">
              {ADMIN_TABS.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              className="lg:hidden px-3 py-2 border border-rule bg-paper text-xs font-semibold text-ink cursor-pointer"
            >
              ಜಾಲತಾಣ ನೋಡಿ
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingArticle(null);
                setActiveTab('editor');
              }}
              className="px-4 py-2 bg-press text-paper text-xs font-semibold hover:bg-press-dark inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              ಹೊಸ ಸುದ್ದಿ
            </button>
          </div>
        </div>

        {toast && (
          <div
            className={`px-4 py-3 text-sm border ${
              toast.type === 'ok'
                ? 'border-green-700 bg-green-50 text-green-900'
                : 'border-press bg-press-soft text-press'
            }`}
          >
            {toast.text}
          </div>
        )}

        {loading && (
          <div className="p-6 border border-rule bg-paper text-sm text-muted">
            ಮಾಹಿತಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...
          </div>
        )}

        {/* TAB 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {articles.length === 0 && !loading && (
              <div className="border border-rule-strong bg-paper p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <h2 className="font-editorial text-lg font-bold text-ink">
                    ಆರಂಭಿಕ ಕನ್ನಡ ಆವೃತ್ತಿಯನ್ನು ಡೇಟಾಬೇಸ್‌ಗೆ ಆಮದು ಮಾಡಿ
                  </h2>
                  <p className="text-sm text-ink-soft">
                    10 ವಿಭಾಗಗಳ ಸಿದ್ಧ ಸುದ್ದಿಗಳು, ತಾಜಾ ಸುದ್ದಿ ಟಿಕ್ಕರ್, ಜಾಹೀರಾತು ಸ್ಥಳಗಳು ಮತ್ತು
                    ಸಂಪಾದಕೀಯ ಚಿತ್ರಗಳನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ Firestore ನಲ್ಲಿ ಉಳಿಸಬಹುದು.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSeedStarter}
                  className="px-4 py-2.5 bg-ink text-paper text-xs font-semibold hover:bg-ink-soft inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Database className="w-4 h-4" />
                  {busy ? 'ಸೇರಿಸಲಾಗುತ್ತಿದೆ...' : 'ಆರಂಭಿಕ ಆವೃತ್ತಿ ಸೇರಿಸಿ'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatTile label="ಪ್ರಕಟಿತ ಸುದ್ದಿಗಳು" value={publishedCount} />
              <StatTile label="ಕರಡು ಲೇಖನಗಳು" value={draftCount} />
              <StatTile label="ನಿಗದಿತ ಸುದ್ದಿಗಳು" value={scheduledCount} />
              <StatTile
                label="ಒಟ್ಟು ಲೇಖನ ವೀಕ್ಷಣೆ"
                value={totalArticleViewsFromDb || analytics?.totalArticleViews || 0}
              />
            </div>

            <div className="bg-paper border border-rule p-6">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-rule">
                <h2 className="font-editorial text-lg font-bold text-ink">ಇತ್ತೀಚಿನ ಲೇಖನಗಳು</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('articles')}
                  className="text-xs font-semibold text-press cursor-pointer"
                >
                  ಎಲ್ಲವನ್ನೂ ನಿರ್ವಹಿಸಿ
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted border-b border-rule">
                    <tr>
                      <th className="py-2.5 pr-4">ಶೀರ್ಷಿಕೆ</th>
                      <th className="py-2.5 pr-4">ವಿಭಾಗ</th>
                      <th className="py-2.5 pr-4">ಸ್ಥಿತಿ</th>
                      <th className="py-2.5 pr-4 text-right">ವೀಕ್ಷಣೆ</th>
                      <th className="py-2.5 text-right">ಕ್ರಿಯೆ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {articles.slice(0, 6).map((art) => (
                      <tr key={art.id}>
                        <td className="py-3 pr-4 font-medium text-ink max-w-md truncate">
                          {art.title}
                        </td>
                        <td className="py-3 pr-4 text-muted">
                          {CATEGORY_LABEL_MAP[art.category]}
                        </td>
                        <td className="py-3 pr-4 text-xs text-ink-soft">
                          {statusLabelKn(art.status)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-muted">
                          {(art.views || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingArticle(art);
                              setActiveTab('editor');
                            }}
                            className="text-xs font-semibold text-press hover:underline cursor-pointer"
                          >
                            ಸಂಪಾದಿಸಿ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Articles & Drafts */}
        {activeTab === 'articles' && (
          <div className="bg-paper border border-rule p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2 border-b border-rule pb-4">
              {(['all', 'published', 'draft', 'scheduled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 text-xs font-semibold border cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-ink text-paper border-ink'
                      : 'bg-paper text-ink-soft border-rule hover:border-ink'
                  }`}
                >
                  {st === 'all' ? 'ಎಲ್ಲಾ' : statusLabelKn(st)}
                </button>
              ))}
            </div>

            {filteredArticles.length === 0 ? (
              <p className="text-sm text-muted py-10 text-center">
                ಈ ಫಿಲ್ಟರ್‌ನಲ್ಲಿ ಯಾವುದೇ ಲೇಖನಗಳಿಲ್ಲ.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted border-b border-rule">
                    <tr>
                      <th className="py-2.5 pr-4">ಶೀರ್ಷಿಕೆ</th>
                      <th className="py-2.5 pr-4">ವಿಭಾಗ</th>
                      <th className="py-2.5 pr-4">ಲೇಖಕರು</th>
                      <th className="py-2.5 pr-4">ಸ್ಥಿತಿ</th>
                      <th className="py-2.5 pr-4 text-right">ವೀಕ್ಷಣೆ</th>
                      <th className="py-2.5 text-right">ಕ್ರಿಯೆಗಳು</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {filteredArticles.map((art) => (
                      <tr key={art.id}>
                        <td className="py-3 pr-4 font-medium text-ink max-w-sm">
                          <p className="line-clamp-1">{art.title}</p>
                        </td>
                        <td className="py-3 pr-4 text-muted">
                          {CATEGORY_LABEL_MAP[art.category]}
                        </td>
                        <td className="py-3 pr-4 text-muted">{art.authorName}</td>
                        <td className="py-3 pr-4 text-xs text-ink-soft">
                          {statusLabelKn(art.status)}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-muted">
                          {(art.views || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingArticle(art);
                              setActiveTab('editor');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-press cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            ಸಂಪಾದಿಸಿ
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await removeArticle(art.id);
                                await loadAll();
                                onDataChanged();
                                showToast('ok', 'ಲೇಖನವನ್ನು ಅಳಿಸಲಾಗಿದೆ.');
                              } catch (err) {
                                showToast('err', err instanceof Error ? err.message : 'ದೋಷ');
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-press hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            ಅಳಿಸಿ
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Rich Editor */}
        {activeTab === 'editor' && (
          <ArticleEditor
            initialArticle={editingArticle}
            mediaLibrary={media.length > 0 ? media : INITIAL_MEDIA}
            onSaved={async () => {
              await loadAll();
              onDataChanged();
              setEditingArticle(null);
              setActiveTab('articles');
              showToast('ok', 'ಸುದ್ದಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.');
            }}
            onCancel={() => {
              setEditingArticle(null);
              setActiveTab('articles');
            }}
            onMediaUploaded={loadAll}
          />
        )}

        {/* TAB 4: Breaking News Ticker */}
        {activeTab === 'breaking' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (newTickerTitle.trim().length < 3) return;
                try {
                  await saveBreakingNews({
                    title: newTickerTitle,
                    articleSlug: newTickerSlug,
                    priority: newTickerPriority,
                    active: true,
                  });
                  setNewTickerTitle('');
                  setNewTickerSlug('');
                  await loadAll();
                  onDataChanged();
                  showToast('ok', 'ತಾಜಾ ಸುದ್ದಿ ಟಿಕ್ಕರ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.');
                } catch (err) {
                  showToast('err', err instanceof Error ? err.message : 'ದೋಷ');
                }
              }}
              className="bg-paper border border-rule p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
            >
              <div className="md:col-span-6">
                <label className="block text-xs font-semibold text-ink mb-1">
                  ತಾಜಾ ಸುದ್ದಿ ಶೀರ್ಷಿಕೆ
                </label>
                <input
                  type="text"
                  value={newTickerTitle}
                  onChange={(e) => setNewTickerTitle(e.target.value)}
                  maxLength={200}
                  placeholder="ತ್ವರಿತ ಕನ್ನಡ ಸುದ್ದಿ..."
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-ink mb-1">
                  ಲೇಖನದ Slug (ಐಚ್ಛಿಕ)
                </label>
                <input
                  type="text"
                  value={newTickerSlug}
                  onChange={(e) => setNewTickerSlug(e.target.value)}
                  placeholder="article-slug"
                  className="w-full px-3 py-2 border border-rule text-xs font-mono"
                />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-ink mb-1">ಆದ್ಯತೆ</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newTickerPriority}
                  onChange={(e) => setNewTickerPriority(Number(e.target.value) || 1)}
                  className="w-full px-2 py-2 border border-rule text-sm tabular-nums"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-press text-paper text-xs font-semibold cursor-pointer"
                >
                  ಸೇರಿಸಿ
                </button>
              </div>
            </form>

            <div className="bg-paper border border-rule divide-y divide-rule">
              {breakingNews.length === 0 ? (
                <p className="p-6 text-sm text-muted">ಯಾವುದೇ ತಾಜಾ ಸುದ್ದಿ ಟಿಕ್ಕರ್ ಸೇರಿಸಲಾಗಿಲ್ಲ.</p>
              ) : (
                breakingNews.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{item.title}</p>
                      <p className="text-xs text-muted">
                        ಆದ್ಯತೆ: {item.priority} · {item.active ? 'ಸಕ್ರಿಯ' : 'ನಿಷ್ಕ್ರಿಯ'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await saveBreakingNews({
                            id: item.id,
                            title: item.title,
                            articleSlug: item.articleSlug,
                            priority: item.priority,
                            active: !item.active,
                          });
                          await loadAll();
                          onDataChanged();
                        }}
                        className="px-3 py-1.5 border border-rule text-xs font-semibold cursor-pointer"
                      >
                        {item.active ? 'ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ' : 'ಸಕ್ರಿಯಗೊಳಿಸಿ'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removeBreakingNews(item.id);
                          await loadAll();
                          onDataChanged();
                        }}
                        className="text-xs font-semibold text-press cursor-pointer"
                      >
                        ಅಳಿಸಿ
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: Category Management */}
        {activeTab === 'categories' && (
          <div className="bg-paper border border-rule divide-y divide-rule">
            <div className="p-4 bg-cream text-xs text-ink-soft">
              ವಿಚಾರ360 ಕೇವಲ ಅನುಮೋದಿತ 10 ಸುದ್ದಿ ವಿಭಾಗಗಳನ್ನು (+ ಮುಖಪುಟ) ಮಾತ್ರ ಹೊಂದಿದೆ.
            </div>
            {ARTICLE_CATEGORIES.map((def) => {
              const saved = categories.find((c) => c.slug === def.slug);
              return (
                <CategoryRow
                  key={def.slug}
                  slug={def.slug}
                  nameKn={saved?.nameKn || def.nameKn}
                  descriptionKn={saved?.descriptionKn || def.descriptionKn}
                  order={saved?.order || def.order}
                  active={saved?.active ?? true}
                  onSave={async (rec) => {
                    await saveCategory(rec);
                    await loadAll();
                    onDataChanged();
                    showToast('ok', `${rec.nameKn} ವಿಭಾಗ ನವೀಕರಿಸಲಾಗಿದೆ.`);
                  }}
                />
              );
            })}
          </div>
        )}

        {/* TAB 6: Media Library */}
        {activeTab === 'media' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newMediaUrl.trim() || !newMediaTitle.trim()) return;
                try {
                  await saveMediaAsset({
                    title: newMediaTitle,
                    url: newMediaUrl,
                    altText: newMediaAlt || newMediaTitle,
                    caption: '',
                    credit: 'ವಿಚಾರ360',
                    category: 'karnataka',
                  });
                  setNewMediaTitle('');
                  setNewMediaUrl('');
                  setNewMediaAlt('');
                  await loadAll();
                  showToast('ok', 'ಮಾಧ್ಯಮ ಚಿತ್ರವನ್ನು ಸಂಗ್ರಹಕ್ಕೆ ಸೇರಿಸಲಾಗಿದೆ.');
                } catch (err) {
                  showToast('err', err instanceof Error ? err.message : 'ದೋಷ');
                }
              }}
              className="bg-paper border border-rule p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
            >
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-ink mb-1">ಶೀರ್ಷಿಕೆ</label>
                <input
                  type="text"
                  value={newMediaTitle}
                  onChange={(e) => setNewMediaTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-ink mb-1">ಚಿತ್ರದ URL</label>
                <input
                  type="text"
                  value={newMediaUrl}
                  onChange={(e) => setNewMediaUrl(e.target.value)}
                  placeholder="https://... ಅಥವಾ /uploads/..."
                  className="w-full px-3 py-2 border border-rule text-xs font-mono"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-ink mb-1">Alt Text</label>
                <input
                  type="text"
                  value={newMediaAlt}
                  onChange={(e) => setNewMediaAlt(e.target.value)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2.5 bg-ink text-paper text-xs font-semibold cursor-pointer"
                >
                  ಸೇರಿಸಿ
                </button>
              </div>
            </form>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {(media.length > 0 ? media : INITIAL_MEDIA).map((item) => (
                <div key={item.id} className="bg-paper border border-rule overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.altText}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover bg-cream"
                  />
                  <div className="p-3 space-y-2">
                    <p className="text-xs font-semibold text-ink truncate">{item.title}</p>
                    <div className="flex items-center justify-between text-[11px] text-muted">
                      <span>{item.category}</span>
                      {media.length > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await removeMediaAsset(item.id);
                            await loadAll();
                          }}
                          className="text-press hover:underline cursor-pointer"
                        >
                          ಅಳಿಸಿ
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: Advertisements */}
        {activeTab === 'ads' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newAdTitle.trim() || !newAdAdvertiser.trim()) return;
                try {
                  await saveAd({
                    title: newAdTitle,
                    advertiser: newAdAdvertiser,
                    headline: newAdHeadline || newAdTitle,
                    description: newAdDesc,
                    placement: newAdPlacement,
                    imageUrl: '',
                    targetUrl: newAdTargetUrl,
                    adCodeType: newAdType,
                    active: true,
                    impressions: 0,
                    clicks: 0,
                  });
                  setNewAdTitle('');
                  setNewAdAdvertiser('');
                  setNewAdHeadline('');
                  setNewAdDesc('');
                  setNewAdTargetUrl('');
                  await loadAll();
                  onDataChanged();
                  showToast('ok', 'ಜಾಹೀರಾತು ಯಶಸ್ವಿಯಾಗಿ ಸೇರಿಸಲಾಗಿದೆ.');
                } catch (err) {
                  showToast('err', err instanceof Error ? err.message : 'ದೋಷ');
                }
              }}
              className="bg-paper border border-rule p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಜಾಹೀರಾತು ಹೆಸರು</label>
                <input
                  type="text"
                  value={newAdTitle}
                  onChange={(e) => setNewAdTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಪ್ರಾಯೋಜಕರು</label>
                <input
                  type="text"
                  value={newAdAdvertiser}
                  onChange={(e) => setNewAdAdvertiser(e.target.value)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಸ್ಥಳ (Placement)</label>
                <select
                  value={newAdPlacement}
                  onChange={(e) => setNewAdPlacement(e.target.value as AdPlacement)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                >
                  {(Object.keys(AD_PLACEMENT_LABELS) as AdPlacement[]).map((k) => (
                    <option key={k} value={k}>
                      {AD_PLACEMENT_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಮಾದರಿ</label>
                <select
                  value={newAdType}
                  onChange={(e) => setNewAdType(e.target.value as 'native_card' | 'adsense_ready')}
                  className="w-full px-3 py-2 border border-rule text-sm"
                >
                  <option value="native_card">ನೇರ ಪ್ರಾಯೋಜಿತ ಜಾಹೀರಾತು</option>
                  <option value="adsense_ready">Google AdSense Ready</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಶೀರ್ಷಿಕೆ</label>
                <input
                  type="text"
                  value={newAdHeadline}
                  onChange={(e) => setNewAdHeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಲಿಂಕ್ URL</label>
                <input
                  type="text"
                  value={newAdTargetUrl}
                  onChange={(e) => setNewAdTargetUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-rule text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2 flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-ink mb-1">ವಿವರಣೆ</label>
                  <input
                    type="text"
                    value={newAdDesc}
                    onChange={(e) => setNewAdDesc(e.target.value)}
                    className="w-full px-3 py-2 border border-rule text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-press text-paper text-xs font-semibold cursor-pointer"
                >
                  ಸೇರಿಸಿ
                </button>
              </div>
            </form>

            <div className="bg-paper border border-rule divide-y divide-rule">
              {ads.map((ad) => (
                <div key={ad.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-ink">{ad.title}</p>
                    <p className="text-xs text-muted">
                      {AD_PLACEMENT_LABELS[ad.placement]} · {ad.advertiser} ·{' '}
                      {ad.active ? 'ಸಕ್ರಿಯ' : 'ನಿಷ್ಕ್ರಿಯ'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await saveAd({ ...ad, active: !ad.active });
                        await loadAll();
                        onDataChanged();
                      }}
                      className="px-3 py-1.5 border border-rule text-xs font-semibold cursor-pointer"
                    >
                      {ad.active ? 'ನಿಲ್ಲಿಸಿ' : 'ಪ್ರಾರಂಭಿಸಿ'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeAd(ad.id);
                        await loadAll();
                        onDataChanged();
                      }}
                      className="text-xs font-semibold text-press cursor-pointer"
                    >
                      ಅಳಿಸಿ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: Analytics */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatTile label="ಒಟ್ಟು ಪುಟ ವೀಕ್ಷಣೆಗಳು" value={analytics?.totalPageViews || 0} />
              <StatTile label="ಲೇಖನ ಓದುಗಳು" value={analytics?.totalArticleViews || 0} />
              <StatTile label="ಮೊಬೈಲ್ ಓದುಗರು" value={analytics?.devices?.mobile || 0} />
              <StatTile label="ಡೆಸ್ಕ್‌ಟಾಪ್ ಓದುಗರು" value={analytics?.devices?.desktop || 0} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-paper border border-rule p-6">
                <h2 className="font-editorial text-lg font-bold text-ink mb-4">
                  ದೈನಂದಿನ ಓದುಗರ ಪ್ರವೃತ್ತಿ
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics?.daily || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E3DDD2" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="pageViews"
                        name="ಪುಟ ವೀಕ್ಷಣೆ"
                        stroke="#141413"
                        fill="#F1ECE2"
                      />
                      <Area
                        type="monotone"
                        dataKey="articleViews"
                        name="ಲೇಖನ ವೀಕ್ಷಣೆ"
                        stroke="#991B1B"
                        fill="#FEF2F2"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-paper border border-rule p-6">
                <h2 className="font-editorial text-lg font-bold text-ink mb-4">
                  ಟ್ರಾಫಿಕ್ ಮೂಲಗಳು
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={Object.entries(analytics?.sources || {}).map(([name, value]) => ({
                        name,
                        value,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E3DDD2" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="ವೀಕ್ಷಣೆಗಳು" fill="#991B1B" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bg-paper border border-rule p-6">
              <h2 className="font-editorial text-lg font-bold text-ink mb-4">
                ಜನಪ್ರಿಯ ಲೇಖನಗಳು (Top Articles)
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted border-b border-rule">
                    <tr>
                      <th className="py-2 pr-4">ಶೀರ್ಷಿಕೆ</th>
                      <th className="py-2 pr-4">ವಿಭಾಗ</th>
                      <th className="py-2 text-right">ವೀಕ್ಷಣೆಗಳು</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule">
                    {[...articles]
                      .sort((a, b) => (b.views || 0) - (a.views || 0))
                      .slice(0, 6)
                      .map((art) => (
                        <tr key={art.id}>
                          <td className="py-2.5 pr-4 font-medium text-ink">{art.title}</td>
                          <td className="py-2.5 pr-4 text-muted">
                            {CATEGORY_LABEL_MAP[art.category]}
                          </td>
                          <td className="py-2.5 text-right tabular-nums font-mono">
                            {(art.views || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 9: Website Settings */}
        {activeTab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await savePublicSettings(settings);
                onDataChanged();
                showToast('ok', 'ಜಾಲತಾಣದ ಸೆಟ್ಟಿಂಗ್ಸ್ ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ.');
              } catch (err) {
                showToast('err', err instanceof Error ? err.message : 'ದೋಷ');
              }
            }}
            className="bg-paper border border-rule p-6 max-w-3xl space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಜಾಲತಾಣದ ಹೆಸರು</label>
                <input
                  type="text"
                  value={settings.siteName}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಸಂಪರ್ಕ ಇಮೇಲ್</label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-rule text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">ಟ್ಯಾಗ್‌ಲೈನ್</label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full px-3 py-2 border border-rule text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">ಕಚೇರಿ ವಿಳಾಸ</label>
              <input
                type="text"
                value={settings.officeAddress}
                onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })}
                className="w-full px-3 py-2 border border-rule text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-rule">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Google Analytics 4 Measurement ID
                </label>
                <input
                  type="text"
                  value={settings.ga4MeasurementId}
                  onChange={(e) => setSettings({ ...settings, ga4MeasurementId: e.target.value })}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 border border-rule text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Google AdSense Publisher ID
                </label>
                <input
                  type="text"
                  value={settings.adsensePublisherId}
                  onChange={(e) => setSettings({ ...settings, adsensePublisherId: e.target.value })}
                  placeholder="ca-pub-0000000000000000"
                  className="w-full px-3 py-2 border border-rule text-xs font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-press text-paper text-sm font-semibold hover:bg-press-dark cursor-pointer"
            >
              ಸೆಟ್ಟಿಂಗ್ಸ್ ಉಳಿಸಿ
            </button>
          </form>
        )}

        {/* TAB 10: Security & Backup */}
        {activeTab === 'security' && (
          <div className="space-y-6 max-w-3xl">
            <div className="bg-paper border border-rule p-6 space-y-4">
              <h2 className="font-editorial text-lg font-bold text-ink">
                ಡೇಟಾಬೇಸ್ ಬ್ಯಾಕಪ್ ಮತ್ತು ಮರುಸ್ಥಾಪನೆ
              </h2>
              <p className="text-sm text-ink-soft leading-relaxed">
                ಎಲ್ಲಾ ಸುದ್ದಿಗಳು, ತಾಜಾ ಸುದ್ದಿ ಟಿಕ್ಕರ್, ವಿಭಾಗಗಳು ಮತ್ತು ಜಾಹೀರಾತುಗಳ ಸಂಪೂರ್ಣ JSON
                ಪ್ರತಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಹಿಂದಿನ ಬ್ಯಾಕಪ್‌ನಿಂದ ಮರುಸ್ಥಾಪಿಸಿ.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="px-4 py-2.5 bg-ink text-paper text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  ಬ್ಯಾಕಪ್ ಡೌನ್‌ಲೋಡ್ (JSON)
                </button>
                <label className="px-4 py-2.5 border border-ink bg-paper text-xs font-semibold text-ink hover:bg-cream inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  ಬ್ಯಾಕಪ್ ಮರುಸ್ಥಾಪಿಸಿ
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleRestoreBackup(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="bg-paper border border-rule p-6 space-y-3">
              <h2 className="font-editorial text-lg font-bold text-ink">
                ಬ್ಯಾಕಪ್ ಇತಿಹಾಸ
              </h2>
              {backups.length === 0 ? (
                <p className="text-sm text-muted">ಇನ್ನೂ ಯಾವುದೇ ಬ್ಯಾಕಪ್ ದಾಖಲಾಗಿಲ್ಲ.</p>
              ) : (
                <ul className="divide-y divide-rule text-sm">
                  {backups.map((b) => (
                    <li key={b.id} className="py-3 flex items-center justify-between gap-4">
                      <span>{b.label}</span>
                      <span className="text-xs text-muted tabular-nums">
                        {b.articleCount} ಲೇಖನಗಳು · {b.action === 'export' ? 'ಡೌನ್‌ಲೋಡ್' : 'ಮರುಸ್ಥಾಪನೆ'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-paper border border-rule p-5 space-y-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="font-editorial text-3xl font-bold text-ink tabular-nums">
        {value.toLocaleString('en-IN')}
      </p>
    </div>
  );
}

function CategoryRow({
  slug,
  nameKn,
  descriptionKn,
  order,
  active,
  onSave,
}: {
  slug: CategoryRecord['slug'];
  nameKn: string;
  descriptionKn: string;
  order: number;
  active: boolean;
  onSave: (rec: {
    slug: CategoryRecord['slug'];
    nameKn: string;
    descriptionKn: string;
    order: number;
    active: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(nameKn);
  const [desc, setDesc] = useState(descriptionKn);
  const [ord, setOrd] = useState(order);
  const [act, setAct] = useState(active);

  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
      <div className="md:col-span-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-2.5 py-1.5 border border-rule text-sm font-semibold"
        />
      </div>
      <div className="md:col-span-6">
        <input
          type="text"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="w-full px-2.5 py-1.5 border border-rule text-xs"
        />
      </div>
      <div className="md:col-span-1">
        <input
          type="number"
          min={1}
          max={20}
          value={ord}
          onChange={(e) => setOrd(Number(e.target.value) || 1)}
          className="w-full px-2 py-1.5 border border-rule text-xs tabular-nums"
        />
      </div>
      <div className="md:col-span-1">
        <label className="flex items-center gap-1 text-xs cursor-pointer">
          <input type="checkbox" checked={act} onChange={(e) => setAct(e.target.checked)} />
          ಸಕ್ರಿಯ
        </label>
      </div>
      <div className="md:col-span-2 text-right">
        <button
          type="button"
          onClick={() => onSave({ slug, nameKn: name, descriptionKn: desc, order: ord, active: act })}
          className="px-3 py-1.5 bg-ink text-paper text-xs font-semibold cursor-pointer"
        >
          ಉಳಿಸಿ
        </button>
      </div>
    </div>
  );
}

function statusLabelKn(status: Article['status']): string {
  if (status === 'published') return 'ಪ್ರಕಟಿತ';
  if (status === 'scheduled') return 'ನಿಗದಿತ';
  return 'ಕರಡು';
}
