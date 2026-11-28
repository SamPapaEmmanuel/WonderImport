'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { usePricingSettings } from '@/features/settings/use-pricing-settings';
import { useUiStore } from '@/stores/ui-store';
import { BrandMark } from './brand';
import { NAV_ITEMS } from './nav-items';

export function SidebarNav({ collapsed = false, compactOnTablet = false, onNavigate }: { collapsed?: boolean; compactOnTablet?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-2">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            title={label}
            className={cn(
              'flex min-h-[52px] items-center gap-4 rounded-2xl px-4 py-3 text-[15px] font-medium transition-colors duration-150',
              'text-side-text hover:bg-harbour-2 hover:text-white',
              active && 'bg-harbour-2 text-white',
              collapsed && 'justify-center px-0',
              compactOnTablet && !collapsed && 'justify-center px-0 xl:justify-start xl:px-4',
            )}
          >
            <Icon className="size-[23px] flex-none" strokeWidth={1.8} aria-hidden />
            <span className={cn(collapsed && 'sr-only', compactOnTablet && !collapsed && 'sr-only xl:not-sr-only')}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggle = useUiStore((s) => s.toggleSidebar);

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh flex-none flex-col gap-8 overflow-y-auto overscroll-contain bg-harbour px-3 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] text-side-text md:flex xl:px-[18px]',
        collapsed ? 'w-[80px] xl:w-[88px]' : 'w-[80px] xl:w-[264px] 2xl:w-[280px]',
      )}
    >
      <Link href="/dashboard" className={cn('flex min-h-11 items-center justify-center gap-3 text-xl font-semibold tracking-tight text-white', !collapsed && 'xl:justify-start xl:px-1')}>
        <BrandMark />
        <span className={cn(collapsed ? 'sr-only' : 'sr-only xl:not-sr-only')}>WonderImport</span>
      </Link>

      <SidebarNav collapsed={collapsed} compactOnTablet />

      <div className={cn('mt-auto hidden flex-col rounded-panel border border-white/15 p-2 xl:flex', collapsed && 'border-transparent p-0')}>
        {!collapsed && (
          <PricingNote />
        )}
        <button
          type="button"
          onClick={toggle}
          className={cn('flex min-h-11 items-center gap-3 rounded-control px-3 text-[13px] transition-colors hover:bg-harbour-2 hover:text-white', collapsed && 'justify-center px-0')}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
          {!collapsed && 'Collapse'}
        </button>
      </div>
    </aside>
  );
}

export function PricingNote() {
  const { data } = usePricingSettings();
  return (
    <p className="px-3 pt-1 pb-3 text-[12px] leading-7 text-side-text">
      Base currency: Ghana cedi
      <br />
      {data ? `Price rule: cost × rate × ${Number(data.priceMultiplier)}` : 'Pricing defaults in Settings'}
    </p>
  );
}
