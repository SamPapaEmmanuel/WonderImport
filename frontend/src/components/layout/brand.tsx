import { cn } from '@/lib/cn';

/**
 * Transparent artwork shared by the app shell and sign-in screens.
 * Keep the surrounding surface visible through the logo's open spaces.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-11 flex-none place-items-center overflow-hidden',
        className,
      )}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/wonderimport-logo-transparent.png" alt="" width={44} height={44} className="size-full scale-[1.15] object-contain" />
    </span>
  );
}
