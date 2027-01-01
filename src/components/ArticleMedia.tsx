import { useState } from 'react';
import { Newspaper } from 'lucide-react';
import { type ArticleCategorySlug, CATEGORY_LABEL_MAP } from '../lib/types';

interface ArticleMediaProps {
  src?: string;
  alt: string;
  category: ArticleCategorySlug;
  title?: string;
  aspectClass?: string;
  className?: string;
  priority?: boolean;
}

const PLATE_TONES: Record<ArticleCategorySlug, { bg: string; ink: string; accent: string }> = {
  karnataka: { bg: 'from-[#F4EFE6] to-[#E6DDD0]', ink: 'text-[#292524]', accent: 'text-[#991B1B]' },
  politics: { bg: 'from-[#F3EAE8] to-[#E4D5D1]', ink: 'text-[#2B1F1E]', accent: 'text-[#991B1B]' },
  cinema: { bg: 'from-[#EFECE6] to-[#DFD7CA]', ink: 'text-[#1C1917]', accent: 'text-[#78350F]' },
  sports: { bg: 'from-[#EAEFEA] to-[#D6E1D5]', ink: 'text-[#1E2B1E]', accent: 'text-[#166534]' },
  technology: { bg: 'from-[#ECEFF2] to-[#D9DFE6]', ink: 'text-[#1E293B]', accent: 'text-[#1E3A8A]' },
  agriculture: { bg: 'from-[#EDF2EA] to-[#DAE5D4]', ink: 'text-[#1C2A19]', accent: 'text-[#15803D]' },
  education: { bg: 'from-[#F2EFE8] to-[#E4DDD0]', ink: 'text-[#292524]', accent: 'text-[#92400E]' },
  employment: { bg: 'from-[#EEF0F3] to-[#DCE1E8]', ink: 'text-[#1E293B]', accent: 'text-[#334155]' },
  business: { bg: 'from-[#F4F1EB] to-[#E5DFD3]', ink: 'text-[#1C1917]', accent: 'text-[#7C2D12]' },
  health: { bg: 'from-[#EDF3F1] to-[#D7E4DF]', ink: 'text-[#1B2B26]', accent: 'text-[#0F766E]' },
};

export function ArticleMedia({
  src,
  alt,
  category,
  title,
  aspectClass = 'aspect-[4/3]',
  className = '',
  priority = false,
}: ArticleMediaProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const tone = PLATE_TONES[category] || PLATE_TONES.karnataka;

  if (!showImage) {
    return (
      <div
        className={`relative w-full overflow-hidden bg-gradient-to-br ${tone.bg} border border-rule flex flex-col justify-between p-5 ${aspectClass} ${className}`}
        role="img"
        aria-label={alt || title || CATEGORY_LABEL_MAP[category]}
      >
        <div className="flex items-center justify-between">
          <span className={`text-xs font-semibold ${tone.accent}`}>
            {CATEGORY_LABEL_MAP[category]}
          </span>
          <Newspaper className="w-4 h-4 text-muted/60" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <div className="h-px w-10 bg-rule-strong" aria-hidden="true" />
          <p className={`font-editorial font-bold text-base sm:text-lg leading-snug line-clamp-3 ${tone.ink}`}>
            {title || alt}
          </p>
          <p className="text-[11px] font-mono text-muted tracking-wider">ವಿಚಾರ360 ಸಂಪಾದಕೀಯ</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full overflow-hidden bg-cream-deep ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
    </div>
  );
}
