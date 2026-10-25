import type { ReactNode } from 'react';

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
      <div className="min-w-0">
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.04em] break-words sm:text-[40px]">{title}</h1>
        {description && <p className="mt-1.5 text-[15px] text-ink-3 sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}
