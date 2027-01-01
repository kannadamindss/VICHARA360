interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandMark({ compact = false, inverted = false }: BrandMarkProps) {
  const primaryText = inverted ? 'text-paper' : 'text-ink';
  const secondaryText = inverted ? 'text-paper/70' : 'text-muted';
  const emblemBg = inverted ? '#FAF7F2' : '#141413';
  const emblemStroke = inverted ? '#DC2626' : '#991B1B';
  const vFill = inverted ? '#141413' : '#FAF7F2';

  return (
    <span className="inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0">
      <svg
        width={compact ? 32 : 42}
        height={compact ? 32 : 42}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="8" fill={emblemBg} />
        <rect x="4" y="4" width="56" height="56" rx="5" stroke={emblemStroke} strokeWidth="2.5" />
        <circle cx="32" cy="32" r="19" stroke={vFill} strokeWidth="1.5" strokeDasharray="4 3" opacity="0.28" />
        <path d="M18 19L30 46H34L46 19H39.8L32 37.5L24.2 19H18Z" fill={vFill} />
        <circle cx="48" cy="16" r="4.5" fill="#DC2626" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-editorial font-extrabold tracking-tight ${primaryText} ${
            compact ? 'text-xl' : 'text-2xl sm:text-3xl'
          }`}
        >
          ವಿಚಾರ<span className="text-press">360</span>
        </span>
        {!compact && (
          <span className={`text-[10px] font-mono tracking-[0.22em] mt-1 ${secondaryText}`}>
            VICHARA360
          </span>
        )}
      </span>
    </span>
  );
}
