import { NavLink, Outlet } from 'react-router';
import { useT } from '@/i18n/useT';
import type { MessageKey } from '@/i18n/pl';

const NAV: { to: string; label: MessageKey; end?: boolean }[] = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/viewer', label: 'nav.viewer' },
  { to: '/profile', label: 'nav.profile' },
  { to: '/settings', label: 'nav.settings' },
];

function navClass({ isActive }: { isActive: boolean }) {
  return (
    'flex min-h-touch flex-1 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors ' +
    (isActive ? 'bg-accent-soft text-accent' : 'text-text-muted hover:text-text')
  );
}

export function AppShell() {
  const { t } = useT();

  const links = NAV.map((item) => (
    <NavLink key={item.to} to={item.to} end={item.end ?? false} className={navClass}>
      {t(item.label)}
    </NavLink>
  ));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="pt-safe sticky top-0 z-10 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4">
          <NavLink to="/" className="text-lg font-semibold text-text">
            {t('app.name')}
          </NavLink>
          <nav aria-label={t('nav.main')} className="hidden gap-1 md:flex">
            {links}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-24 md:pb-6">
        <Outlet />
      </main>

      <nav
        aria-label={t('nav.main')}
        className="pb-safe fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface md:hidden"
      >
        <div className="flex gap-1 px-2 py-2">{links}</div>
      </nav>
    </div>
  );
}
