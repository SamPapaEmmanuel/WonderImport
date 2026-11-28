'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, Search } from 'lucide-react';
import { dateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { usePricingSettings } from '@/features/settings/use-pricing-settings';
import { useUiStore } from '@/stores/ui-store';
import { ThemeToggle } from './theme-toggle';
import { UserMenu } from './user-menu';

export function Topbar() {
  const setMobileNav = useUiStore((s) => s.setMobileNav);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const { data: pricing, error: pricingError, load } = usePricingSettings();

  // "/" focuses search from anywhere outside a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/goods?q=${encodeURIComponent(term)}` : '/goods');
  }

  return (
    <header className="sticky top-0 z-20 flex min-h-[76px] flex-wrap items-center gap-x-2 gap-y-2 border-b border-line-soft bg-surface px-4 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-3 sm:gap-x-4 sm:px-6 xl:min-h-[84px] xl:px-8">
      {/* Mobile menu */}
      <button
        type="button"
        onClick={() => setMobileNav(true)}
        className="grid size-11 flex-none place-items-center rounded-full text-ink-2 hover:bg-mist md:hidden"
        aria-label="Open navigation"
        aria-haspopup="dialog"
        aria-expanded={mobileNavOpen}
        aria-controls="mobile-navigation"
      >
        <Menu className="size-5" />
      </button>

      {/* Search */}
      <form onSubmit={submit} role="search" className="order-3 flex min-w-0 basis-full sm:order-none sm:max-w-[670px] sm:flex-1 sm:basis-auto">
        <label className="flex min-h-11 w-full items-center gap-3 rounded-full border border-transparent bg-mist px-4 text-ink-3 transition-colors focus-within:border-tide focus-within:ring-2 focus-within:ring-tide/20">
          <Search className="size-[19px] flex-none" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tracking number, item or client"
            aria-label="Search goods"
            className="min-h-11 min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3 sm:text-sm"
          />
          <kbd aria-hidden className="hidden rounded-md border border-line bg-surface px-1.5 text-[11px] text-ink-3 lg:inline">/</kbd>
        </label>
      </form>

      {/* Exchange rate */}
      {pricing && (
        <Link
          href="/settings"
          className="ml-auto inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 text-xs whitespace-nowrap text-ink-2 transition-colors hover:bg-mist xl:px-4 xl:text-[13px]"
          title={`Company default rate for new goods. ${pricing.updatedAt ? `Updated ${dateTime(pricing.updatedAt)}${pricing.updatedBy ? ` by ${pricing.updatedBy}` : ''}.` : 'Source: reference spreadsheet.'} View pricing settings.`}
          aria-label={`Company default exchange rate: 1 CNY equals GHS ${pricing.defaultExchangeRate}. ${pricing.updatedAt ? `Updated ${dateTime(pricing.updatedAt)}.` : 'Source: reference spreadsheet.'} View pricing settings.`}
        >
          1 CNY = <b className="ml-1 font-semibold text-ink">GHS {pricing.defaultExchangeRate}</b>
        </Link>
      )}
      {pricingError && <button type="button" onClick={() => void load(true)} className="ml-auto min-h-11 rounded-full border border-line px-3 text-xs text-ink-2">Retry rate</button>}

      {/* User + theme */}
      <div className={cn(!pricing && !pricingError && 'ml-auto', 'flex items-center gap-2 xl:gap-5')}>
        <UserMenu />
        <ThemeToggle />
      </div>
    </header>
  );
}
