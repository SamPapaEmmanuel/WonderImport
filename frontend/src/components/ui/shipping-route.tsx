import Link from 'next/link';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';
import { count } from '@/lib/format';
import { STATUS_META } from '@/lib/status';
import type { ShipmentStatus } from '@/lib/types';

export interface RouteStation {
  status: ShipmentStatus;
  count: number;
  detail?: string;
  href?: string;
  flag?: { label: string; href?: string };
  selected?: boolean;
}

/**
 * The six shipment stages drawn as stations on a line: the dashboard's signature element.
 * Each station shows its goods count and links to the filtered goods list.
 */
export function ShippingRoute({ stations, footnote }: { stations: RouteStation[]; footnote?: string }) {
  const total = stations.reduce((n, s) => n + s.count, 0);
  return (
    <div className="px-4 pt-3 pb-5 sm:px-6 sm:pt-4">
      <ol aria-label="Shipment stages" className="route-stations">
        {stations.map((s, i) => {
          const color = STATUS_META[s.status].color;
          const inner = (
            <>
              <span aria-hidden className="route-dot" />
              <span className="route-label text-[13px] font-medium text-ink-2">{STATUS_META[s.status].label}</span>
              <span className={cn('route-count text-[26px] leading-tight font-semibold', s.count === 0 && 'text-ink-2')}>{count(s.count)}</span>
              {s.detail && <span className="route-detail text-[13px] text-ink-3">{s.detail}</span>}
            </>
          );
          return (
            <li key={s.status} className="route-station" style={{ '--stage-color': color } as CSSProperties}>
              {i < stations.length - 1 && <span aria-hidden className="route-connector" />}
              {s.href ? (
                <Link href={s.href} className="route-stop" aria-current={s.selected ? 'step' : undefined} aria-label={`${STATUS_META[s.status].label}: ${count(s.count)} ${s.count === 1 ? 'good' : 'goods'}${s.detail ? `, ${s.detail} landed cost` : ''}`}>
                  {inner}
                </Link>
              ) : (
                <div className="route-stop">{inner}</div>
              )}
              {s.flag &&
                (s.flag.href ? (
                  <Link href={s.flag.href} className="relative mt-1 inline-flex min-h-11 items-center rounded-control bg-amber-bg px-2.5 text-xs font-medium text-amber hover:underline">
                    {s.flag.label}
                  </Link>
                ) : (
                  <span className="relative mt-1 inline-block rounded-control bg-amber-bg px-2.5 py-1 text-xs font-medium text-amber">{s.flag.label}</span>
                ))}
            </li>
          );
        })}
      </ol>
      {total > 0 && (
        <>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full" role="img" aria-label={`Share of goods by stage: ${stations.map((s) => `${STATUS_META[s.status].label} ${((s.count / total) * 100).toFixed(1)}%`).join(', ')}`}>
            {stations.map((s) => (s.count ? <span key={s.status} style={{ flex: s.count, background: STATUS_META[s.status].color }} /> : null))}
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-ink-3">
            <span>Share of goods by stage</span>
            {footnote && <span>{footnote}</span>}
          </div>
        </>
      )}
      {total === 0 && <p className="mt-3 rounded-control bg-mist px-3 py-3 text-[13px] text-ink-2">No goods in this view yet. Stage shares will appear as goods are recorded.</p>}
    </div>
  );
}
