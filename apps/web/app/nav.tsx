'use client';

import NavLink from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Accueil' },
  { href: '/search', label: 'Recherche' },
  { href: '/add', label: 'Ajouter', primary: true },
  { href: '/upcoming', label: 'À venir' },
  { href: '/clubs', label: 'Ciné-clubs' },
] as const;

/** Floating pill navigation (mockup v1): the active tab is marked with a dot. */
export function Nav() {
  return <NavBar pathname={usePathname()} />;
}

/** The bar itself; `pathname` is null in the prerendered shell (no active tab yet). */
export function NavBar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full bg-surface/90 px-4 py-3 shadow-lg backdrop-blur"
    >
      {links.map((link) => {
        const active =
          pathname !== null &&
          (link.href === '/' ? pathname === '/' : pathname.startsWith(link.href));
        if ('primary' in link) {
          return (
            <NavLink
              key={link.href}
              href={link.href}
              aria-label={link.label}
              aria-current={active ? 'page' : undefined}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-2xl font-semibold text-accent-ink"
            >
              +
            </NavLink>
          );
        }
        return (
          <NavLink
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`flex flex-col items-center gap-1 text-xs whitespace-nowrap ${active ? 'text-text' : 'text-muted'}`}
          >
            {link.label}
            <span className={`size-1 rounded-full ${active ? 'bg-accent' : 'bg-transparent'}`} />
          </NavLink>
        );
      })}
    </nav>
  );
}
