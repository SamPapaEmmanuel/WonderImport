'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useUiStore } from '@/stores/ui-store';
import { BrandMark } from './brand';
import { PricingNote, SidebarNav } from './sidebar';

/** Slide-in navigation for screens narrower than the desktop sidebar breakpoint. */
export function MobileNav() {
  const open = useUiStore((s) => s.mobileNavOpen);
  const setOpen = useUiStore((s) => s.setMobileNav);
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => setOpen(false), [pathname, setOpen]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const desktop = window.matchMedia('(min-width: 768px)');
    const onResize = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener('change', onResize);
    };
  }, [open, setOpen]);

  return (
    <dialog
      ref={ref}
      id="mobile-navigation"
      aria-label="Main navigation"
      onCancel={() => setOpen(false)}
      onClose={() => setOpen(false)}
      onClick={(e) => { if (e.target === ref.current) setOpen(false); }}
      className="fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-[min(310px,calc(100vw-32px))] max-w-none border-0 bg-harbour p-0 text-side-text backdrop:bg-black/45"
    >
      <div className="flex min-h-full flex-col gap-7 pr-[18px] pl-[max(18px,env(safe-area-inset-left,0px))] pt-[calc(env(safe-area-inset-top,0px)+20px)] pb-[calc(20px+env(safe-area-inset-bottom,0px))]">
        <div className="flex items-center justify-between px-2">
          <span className="flex items-center gap-2.5 text-base font-semibold text-white">
            <BrandMark />
            WonderImport
          </span>
          <button type="button" onClick={() => setOpen(false)} className="grid size-11 flex-none place-items-center rounded-full hover:bg-harbour-2" aria-label="Close navigation">
            <X className="size-5" />
          </button>
        </div>
        <SidebarNav onNavigate={() => setOpen(false)} />
        <div className="mt-auto rounded-panel border border-white/15 p-2"><PricingNote /></div>
      </div>
    </dialog>
  );
}
