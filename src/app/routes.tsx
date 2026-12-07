import type { RouteObject } from 'react-router';
import { HomePage } from '@/features/home/HomePage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { NamesPage } from '@/features/names/NamesPage';
import { PrivacyPage } from '@/features/privacy/PrivacyPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { SourcesPage } from '@/features/sources/SourcesPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RouteError } from './RouteError';

/**
 * Ukryty edytor — TYLKO w trybie dev (zob. CLAUDE.md).
 * W buildzie produkcyjnym import.meta.env.DEV === false, więc gałąź i dynamiczny import()
 * są usuwane przez bundler; `npm run check:no-editor` pilnuje, że tak zostaje.
 */
const devOnlyRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/editor/*',
        lazy: async () => {
          const { EditorPage } = await import('@/editor/EditorPage');
          return { Component: EditorPage };
        },
      },
    ]
  : [];

export const routes: RouteObject[] = [
  ...devOnlyRoutes,
  {
    // Trening: pełny ekran, bez limitu czasu, kolejka powtórek.
    path: '/drill',
    errorElement: <RouteError />,
    HydrateFallback: () => null,
    lazy: async () => {
      const { DrillPage } = await import('@/features/drill/DrillPage');
      return { Component: DrillPage };
    },
  },
  {
    // Egzamin: pełny ekran (bez dolnej nawigacji), three.js ładowany leniwie.
    path: '/exam',
    errorElement: <RouteError />,
    HydrateFallback: () => null,
    lazy: async () => {
      const { ExamPage } = await import('@/features/exam/ExamPage');
      return { Component: ExamPage };
    },
  },
  {
    path: '/',
    Component: AppShell,
    errorElement: <RouteError />,
    // Pierwsze wejście bezpośrednio na trasę ładowaną leniwie (np. /viewer) — nic nie migamy.
    HydrateFallback: () => null,
    children: [
      { index: true, Component: HomePage },
      {
        // three.js (~0,7 MB) ładowany dopiero przy wejściu w Podgląd — start aplikacji zostaje lekki.
        path: 'viewer',
        lazy: async () => {
          const { ViewerPage } = await import('@/features/viewer/ViewerPage');
          return { Component: ViewerPage };
        },
      },
      { path: 'profile', Component: ProfilePage },
      { path: 'settings', Component: SettingsPage },
      { path: 'settings/names', Component: NamesPage },
      { path: 'sources', Component: SourcesPage },
      { path: 'privacy', Component: PrivacyPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
