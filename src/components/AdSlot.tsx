import { ExternalLink } from 'lucide-react';
import { type AdPlacement, type Advertisement, isValidSafeHref } from '../lib/types';

interface AdSlotProps {
  placement: AdPlacement;
  ads: Advertisement[];
  publisherId?: string;
  compact?: boolean;
}

export function AdSlot({ placement, ads, publisherId, compact = false }: AdSlotProps) {
  const ad = ads.find((item) => item.placement === placement && item.active);
  if (!ad) return null;

  const isHorizontal = placement === 'header' || placement === 'homepage_banner' || placement === 'footer' || placement === 'mobile_banner';
  const hasLink = isValidSafeHref(ad.targetUrl);

  const inner = (
    <div
      className={`ad-slot border border-rule bg-cream/80 transition-colors ${
        hasLink ? 'hover:border-rule-strong' : ''
      } ${compact ? 'px-4 py-3' : isHorizontal ? 'px-5 py-4' : 'p-5'}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2 text-[11px] text-muted">
        <span>ಜಾಹೀರಾತು · {ad.advertiser}</span>
        {ad.adCodeType === 'adsense_ready' && (
          <span className="font-mono text-[10px] text-muted/80">
            {publisherId ? `AdSense · ${publisherId}` : 'AdSense Ready'}
          </span>
        )}
      </div>

      <div
        className={`flex gap-4 ${
          isHorizontal ? 'flex-col sm:flex-row sm:items-center sm:justify-between' : 'flex-col'
        }`}
      >
        <div className="min-w-0">
          <h4 className="font-editorial font-bold text-ink text-base leading-snug">
            {ad.headline || ad.title}
          </h4>
          {ad.description && (
            <p className="text-sm text-ink-soft mt-1 leading-relaxed line-clamp-2">
              {ad.description}
            </p>
          )}
        </div>

        {ad.imageUrl && isValidSafeHref(ad.imageUrl) && (
          <img
            src={ad.imageUrl}
            alt={ad.headline || ad.title}
            referrerPolicy="no-referrer"
            className={`object-cover shrink-0 ${
              isHorizontal ? 'w-full sm:w-36 h-20' : 'w-full h-36'
            }`}
          />
        )}

        {hasLink && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-press whitespace-nowrap shrink-0">
            ಹೆಚ್ಚಿನ ಮಾಹಿತಿ
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );

  if (hasLink) {
    return (
      <a
        href={ad.targetUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="block"
      >
        {inner}
      </a>
    );
  }

  return inner;
}
