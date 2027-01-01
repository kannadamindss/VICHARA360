import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Copy,
  Check,
  Printer,
  Share2,
  Volume2,
  Pause,
  Square,
  Play,
  Eye,
} from 'lucide-react';
import {
  CATEGORY_LABEL_MAP,
  formatKannadaDateTime,
  type Advertisement,
  type Article,
  type SiteSettings,
} from '../lib/types';
import { ArticleMedia } from './ArticleMedia';
import { AdSlot } from './AdSlot';

interface ArticleViewProps {
  article: Article;
  allArticles: Article[];
  ads: Advertisement[];
  settings: SiteSettings;
  onBack: () => void;
  onSelectArticle: (article: Article) => void;
  onSelectCategory: (category: Article['category']) => void;
}

const SPEED_OPTIONS = [0.8, 1, 1.25, 1.5];

export function ArticleView({
  article,
  allArticles,
  ads,
  settings,
  onBack,
  onSelectArticle,
  onSelectCategory,
}: ArticleViewProps) {
  const [readProgress, setReadProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  // Audio Text-to-Speech state
  const [ttsSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [ttsState, setTtsState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [speechRate, setSpeechRate] = useState(1);
  const [kannadaVoiceAvailable, setKannadaVoiceAvailable] = useState<boolean | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Reading progress bar tracking
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [article.id]);

  // Stop speech when leaving or switching article
  useEffect(() => {
    if (!ttsSupported) return;
    const detectVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        const hasKn = voices.some((v) => v.lang.toLowerCase().startsWith('kn'));
        setKannadaVoiceAvailable(hasKn);
      }
    };
    detectVoices();
    window.speechSynthesis.addEventListener('voiceschanged', detectVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', detectVoices);
      window.speechSynthesis.cancel();
      setTtsState('idle');
    };
  }, [article.id, ttsSupported]);

  const plainTextForAudio = useMemo(() => {
    const stripped = article.content
      .replace(/^#{1,3}\s+/gm, '')
      .replace(/^>\s+/gm, '')
      .replace(/^-\s+/gm, '')
      .replace(/\*\*/g, '');
    return `${article.title}. ${article.subtitle}. ${stripped}`;
  }, [article.title, article.subtitle, article.content]);

  const startOrResumeSpeech = () => {
    if (!ttsSupported) return;
    const synth = window.speechSynthesis;
    if (ttsState === 'paused') {
      synth.resume();
      setTtsState('playing');
      return;
    }
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(plainTextForAudio);
    const voices = synth.getVoices();
    const knVoice = voices.find((v) => v.lang.toLowerCase().startsWith('kn'));
    if (knVoice) {
      utterance.voice = knVoice;
      utterance.lang = knVoice.lang;
    } else {
      utterance.lang = 'kn-IN';
    }
    utterance.rate = speechRate;
    utterance.onend = () => setTtsState('idle');
    utterance.onerror = () => setTtsState('idle');
    utteranceRef.current = utterance;
    synth.speak(utterance);
    setTtsState('playing');
  };

  const pauseSpeech = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.pause();
    setTtsState('paused');
  };

  const stopSpeech = () => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    setTtsState('idle');
  };

  const handleSpeedChange = (newRate: number) => {
    setSpeechRate(newRate);
    if (ttsState === 'playing' && ttsSupported) {
      window.speechSynthesis.cancel();
      setTtsState('idle');
    }
  };

  const shareUrl = `${window.location.origin}/?article=${encodeURIComponent(article.slug)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const relatedArticles = useMemo(() => {
    const sameCat = allArticles.filter(
      (a) => a.id !== article.id && a.category === article.category
    );
    if (sameCat.length >= 3) return sameCat.slice(0, 3);
    const others = allArticles.filter(
      (a) => a.id !== article.id && a.category !== article.category
    );
    return [...sameCat, ...others].slice(0, 3);
  }, [allArticles, article.id, article.category]);

  const blocks = useMemo(() => parseEditorialContent(article.content), [article.content]);
  const midPoint = Math.max(1, Math.floor(blocks.length / 2));

  return (
    <article className="w-full relative">
      {/* Sticky Reading Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 h-[3px] z-50 bg-transparent pointer-events-none no-print"
        aria-hidden="true"
      >
        <div
          className="h-full bg-press transition-[width] duration-100 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {/* Back navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 no-print">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-press transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ಹಿಂತಿರುಗಿ</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory(article.category)}
            className="text-xs font-semibold text-press hover:underline cursor-pointer"
          >
            {CATEGORY_LABEL_MAP[article.category]} ವಿಭಾಗದ ಎಲ್ಲಾ ಸುದ್ದಿಗಳು
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Main Reading Canvas */}
          <div className="lg:col-span-8">
            <header className="space-y-4 pb-6 border-b border-rule">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <button
                  type="button"
                  onClick={() => onSelectCategory(article.category)}
                  className="font-semibold text-press hover:underline cursor-pointer"
                >
                  {CATEGORY_LABEL_MAP[article.category]}
                </button>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {article.readingTime} ನಿಮಿಷ ಓದು
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  {(article.views || 0).toLocaleString('en-IN')} ಓದುಗರು
                </span>
              </div>

              <h1 className="font-editorial text-3xl sm:text-4xl font-extrabold text-ink leading-[1.3]">
                {article.title}
              </h1>

              {article.subtitle && (
                <p className="text-lg text-ink-soft leading-relaxed font-normal">
                  {article.subtitle}
                </p>
              )}

              {/* Author Byline + Dates */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-ink">{article.authorName}</p>
                  <p>
                    ಪ್ರಕಟಣೆ: {formatKannadaDateTime(article.publishedAt)}
                    {article.updatedAtDisplay ? ` · ನವೀಕರಣ: ${article.updatedAtDisplay}` : ''}
                  </p>
                </div>

                {/* Social Sharing & Print Controls */}
                <div className="flex flex-wrap items-center gap-2 no-print">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${article.title} - ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-rule text-xs font-medium text-ink hover:border-ink transition-colors inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-rule text-xs font-medium text-ink hover:border-ink transition-colors"
                  >
                    X
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-3 py-1.5 border border-rule text-xs font-medium text-ink hover:border-ink transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-700" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'ಕಾಪಿ ಆಗಿದೆ' : 'ಲಿಂಕ್ ಕಾಪಿ'}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 border border-rule text-xs font-medium text-ink hover:border-ink transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    ಮುದ್ರಿಸಿ
                  </button>
                </div>
              </div>
            </header>

            {/* Audio Text-to-Speech Toolbar */}
            <div className="my-6 border border-rule bg-cream px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 no-print">
              <div className="flex items-center gap-3 min-w-0">
                <Volume2 className="w-4 h-4 text-press shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">ಸುದ್ದಿ ಆಲಿಸಿ (Audio Reader)</p>
                  <p className="text-[11px] text-muted">
                    {!ttsSupported
                      ? 'ಈ ಬ್ರೌಸರ್ ಧ್ವನಿ ಓದುವ ಸೌಲಭ್ಯವನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.'
                      : kannadaVoiceAvailable === false
                      ? 'ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ — ಲಭ್ಯವಿರುವ ಬ್ರೌಸರ್ ಧ್ವನಿಯನ್ನು ಬಳಸಲಾಗುತ್ತಿದೆ.'
                      : 'ಕನ್ನಡ ಧ್ವನಿ ಪಠಣ · ಓದುವ ವೇಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ'}
                  </p>
                </div>
              </div>

              {ttsSupported && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {ttsState === 'playing' ? (
                    <button
                      type="button"
                      onClick={pauseSpeech}
                      className="px-3.5 py-2 bg-ink text-paper text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      ವಿರಾಮ
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startOrResumeSpeech}
                      className="px-3.5 py-2 bg-press text-paper text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-press-dark cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {ttsState === 'paused' ? 'ಮುಂದುವರಿಸಿ' : 'ಆಲಿಸಿ'}
                    </button>
                  )}

                  {ttsState !== 'idle' && (
                    <button
                      type="button"
                      onClick={stopSpeech}
                      aria-label="ನಿಲ್ಲಿಸಿ"
                      className="p-2 border border-rule bg-paper text-ink hover:border-ink cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="flex items-center border border-rule bg-paper">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleSpeedChange(rate)}
                        className={`px-2 py-1.5 text-[11px] font-mono cursor-pointer transition-colors ${
                          speechRate === rate
                            ? 'bg-ink text-paper'
                            : 'text-ink-soft hover:bg-cream'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Featured Image with Caption & Credit */}
            <figure className="mb-8">
              <ArticleMedia
                src={article.imageUrl}
                alt={article.imageAlt || article.title}
                category={article.category}
                title={article.title}
                aspectClass="aspect-[16/9]"
                priority
              />
              {(article.imageCaption || article.imageCredit) && (
                <figcaption className="mt-2.5 text-xs text-muted flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-rule">
                  <span>{article.imageCaption}</span>
                  {article.imageCredit && (
                    <span className="font-medium text-ink-soft">ಚಿತ್ರ: {article.imageCredit}</span>
                  )}
                </figcaption>
              )}
            </figure>

            {/* Rich Article Content (Safely parsed into React nodes — zero raw HTML injection) */}
            <div className="max-w-[70ch] space-y-6 text-[17px] leading-[1.85] text-ink">
              {blocks.map((block, idx) => (
                <div key={idx} className="space-y-6">
                  {renderContentBlock(block)}
                  {idx === midPoint && (
                    <div className="py-2">
                      <AdSlot
                        placement="article_inline"
                        ads={ads}
                        publisherId={settings.adsensePublisherId}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Article Tags */}
            {article.tags.length > 0 && (
              <div className="mt-10 pt-6 border-t border-rule flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="font-semibold text-ink">ವಿಷಯಗಳು:</span>
                {article.tags.map((tag, i) => (
                  <span key={`${tag}-${i}`} className="inline-flex items-center gap-2">
                    <span>#{tag}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <section className="mt-12 pt-8 border-t-2 border-ink no-print">
                <h2 className="font-editorial text-2xl font-bold text-ink mb-6">
                  ಸಂಬಂಧಿತ ಸುದ್ದಿಗಳು
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {relatedArticles.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectArticle(rel)}
                      className="text-left group cursor-pointer space-y-2.5"
                    >
                      <ArticleMedia
                        src={rel.imageUrl}
                        alt={rel.imageAlt || rel.title}
                        category={rel.category}
                        title={rel.title}
                        aspectClass="aspect-[4/3]"
                      />
                      <p className="text-[11px] font-semibold text-press">
                        {CATEGORY_LABEL_MAP[rel.category]}
                      </p>
                      <h3 className="font-editorial text-[15px] font-bold text-ink leading-snug group-hover:text-press transition-colors line-clamp-3">
                        {rel.title}
                      </h3>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-8 no-print">
            <AdSlot placement="sidebar" ads={ads} publisherId={settings.adsensePublisherId} />

            <div className="border-t-2 border-ink pt-4">
              <h2 className="font-editorial text-xl font-bold text-ink mb-4">ಇತ್ತೀಚಿನ ಮುಖ್ಯಾಂಶಗಳು</h2>
              <ul className="divide-y divide-rule">
                {allArticles
                  .filter((a) => a.id !== article.id)
                  .slice(0, 5)
                  .map((item) => (
                    <li key={item.id} className="py-3.5 first:pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectArticle(item)}
                        className="text-left group cursor-pointer space-y-1"
                      >
                        <p className="text-[11px] font-semibold text-press">
                          {CATEGORY_LABEL_MAP[item.category]}
                        </p>
                        <h3 className="font-editorial text-[15px] font-bold text-ink leading-snug group-hover:text-press transition-colors">
                          {item.title}
                        </h3>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}

type ContentBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'p'; text: string };

function parseEditorialContent(raw: string): ContentBlock[] {
  const lines = raw.split(/\r?\n/);
  const blocks: ContentBlock[] = [];
  let listBuffer: string[] = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'list', items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      blocks.push({ type: 'h2', text: line.slice(3).trim() });
    } else if (line.startsWith('### ')) {
      flushList();
      blocks.push({ type: 'h3', text: line.slice(4).trim() });
    } else if (line.startsWith('> ')) {
      flushList();
      blocks.push({ type: 'quote', text: line.slice(2).trim() });
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      listBuffer.push(line.slice(2).trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: line });
    }
  }
  flushList();
  return blocks;
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderContentBlock(block: ContentBlock) {
  switch (block.type) {
    case 'h2':
      return (
        <h2 className="font-editorial text-2xl font-bold text-ink pt-3 leading-snug">
          {block.text}
        </h2>
      );
    case 'h3':
      return (
        <h3 className="font-editorial text-xl font-bold text-ink pt-2 leading-snug">
          {block.text}
        </h3>
      );
    case 'quote':
      return (
        <blockquote className="py-5 px-6 border-t border-b border-rule-strong bg-cream font-editorial text-xl text-ink leading-relaxed">
          {block.text}
        </blockquote>
      );
    case 'list':
      return (
        <ul className="list-disc pl-6 space-y-2 text-ink-soft">
          {block.items.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
    case 'p':
      return <p className="text-ink-soft">{renderInlineBold(block.text)}</p>;
  }
}
