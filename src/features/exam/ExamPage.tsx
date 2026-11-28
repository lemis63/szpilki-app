/**
 * Tryb Egzaminu: konfiguracja → szpilki → podsumowanie. Pełnoekranowy (bez dolnej nawigacji), żeby nie rozpraszać.
 * Stan sesji w pamięci; zapis wyników i postępów dojdzie w M5 (Dexie).
 */
import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  createExam,
  examReducer,
  retryWrong,
  type ExamAction,
  type ExamConfig,
  type ExamState,
} from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { buttonClass } from '@/ui/buttonClass';
import { Page } from '@/ui/Page';
import { ExamSession } from './ExamSession';
import { ExamSetup } from './ExamSetup';
import { ExamSummary } from './ExamSummary';

const newId = () => `exam-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function ExamPage() {
  const { t } = useT();
  const [params] = useSearchParams();
  const section = sections.find((s) => s.id === params.get('section')) ?? sections[0];
  const [exam, setExam] = useState<ExamState | null>(null);

  const dispatch = useCallback((action: ExamAction) => setExam((s) => (s ? examReducer(s, action) : s)), []);

  const start = (config: ExamConfig) =>
    setExam(createExam(pins, config, { now: Date.now(), rng: Math.random, id: newId() }));

  if (exam && exam.phase !== 'finished') {
    return <ExamSession key={exam.id} exam={exam} dispatch={dispatch} onQuit={() => setExam(null)} />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="pt-safe border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/" className="text-lg font-semibold text-text">
            {t('app.name')}
          </Link>
          <Link to="/" className={buttonClass('ghost', 'text-sm')}>
            {t('nav.home')}
          </Link>
        </div>
      </header>
      <main className="pb-safe mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        {!section ? null : exam ? (
          <ExamSummary
            exam={exam}
            onRetryWrong={() => setExam(retryWrong(exam, { now: Date.now(), rng: Math.random, id: newId() }))}
            onNewExam={() => setExam(null)}
          />
        ) : (
          <Page title={t('exam.setup.title')}>
            <ExamSetup section={section} onStart={start} />
          </Page>
        )}
      </main>
    </div>
  );
}
