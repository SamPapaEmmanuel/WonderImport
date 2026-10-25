'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Banknote, Package, Percent, Plus, Tag, TrendingUp, Truck } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button, buttonClass } from '@/components/ui/button';
import { KpiBand, MoneyFigure, type Kpi } from '@/components/ui/kpi-band';
import { Notice } from '@/components/ui/notice';
import { Panel, PanelHeader } from '@/components/ui/panel';
import { ShippingRoute } from '@/components/ui/shipping-route';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { count, date, ghs, ghsWhole, percent } from '@/lib/format';
import { can } from '@/lib/roles';
import { STATUS_META } from '@/lib/status';
import type { DashboardSummary, PeriodKey } from '@/lib/types';
import { useRequest } from '@/lib/use-request';
import { CompactGoodsTable } from '@/features/goods/compact-goods-table';
import { useSessionStore } from '@/stores/session-store';
import { getDashboardSummary } from './api';
import { LeadingClientsPanel } from './leading-clients-panel';
import { goodsHref } from './links';

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: '30d', label: '30 days' },
  { key: '90d', label: '90 days' },
  { key: 'ytd', label: 'This year' },
  { key: 'all', label: 'All time' },
];

const METRIC_STYLES: Pick<Kpi, 'icon' | 'tone'>[] = [
  { icon: Package, tone: 'blue' },
  { icon: Truck, tone: 'lavender' },
  { icon: Banknote, tone: 'mint' },
  { icon: Tag, tone: 'cream' },
  { icon: TrendingUp, tone: 'profit' },
  { icon: Percent, tone: 'margin' },
];

function describePeriod(p: DashboardSummary['period']) {
  if (!p.from && !p.to) return 'All goods recorded, by order date';
  return `Goods ordered between ${date(p.from)} and ${date(p.to)}`;
}

function DashboardSkeleton() {
  return (
    <>
      <KpiBand appearance="dashboard" loading items={['Goods recorded', 'In transit', 'Landed cost', 'Projected revenue', 'Projected profit', 'Average margin'].map((label, i) => ({ label, value: null, ...METRIC_STYLES[i] }))} />
      <Skeleton className="h-[470px] w-full rounded-panel sm:h-[230px]" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Skeleton className="h-[380px] rounded-panel" />
        <Skeleton className="h-[380px] rounded-panel" />
      </div>
    </>
  );
}

export function DashboardScreen() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const editable = can.editGoods(useSessionStore((s) => s.me?.role));
  const raw = sp.get('period');
  const period: PeriodKey = PERIODS.some((p) => p.key === raw) ? (raw as PeriodKey) : 'all';
  const { data: s, error, reload } = useRequest(() => getDashboardSummary(period), [period], { keepPrevious: false });

  const setPeriod = (key: PeriodKey) => {
    const query = new URLSearchParams(sp.toString());
    if (key === 'all') query.delete('period');
    else query.set('period', key);
    router.replace(query.size ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const header = (
    <PageHeader
      title="Dashboard"
      description={s?.period.key === period ? describePeriod(s.period) : 'All goods recorded, by order date'}
      actions={
        <>
          <div role="group" aria-label="Period" className="inline-flex max-w-full rounded-full border border-line bg-surface p-[3px] shadow-[var(--panel-shadow)]">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                type="button"
                aria-pressed={period === p.key}
                onClick={() => setPeriod(p.key)}
                className={cn('min-h-11 rounded-full px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 sm:px-4', period === p.key ? 'bg-glacier text-fjord-strong' : 'text-ink-2 hover:bg-mist hover:text-ink')}
              >
                {p.label}
              </button>
            ))}
          </div>
          {editable && (
            <Link href="/goods?new=1" className={buttonClass('primary', 'md', 'gap-2 rounded-full px-5')}>
              <Plus className="size-4" aria-hidden /> Add good
            </Link>
          )}
        </>
      }
    />
  );

  if (error)
    return (
      <>
        {header}
        <Panel>
          <ErrorState error={error} onRetry={reload} />
        </Panel>
      </>
    );

  if (!s || s.period.key !== period) {
    return (
      <>
        {header}
        <DashboardSkeleton />
      </>
    );
  }

  const t = s.totals;

  const delivered = s.pipeline.find((p) => p.status === 'DELIVERED');

  return (
    <>
      {header}

      <KpiBand
        appearance="dashboard"
        items={[
          { label: 'Goods recorded', value: count(t.goods), hint: `${count(t.units)} units`, href: goodsHref(s.period) },
          { label: 'In transit', value: count(t.inTransit.goods), hint: `${ghs(t.inTransit.landedCost)} landed cost`, href: goodsHref(s.period, { status: ['IN_TRANSIT'] }) },
          { label: 'Landed cost', value: <MoneyFigure value={t.landedCost} />, hint: 'Qty × unit cost × rate', href: goodsHref(s.period, { sort: 'totalCost:desc' }) },
          { label: 'Projected revenue', value: <MoneyFigure value={t.revenue} />, hint: 'At active selling prices', href: goodsHref(s.period, { sort: 'expectedRevenue:desc' }) },
          {
            label: 'Projected profit',
            value: <MoneyFigure value={t.profit} tone={Number(t.profit) < 0 ? 'neg' : undefined} />,
            hint: 'Revenue minus landed cost',
            href: goodsHref(s.period, { sort: 'profit:desc' }),
          },
          { label: 'Average margin', value: percent(t.margin), hint: 'Total profit ÷ revenue', href: goodsHref(s.period, { sort: 'margin:asc' }) },
        ].map((item, i) => ({ ...item, ...METRIC_STYLES[i] }))}
      />

      {t.goods === 0 && (
        <Panel>
          {s.period.key === 'all' ? (
            <EmptyState title="No goods recorded yet" action={editable && <Link href="/goods?new=1" className={buttonClass('primary', 'sm')}>Add the first good</Link>}>
              Add goods to see costs, projected profit, and each parcel’s progress.
            </EmptyState>
          ) : (
            <EmptyState title={`No goods were ordered in this period (${s.period.label.toLowerCase()})`} action={<Button size="sm" onClick={() => setPeriod('all')}>Show all time</Button>}>
              Try a wider period. Totals are based on the goods’ order dates.
            </EmptyState>
          )}
        </Panel>
      )}

      {t.checkInMissing > 0 && (
        <Notice tone="warning" title={`${count(t.checkInMissing)} ${t.checkInMissing === 1 ? 'good has' : 'goods have'} passed the China warehouse without a check-in`}>
          <Link href={goodsHref(s.period, { checkIn: 'missing' })} className="font-medium text-fjord hover:underline">
            Review and record check-ins
          </Link>
        </Notice>
      )}

      <Panel>
        <PanelHeader title="Shipping route" icon={<Truck className="size-6" />} description="Goods count and landed cost at each stage. Select a stage to open those goods." />
        <ShippingRoute
          stations={s.pipeline.map((p) => ({
            status: p.status,
            count: p.goods,
            detail: ghsWhole(p.landedCost),
            href: goodsHref(s.period, { status: [p.status] }),
            flag: p.checkInMissing ? { label: `${p.checkInMissing} not checked in`, href: goodsHref(s.period, { status: [p.status], checkIn: 'missing' }) } : undefined,
          }))}
          footnote={`${t.goods ? Math.round(((delivered?.goods ?? 0) / t.goods) * 100) : 0}% ${STATUS_META.DELIVERED.label.toLowerCase()}`}
        />
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <Panel>
          <PanelHeader
            title="Recently updated goods"
            actions={
              <Link href={goodsHref(s.period, { sort: 'updatedAt:desc' })} className="text-[13px] font-medium text-fjord hover:underline">
                Open goods list
              </Link>
            }
          />
          <CompactGoodsTable rows={s.recent} empty={<EmptyState title="No recent goods in this period">Goods will appear here when they are recorded or updated.</EmptyState>} />
        </Panel>
        <LeadingClientsPanel summary={s} />
      </div>

      <p className="text-xs text-ink-3">{s.period.definition}</p>
    </>
  );
}
