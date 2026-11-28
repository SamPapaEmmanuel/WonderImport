'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Settings } from 'lucide-react';
import { RoleBadge } from '@/components/ui/badge';
import { initials } from '@/lib/format';
import { ROLE_LABEL } from '@/lib/roles';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useSessionStore } from '@/stores/session-store';

export function UserMenu() {
  const me = useSessionStore((s) => s.me);
  const clear = useSessionStore((s) => s.clear);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const items = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);
        if (!items.length) return;
        const i = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      }
    };
    const frame = requestAnimationFrame(() => ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus());
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!me) return null;

  const displayName = me.name.replace(/_/g, ' ').trim();

  async function signOut() {
    setSigningOut(true);
    await supabaseBrowser().auth.signOut();
    clear();
    router.replace('/login');
    router.refresh();
  }

  return (
    <div ref={ref} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`User menu for ${displayName}`}
        className="flex min-h-11 max-w-[280px] items-center gap-2.5 rounded-full border border-line p-1 font-sans text-[15px] font-medium transition-colors hover:bg-mist xl:pr-4"
      >
        <span aria-hidden className="grid size-9 flex-none place-items-center rounded-full bg-glacier text-sm font-semibold text-fjord-strong">{initials(displayName)}</span>
        <span className="hidden min-w-0 items-center gap-1 font-sans xl:flex">
          <span className="truncate">Welcome, {displayName}</span>
          <span aria-hidden className="flex-none">👋</span>
        </span>
      </button>

      {open && (
        <div role="menu" aria-label="Your account" className="absolute top-full right-0 z-30 mt-2 w-64 max-w-[calc(100vw-32px)] rounded-panel border border-line bg-surface py-1.5 shadow-lg">
          <div className="border-b border-line-soft px-3.5 pt-1.5 pb-3">
            <p className="font-sans text-[15px] font-medium break-words">Welcome, {displayName} <span aria-hidden>👋</span></p>
            <p className="truncate text-[12.5px] text-ink-3">{me.email}</p>
            <div className="mt-2">
              <RoleBadge>{ROLE_LABEL[me.role]}</RoleBadge>
            </div>
          </div>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              router.push('/settings');
            }}
            className="flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-mist"
          >
            <Settings className="size-4 text-ink-3" aria-hidden /> Settings
          </button>
          <button role="menuitem" type="button" onClick={signOut} disabled={signingOut} className="flex min-h-11 w-full items-center gap-2.5 px-3.5 py-2 text-left hover:bg-mist">
            <LogOut className="size-4 text-ink-3" aria-hidden /> {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  );
}
