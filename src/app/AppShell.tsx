import { BookOpen, ChartNoAxesColumn, House, type LucideIcon } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useT } from '@/i18n/useT';
import type { MessageKey } from '@/i18n/pl';

const NAV: { to: string; label: MessageKey; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'nav.home', icon: House, end: true },
  { to: '/viewer', label: 'nav.viewer', icon: BookOpen },
  // Ustawienia są pod kołem zębatym na Profilu — zakładka Profil świeci się też tam.
  { to: '/profile', label: 'nav.profile', icon: ChartNoAxesColumn },
];

/** Trasy, które należą do zakładki Profil (Ustawienia, Edycja nazw, Źródła). */
const PROFILE_ROUTES = ['/settings', '/sources', '/privacy'];

/** Aktywna zakładka: dopasowanie trasy albo podstrona Profilu. */
function isProfileTab(to: string, isActive: boolean, pathname: string): boolean {
  return isActive || (to === '/profile' && PROFILE_ROUTES.some((r) => pathname.startsWith(r)));
}

export function AppShell() {
  const { t } = useT();
  const { pathname } = useLocation();
  // Atlas: viewport na całą wysokość, bez marginesów strony.
  const fullBleed = pathname.startsWith('/viewer');

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      {fullBleed ? (
        <main className="flex flex-1 flex-col">
          <Outlet />
        </main>
      ) : (
        <main className="pt-safe pb-clear-nav px-safe-4 mx-auto w-full max-w-content flex-1">
          <div className="pt-4">
            <Outlet />
          </div>
        </main>
      )}

      <nav
        aria-label={t('nav.main')}
        className="glass pb-safe px-safe fixed inset-x-0 bottom-0 z-20 border-t border-border"
      >
        <div className="mx-auto flex h-nav max-w-content items-stretch">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end ?? false}
              className={({ isActive }) =>
                'flex flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors ' +
                (isProfileTab(to, isActive, pathname)
                  ? 'font-semibold text-text'
                  : 'text-text-subtle hover:text-text-muted')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={1.75} aria-hidden />
                  <span>{t(label)}</span>
                  <span
                    className={
                      'size-1 rounded-full ' +
                      (isProfileTab(to, isActive, pathname) ? 'bg-text' : 'invisible')
                    }
                    aria-hidden
                  />
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
