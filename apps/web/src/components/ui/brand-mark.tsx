import Image from 'next/image';

interface BrandMarkProps {
  readonly brandName?: string;
  readonly subtitle?: string;
  readonly monogram?: string;
  readonly compact?: boolean;
}

export function BrandMark({
  brandName = 'Qrew',
  subtitle,
  monogram,
  compact = false,
}: BrandMarkProps) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      {monogram ? (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-default)] text-[15px] font-bold tracking-tight text-[var(--text-on-accent)] shadow-xs">
          {monogram}
        </div>
      ) : (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden">
          <Image
            src="/logo.png"
            alt={`${brandName} Logo`}
            width={32}
            height={32}
            unoptimized
            className="h-8 w-8 object-contain"
          />
        </div>
      )}

      {!compact ? (
        <div className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[16px] font-bold tracking-[-0.4px] text-[var(--text-primary)]">
            {brandName}
          </span>
          {subtitle ? (
            <span className="truncate text-[10px] font-semibold tracking-[0.6px] text-[var(--text-link)] uppercase">
              {subtitle}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
