'use client';

import NavLink from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Accueil', icon: '⌂' },
  { href: '/search', label: 'Recherche', icon: '⌕' },
  { href: '/add', label: 'Ajouter', primary: true, icon: '+' },
  { href: '/upcoming', label: 'À venir', icon: '◷' },
  { href: '/clubs', label: 'Ciné-clubs', icon: '◎' },
] as const;

const isActive = (pathname: string | null, href: string) =>
  pathname !== null && (href === '/' ? pathname === '/' : pathname.startsWith(href));

/** Floating pill navigation (mockup v1): the active tab is marked with a dot. */
export function Nav() {
  return <NavBar pathname={usePathname()} />;
}

/** Both navigations; `pathname` is null in the prerendered shell (no active tab yet). */
export function NavBar({ pathname }: { pathname: string | null }) {
  return (
    <>
      <PillBar pathname={pathname} />
      <Sidebar pathname={pathname} />
    </>
  );
}

/** Desktop (lg+): fixed sidebar, same entries, "Ajouter" as the main button. */
function Sidebar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-2 bg-surface/40 px-6 py-10 lg:flex"
    >
      <NavLink href="/" className="mb-10 px-3 font-display text-3xl font-semibold tracking-tight">
        Judge<span className="text-accent">.</span>
      </NavLink>
      {links
        .filter((link) => !('primary' in link))
        .map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <NavLink
              key={link.href}
              href={link.href}
              aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-full px-4 py-2.5 ${
                active ? 'bg-surface text-text' : 'text-muted hover:text-text'
              }`}
            >
              <span aria-hidden className={`w-5 text-center ${active ? 'text-accent' : ''}`}>
                {link.icon}
              </span>
              {link.label}
            </NavLink>
          );
        })}
      <NavLink
        href="/add"
        className="mt-6 flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-3 font-medium text-accent-ink"
      >
        + Ajouter au journal
      </NavLink>
      <NavLink href="/ask" className="mt-auto px-4 text-sm text-muted hover:text-text">
        Demander à Judge
      </NavLink>
    </nav>
  );
}

/** Phone and tablet: floating pill (mockup v1), the active tab is marked with a dot. */
function PillBar({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-full bg-surface/90 px-4 py-3 shadow-lg backdrop-blur lg:hidden"
    >
      {links.map((link) => {
        const active = isActive(pathname, link.href);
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
