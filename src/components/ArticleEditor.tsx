import { useRef, useState } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  Quote,
  List,
  Eye,
  Edit3,
  Upload,
  Save,
  Send,
  CalendarClock,
  ArrowLeft,
  Image as ImageIcon,
} from 'lucide-react';
import {
  ARTICLE_CATEGORIES,
  estimateReadingTimeKn,
  slugifyLatin,
  type Article,
  type ArticleCategorySlug,
  type ArticleStatus,
  type MediaAsset,
} from '../lib/types';
import { authFetch } from '../lib/firebase';
import { saveArticle, saveMediaAsset, type ArticleFormPayload } from '../lib/repository';
import { ArticleMedia } from './ArticleMedia';

interface ArticleEditorProps {
  initialArticle?: Article | null;
  mediaLibrary: MediaAsset[];
  onSaved: (articleId: string) => void;
  onCancel: () => void;
  onMediaUploaded: () => void;
}

export function ArticleEditor({
  initialArticle,
  mediaLibrary,
  onSaved,
  onCancel,
  onMediaUploaded,
}: ArticleEditorProps) {
  const [title, setTitle] = useState(initialArticle?.title || '');
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle || '');
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');
  const [slug, setSlug] = useState(initialArticle?.slug || '');
  const [content, setContent] = useState(initialArticle?.content || '');
  const [category, setCategory] = useState<ArticleCategorySlug>(
    initialArticle?.category || 'karnataka'
  );
  const [tagsInput, setTagsInput] = useState(initialArticle?.tags.join(', ') || '');
  const [authorName, setAuthorName] = useState(initialArticle?.authorName || 'ವಿಚಾರ360 ಸಂಪಾದಕೀಯ');
  const [imageUrl, setImageUrl] = useState(initialArticle?.imageUrl || '');
  const [imageAlt, setImageAlt] = useState(initialArticle?.imageAlt || '');
  const [imageCaption, setImageCaption] = useState(initialArticle?.imageCaption || '');
  const [imageCredit, setImageCredit] = useState(initialArticle?.imageCredit || 'ವಿಚಾರ360');
  const [featured, setFeatured] = useState(initialArticle?.featured ?? false);
  const [leadStory, setLeadStory] = useState(initialArticle?.leadStory ?? false);
  const [seoTitle, setSeoTitle] = useState(initialArticle?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialArticle?.seoDescription || '');
  const [scheduledFor, setScheduledFor] = useState(initialArticle?.scheduledFor || '');

  const [previewMode, setPreviewMode] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const readingTime = estimateReadingTimeKn(content || subtitle);

  const insertFormat = (prefix: string, suffix = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || 'ಪಠ್ಯ';
    const next = content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const handleImageFile = async (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('ದಯವಿಟ್ಟು JPG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಮಾತ್ರ ಆಯ್ಕೆಮಾಡಿ.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('ಚಿತ್ರದ ಗಾತ್ರ 4MB ಒಳಗಿರಬೇಕು.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1280, 0.82);
      const res = await authFetch('/api/media/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ವಿಫಲವಾಗಿದೆ.');
      }
      const result = (await res.json()) as { url: string };
      setImageUrl(result.url);
      if (!imageAlt) setImageAlt(title || file.name.replace(/\.[^.]+$/, ''));
      await saveMediaAsset({
        title: title.slice(0, 120) || file.name,
        url: result.url,
        altText: imageAlt || title || 'ಸುದ್ದಿ ಚಿತ್ರ',
        caption: imageCaption,
        credit: imageCredit || 'ವಿಚಾರ360',
        category,
      });
      onMediaUploaded();
      setSuccessMsg('ಚಿತ್ರವನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ವಿಫಲವಾಗಿದೆ.');
    } finally {
      setUploading(false);
    }
  };

  const submitArticle = async (targetStatus: ArticleStatus) => {
    setError(null);
    setSuccessMsg(null);
    if (title.trim().length < 3) {
      setError('ದಯವಿಟ್ಟು ಕನಿಷ್ಠ 3 ಅಕ್ಷರಗಳ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ ನಮೂದಿಸಿ.');
      return;
    }
    if (content.trim().length < 10) {
      setError('ದಯವಿಟ್ಟು ಲೇಖನದ ವಿಷಯವನ್ನು ಬರೆಯಿರಿ (ಕನಿಷ್ಠ 10 ಅಕ್ಷರಗಳು).');
      return;
    }
    if (targetStatus === 'scheduled' && !scheduledFor) {
      setError('ನಿಗದಿತ ಪ್ರಕಟಣೆಗಾಗಿ ದಿನಾಂಕ ಮತ್ತು ಸಮಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.');
      return;
    }

    setSaving(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10);

      const finalSlug = slug.trim() ? slugifyLatin(slug) : slugifyLatin(title, 'vichara-news');
      const payload: ArticleFormPayload = {
        id: initialArticle?.id,
        slug: finalSlug,
        title: title.trim(),
        subtitle: subtitle.trim(),
        excerpt: excerpt.trim() || subtitle.trim().slice(0, 240) || content.trim().slice(0, 200),
        content: content.trim(),
        category,
        tags,
        authorName: authorName.trim() || 'ವಿಚಾರ360 ಸಂಪಾದಕೀಯ',
        imageUrl: imageUrl.trim(),
        imageAlt: imageAlt.trim() || title.trim().slice(0, 180),
        imageCaption: imageCaption.trim(),
        imageCredit: imageCredit.trim(),
        status: targetStatus,
        featured,
        leadStory,
        views: initialArticle?.views ?? 0,
        readingTime,
        seoTitle: seoTitle.trim() || `${title.trim()} | ವಿಚಾರ360`.slice(0, 160),
        seoDescription:
          seoDescription.trim() ||
          excerpt.trim() ||
          subtitle.trim() ||
          title.trim().slice(0, 160),
        publishedAt:
          targetStatus === 'published'
            ? initialArticle?.publishedAt || new Date().toISOString()
            : initialArticle?.publishedAt || '',
        scheduledFor: targetStatus === 'scheduled' ? scheduledFor : '',
      };
      const savedId = await saveArticle(payload);
      onSaved(savedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ಲೇಖನ ಉಳಿಸುವಲ್ಲಿ ದೋಷ ಸಂಭವಿಸಿದೆ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-rule">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-press cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            ಪಟ್ಟಿಗೆ ಮರಳಿ
          </button>
          <h2 className="font-editorial text-xl font-bold text-ink">
            {initialArticle ? 'ಲೇಖನ ಸಂಪಾದನೆ' : 'ಹೊಸ ಕನ್ನಡ ಸುದ್ದಿ ಬರೆಯಿರಿ'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="px-3 py-2 border border-rule bg-paper text-xs font-semibold text-ink hover:border-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            {previewMode ? <Edit3 className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {previewMode ? 'ಸಂಪಾದನೆ' : 'ಪೂರ್ವವೀಕ್ಷಣೆ'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitArticle('draft')}
            className="px-3.5 py-2 border border-ink bg-paper text-xs font-semibold text-ink hover:bg-cream inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            ಕರಡು ಉಳಿಸಿ
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitArticle('scheduled')}
            className="px-3.5 py-2 border border-rule-strong bg-cream text-xs font-semibold text-ink hover:border-ink inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            ನಿಗದಿಪಡಿಸಿ
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitArticle('published')}
            className="px-4 py-2 bg-press text-paper text-xs font-semibold hover:bg-press-dark inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {initialArticle?.status === 'published' ? 'ನವೀಕರಿಸಿ' : 'ಪ್ರಕಟಿಸಿ'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 border border-press bg-press-soft text-sm text-press">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 border border-green-700 bg-green-50 text-sm text-green-900">
          {successMsg}
        </div>
      )}

      {previewMode ? (
        <div className="max-w-3xl bg-paper border border-rule p-6 sm:p-8 space-y-5">
          <p className="text-xs font-semibold text-press">
            {ARTICLE_CATEGORIES.find((c) => c.slug === category)?.nameKn} · {readingTime} ನಿಮಿಷ ಓದು
          </p>
          <h1 className="font-editorial text-3xl font-extrabold text-ink leading-snug">
            {title || 'ಶೀರ್ಷಿಕೆ ಇಲ್ಲ'}
          </h1>
          <p className="text-lg text-ink-soft leading-relaxed">{subtitle}</p>
          <p className="text-xs text-muted">{authorName}</p>
          <ArticleMedia
            src={imageUrl}
            alt={imageAlt || title}
            category={category}
            title={title}
            aspectClass="aspect-[16/9]"
          />
          {imageCaption && (
            <p className="text-xs text-muted">
              {imageCaption} {imageCredit ? `(${imageCredit})` : ''}
            </p>
          )}
          <div className="pt-4 border-t border-rule whitespace-pre-wrap text-[16px] leading-[1.85] text-ink-soft">
            {content}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Writing Column */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                ಕನ್ನಡ ಶೀರ್ಷಿಕೆ (Headline) *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={220}
                placeholder="ಪ್ರಮುಖ ಸುದ್ದಿಯ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಶೀರ್ಷಿಕೆ ಬರೆಯಿರಿ..."
                className="w-full px-3.5 py-2.5 border border-rule bg-paper font-editorial text-lg font-bold text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                ಉಪ ಶೀರ್ಷಿಕೆ (Subtitle)
              </label>
              <textarea
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                maxLength={400}
                rows={2}
                placeholder="ಸುದ್ದಿಯ ಪ್ರಮುಖ ಸಾರಾಂಶದ ಒಂದು ಸಾಲು..."
                className="w-full px-3.5 py-2 border border-rule bg-paper text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-ink">
                  ಸುದ್ದಿಯ ಸಂಪೂರ್ಣ ವಿವರ (Rich Text) *
                </label>
                <span className="text-[11px] text-muted tabular-nums">
                  ಅಂದಾಜು ಓದುವ ಸಮಯ: {readingTime} ನಿಮಿಷ
                </span>
              </div>

              {/* Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 p-1.5 border border-rule border-b-0 bg-cream">
                <button
                  type="button"
                  onClick={() => insertFormat('\n## ', '\n')}
                  title="ಉಪ ಶೀರ್ಷಿಕೆ H2"
                  className="p-2 text-ink hover:bg-paper border border-transparent hover:border-rule cursor-pointer"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('\n### ', '\n')}
                  title="ಉಪ ಶೀರ್ಷಿಕೆ H3"
                  className="p-2 text-ink hover:bg-paper border border-transparent hover:border-rule cursor-pointer"
                >
                  <Heading3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('**', '**')}
                  title="ದಪ್ಪ ಅಕ್ಷರ (Bold)"
                  className="p-2 text-ink hover:bg-paper border border-transparent hover:border-rule cursor-pointer"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('\n> ', '\n')}
                  title="ಉಲ್ಲೇಖ (Quote)"
                  className="p-2 text-ink hover:bg-paper border border-transparent hover:border-rule cursor-pointer"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormat('\n- ', '')}
                  title="ಪಟ್ಟಿ (Bullet list)"
                  className="p-2 text-ink hover:bg-paper border border-transparent hover:border-rule cursor-pointer"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={16}
                placeholder="ಕನ್ನಡದಲ್ಲಿ ಸಂಪೂರ್ಣ ವರದಿಯನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ... (## ಉಪಶೀರ್ಷಿಕೆ, > ಉಲ್ಲೇಖ, - ಪಟ್ಟಿ, **ದಪ್ಪ ಅಕ್ಷರ** ಬಳಸಬಹುದು)"
                className="w-full px-4 py-3 border border-rule bg-paper text-[15px] leading-[1.85] text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                ಸಂಕ್ಷಿಪ್ತ ಸಾರಾಂಶ (Excerpt)
              </label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                maxLength={500}
                rows={2}
                placeholder="ಮುಖಪುಟ ಕಾರ್ಡ್‌ನಲ್ಲಿ ತೋರಿಸುವ ಸಂಕ್ಷಿಪ್ತ ಸಾರಾಂಶ..."
                className="w-full px-3.5 py-2 border border-rule bg-paper text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            {/* SEO Panel */}
            <div className="border border-rule bg-cream p-5 space-y-4">
              <h3 className="font-editorial text-base font-bold text-ink">SEO ಸೆಟ್ಟಿಂಗ್ಸ್</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-soft mb-1">
                    URL Slug (ಇಂಗ್ಲಿಷ್ ಚಿಕ್ಕ ಅಕ್ಷರಗಳು)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="karnataka-new-project-2027"
                    className="w-full px-3 py-2 border border-rule bg-paper text-xs font-mono text-ink"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink-soft mb-1">
                    SEO ಶೀರ್ಷಿಕೆ
                  </label>
                  <input
                    type="text"
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    maxLength={160}
                    placeholder="ಗೂಗಲ್ ಹುಡುಕಾಟಕ್ಕೆ ಶೀರ್ಷಿಕೆ"
                    className="w-full px-3 py-2 border border-rule bg-paper text-xs text-ink"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-soft mb-1">
                  SEO ವಿವರಣೆ (Meta Description)
                </label>
                <textarea
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  maxLength={320}
                  rows={2}
                  placeholder="120-160 ಅಕ್ಷರಗಳ ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆ..."
                  className="w-full px-3 py-2 border border-rule bg-paper text-xs text-ink"
                />
              </div>
            </div>
          </div>

          {/* Right Metadata Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            <div className="border border-rule bg-paper p-5 space-y-4">
              <h3 className="font-editorial text-base font-bold text-ink border-b border-rule pb-2">
                ಪ್ರಕಟಣೆ ವಿವರಗಳು
              </h3>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ವಿಭಾಗ *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ArticleCategorySlug)}
                  className="w-full px-3 py-2 border border-rule bg-paper text-sm text-ink"
                >
                  {ARTICLE_CATEGORIES.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.nameKn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">ಲೇಖಕರ ಹೆಸರು</label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  maxLength={100}
                  className="w-full px-3 py-2 border border-rule bg-paper text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  ಟ್ಯಾಗ್‌ಗಳು (ಕಾಮಾ ಬೇರ್ಪಡಿಸಿ, ಗರಿಷ್ಠ 10)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="ಕರ್ನಾಟಕ, ಅಭಿವೃದ್ಧಿ, ನೀತಿ"
                  className="w-full px-3 py-2 border border-rule bg-paper text-sm text-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  ನಿಗದಿತ ಪ್ರಕಟಣಾ ಸಮಯ (Schedule)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full px-3 py-2 border border-rule bg-paper text-xs text-ink"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-rule">
                <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={leadStory}
                    onChange={(e) => setLeadStory(e.target.checked)}
                    className="accent-press"
                  />
                  <span>ಮುಖ್ಯ ಪ್ರಮುಖ ಸುದ್ದಿ (Lead Story)</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-press"
                  />
                  <span>ವಿಶೇಷ / ಟ್ರೆಂಡಿಂಗ್ ಸುದ್ದಿ (Featured)</span>
                </label>
              </div>
            </div>

            {/* Featured Image Box */}
            <div className="border border-rule bg-paper p-5 space-y-3">
              <h3 className="font-editorial text-base font-bold text-ink border-b border-rule pb-2">
                ಪ್ರಮುಖ ಚಿತ್ರ (Featured Image)
              </h3>

              <ArticleMedia
                src={imageUrl}
                alt={imageAlt || title || 'ಪೂರ್ವವೀಕ್ಷಣೆ'}
                category={category}
                title={title || 'ಚಿತ್ರ ಆಯ್ಕೆ'}
                aspectClass="aspect-[16/9]"
              />

              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 px-3 py-2 border border-ink bg-ink text-paper text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'ಅಪ್‌ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿ'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMediaPicker((v) => !v)}
                  className="px-3 py-2 border border-rule text-xs font-semibold text-ink hover:border-ink inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  ಸಂಗ್ರಹ
                </button>
              </div>

              {showMediaPicker && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-rule max-h-48 overflow-y-auto">
                  {mediaLibrary.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setImageUrl(m.url);
                        if (!imageAlt) setImageAlt(m.altText);
                        if (!imageCaption) setImageCaption(m.caption);
                        if (!imageCredit) setImageCredit(m.credit);
                        setShowMediaPicker(false);
                      }}
                      className="border border-rule hover:border-press overflow-hidden cursor-pointer"
                    >
                      <img
                        src={m.url}
                        alt={m.altText}
                        referrerPolicy="no-referrer"
                        className="w-full h-14 object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">ಚಿತ್ರದ URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... ಅಥವಾ /src/assets/..."
                  className="w-full px-2.5 py-1.5 border border-rule bg-paper text-xs font-mono text-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  Alt Text (SEO)
                </label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  maxLength={220}
                  className="w-full px-2.5 py-1.5 border border-rule bg-paper text-xs text-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  ಚಿತ್ರ ಶೀರ್ಷಿಕೆ (Caption)
                </label>
                <input
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  maxLength={300}
                  className="w-full px-2.5 py-1.5 border border-rule bg-paper text-xs text-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  ಚಿತ್ರ ಕೃಪೆ (Credit)
                </label>
                <input
                  type="text"
                  value={imageCredit}
                  onChange={(e) => setImageCredit(e.target.value)}
                  maxLength={150}
                  className="w-full px-2.5 py-1.5 border border-rule bg-paper text-xs text-ink"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

async function compressImageToDataUrl(
  file: File,
  maxWidth: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('ಚಿತ್ರವನ್ನು ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('ಫೈಲ್ ಓದಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'));
    reader.readAsDataURL(file);
  });
}
