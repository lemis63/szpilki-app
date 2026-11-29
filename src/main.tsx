import { Analytics } from '@vercel/analytics/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { router } from '@/app/router';
import { NamesProvider } from '@/features/names/NamesProvider';
import { I18nProvider } from '@/i18n/I18nProvider';
import { requestPersistentStorage } from '@/storage/persist';
import { applyStoredTheme } from '@/styles/theme';
import './styles/index.css';

// Trwały zapis postępów (Safari potrafi czyścić IndexedDB stron niezainstalowanych) — bez czekania na wynik.
void requestPersistentStorage();

applyStoredTheme();

const root = document.getElementById('root');
if (!root) throw new Error('Brak elementu #root');

createRoot(root).render(
  <StrictMode>
    <I18nProvider>
      <NamesProvider>
        <RouterProvider router={router} />
      </NamesProvider>
    </I18nProvider>
    {import.meta.env.PROD && <Analytics />}
  </StrictMode>,
);
