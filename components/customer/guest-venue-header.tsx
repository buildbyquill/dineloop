import { UtensilsCrossed } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Venue-first identity strip for guest pages. The restaurant's own mark and
 * name lead; DineLoop only appears in the small powered-by footer.
 */
export function GuestVenueHeader({
  name,
  logoUrl,
  caption,
  className,
}: {
  name: string;
  logoUrl: string;
  caption?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-card text-forestText">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={`${name} logo`} className="h-full w-full object-contain p-1.5" />
        ) : (
          <UtensilsCrossed size={18} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate font-serif text-base font-semibold leading-tight text-ink">{name}</p>
        {caption && <p className="mt-0.5 truncate text-xs text-muted">{caption}</p>}
      </div>
    </div>
  );
}
