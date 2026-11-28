import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nProvider';
import type { UiLang } from '@/i18n/translate';
import { routes } from './routes';

function renderAt(path: string, lang: UiLang = 'pl') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <I18nProvider lang={lang}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
  return router;
}

describe('routing', () => {
  it('pokazuje ekran startowy z działem', async () => {
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Wybierz dział' })).toBeInTheDocument();
    expect(screen.getByText('Osteologia kończyny górnej')).toBeInTheDocument();
  });

  it('renderuje UI po angielsku', async () => {
    renderAt('/', 'en');
    expect(await screen.findByRole('heading', { name: 'Choose a section' })).toBeInTheDocument();
  });

  it('przełącza język UI w ustawieniach', async () => {
    renderAt('/settings');
    fireEvent.click(await screen.findByLabelText('English'));
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
  });

  it('pokazuje 404 dla nieznanej ścieżki', async () => {
    renderAt('/nie-istnieje');
    expect(await screen.findByRole('heading', { name: 'Nie ma takiej strony' })).toBeInTheDocument();
  });

  it('w trybie dev udostępnia /editor', async () => {
    expect(import.meta.env.DEV).toBe(true);
    renderAt('/editor');
    // Edytor ładuje leniwie three.js — w jsdom trwa to dłużej niż domyślna 1 s.
    expect(
      await screen.findByRole('heading', { name: 'Edytor szpilek (dev)' }, { timeout: 10_000 }),
    ).toBeInTheDocument();
  });
});
