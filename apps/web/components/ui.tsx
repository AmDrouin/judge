import Link from 'next/link';
import type { ReactNode } from 'react';
import type { UserSummary } from '@judge/shared';

export function Avatar({
  user,
  size = 'md',
}: {
  user: Pick<UserSummary, 'name' | 'image'>;
  size?: 'sm' | 'md' | 'lg';
}) {
  const cls = { sm: 'size-7 text-xs', md: 'size-10 text-sm', lg: 'size-20 text-2xl' }[size];
  return (
    <span
      className={`${cls} inline-flex shrink-0 items-center justify-center rounded-full bg-surface font-display font-semibold text-accent ring-1 ring-white/5`}
      aria-hidden
    >
      {user.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-12">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-4xl font-semibold tracking-tight">{children}</h1>
      {sub && <p className="mt-2 text-muted">{sub}</p>}
    </header>
  );
}

export function Pill({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs ${active ? 'bg-accent text-accent-ink' : 'bg-surface text-muted'}`}
    >
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-surface/60 px-5 py-6 text-sm text-muted">{children}</p>;
}

export function PillLink({
  href,
  children,
  primary = false,
}: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium ${
        primary ? 'bg-accent text-accent-ink' : 'bg-surface text-text'
      }`}
    >
      {children}
    </Link>
  );
}

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return <p className="animate-pulse text-sm text-muted">{label}</p>;
}

export const inputClass =
  'w-full rounded-2xl bg-surface px-5 py-3 text-text placeholder:text-muted outline-none ring-accent/60 focus:ring-2';
export const buttonClass =
  'inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-accent-ink disabled:opacity-50';
export const ghostButtonClass =
  'inline-flex items-center justify-center rounded-full bg-surface px-5 py-2.5 text-sm font-medium text-text disabled:opacity-50';
