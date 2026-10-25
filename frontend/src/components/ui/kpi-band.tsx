import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ghs } from '@/lib/format';
import { Skeleton } from './skeleton';

export interface Kpi {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Drill-through to the list behind the number. */
  href?: string;
  icon?: LucideIcon;
  tone?: 'blue' | 'lavender' | 'mint' | 'cream' | 'profit' | 'margin';
}

export function KpiBand({ items, loading, appearance }: { items: Kpi[]; loading?: boolean; appearance?: 'dashboard' }) {
  return (
    <section aria-label="Key figures" aria-busy={loading || undefined} className={cn('metric-grid', appearance === 'dashboard' && 'metric-grid--dashboard')}>
      {items.map((k) => {
        const Icon = k.icon;
        const body = (
          <>
            {Icon && <span className="metric-icon"><Icon className="size-6" strokeWidth={1.9} aria-hidden /></span>}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <span className="text-sm font-medium text-ink">{k.label}</span>
              {loading ? <Skeleton className="my-1 h-9 w-28 max-w-full" /> : <span className="metric-value">{k.value}</span>}
              {k.hint && <span className="text-[13px] leading-relaxed text-ink-3">{k.hint}</span>}
            </div>
          </>
        );
        return k.href && !loading ? (
          <Link key={k.label} href={k.href} className="metric-card" data-tone={k.tone}>
            {body}
          </Link>
        ) : (
          <div key={k.label} className="metric-card" data-tone={k.tone}>
            {body}
          </div>
        );
      })}
    </section>
  );
}

/** "GHS 1,234.56" with a quieter currency label. */
export function MoneyFigure({ value, tone }: { value: string; tone?: 'pos' | 'neg' }) {
  return (
    <span className="money-figure">
      <small className="money-currency">GHS</small>
      <span className={cn(tone === 'pos' && 'text-mint', tone === 'neg' && 'text-rose')}>{ghs(value, { symbol: false })}</span>
    </span>
  );
}
