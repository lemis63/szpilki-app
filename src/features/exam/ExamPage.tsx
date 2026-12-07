/**
 * Tryb Egzaminu: konfiguracja → szpilki → podsumowanie. Pełnoekranowy (bez dolnej nawigacji), żeby nie rozpraszać.
 *
 * Zapis (przez ProgressRepository, nie Dexie):
 * - trwający egzamin zapisuje się po każdym kroku → po odświeżeniu / zamknięciu karty można go wznowić,
 * - zakończony trafia do historii + postęp szpilek, a adres zmienia się na `/exam?result=<id>`,
 *   więc odświeżenie podsumowania pokazuje ten sam wynik.
 */
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  createExam,
  examReducer,
  resumeExam,
  retryWrong,
  type ExamAction,
  type ExamConfig,
  type ExamState,
} from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { LockedSection } from '@/features/pro/ProDialog';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useT } from '@/i18n/useT';
import { track } from '@/lib/analytics';
import { progressRepo } from '@/storage';
import { Button } from '@/ui/Button';
import { Card, Page } from '@/ui/Page';
import { ExamSession } from './ExamSession';
import { ExamSetup } from './ExamSetup';
import { ExamSummary } from './ExamSummary';

const newId = () => `exam-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const structureById = new Map(pins.map((p) => [p.id, p.structureId]));
const structureOf = (pinId: string) => structureById.get(pinId);
const ignore = () => {};

export function ExamPage() {
  const { t, lang } = useT();
  const [params, setParams] = useSearchParams();
  const resultId = params.get('result');

  const [exam, setExam] = useState<ExamState | null>(null);
  /** Niedokończony egzamin z poprzedniej wizyty (undefined = jeszcze sprawdzamy). */
  const [pending, setPending] = useState<ExamState | null | undefined>(undefined);
  const [stored, setStored] = useState<{ id: string; exam: ExamState | null } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const { isSectionUnlocked } = useEntitlements();

  const section =
    sections.find((s) => s.id === (params.get('section') ?? exam?.config.sectionIds[0])) ?? sections[0];

  const dispatch = useCallback((action: ExamAction) => setExam((s) => (s ? examReducer(s, action) : s)), []);

  // Niedokończony egzamin do wznowienia.
  useEffect(() => {
    progressRepo
      .loadActiveExam()
      .then(setPending)
      .catch(() => setPending(null));
  }, []);

  // Zapis: trwający → do wznowienia; zakończony → historia + postęp, adres wyniku.
  useEffect(() => {
    if (!exam) return;
    if (exam.phase !== 'finished') {
      progressRepo.saveActiveExam(exam).catch(ignore);
      return;
    }
    if (!exam.pinIds.length) return;
    progressRepo
      .recordExam(exam, structureOf)
      .then((rec) => {
        track(
          'exam_completed',
          {
            sectionId: rec.sectionIds[0] ?? '',
            score: rec.scorePct,
            passed: rec.passed,
            pinCount: exam.pinIds.length,
          },
          rec.id,
        );
        setParams({ result: rec.id }, { replace: true });
      })
      .catch(() => setSaveFailed(true));
  }, [exam, setParams]);

  // Wynik z historii (odświeżenie strony podsumowania, link ze Startu).
  useEffect(() => {
    if (!resultId || exam?.id === resultId) return;
    progressRepo
      .getExam(resultId)
      .then((r) => setStored({ id: resultId, exam: r?.exam ?? null }))
      .catch(() => setStored({ id: resultId, exam: null }));
  }, [resultId, exam?.id]);

  const start = (config: ExamConfig) => {
    setPending(null);
    track('section_opened', { sectionId: config.sectionIds[0] ?? '', mode: 'exam' });
    setExam(createExam(pins, config, { now: Date.now(), rng: Math.random, id: newId() }));
  };
  const quit = () => {
    setExam(null);
    progressRepo.saveActiveExam(null).catch(ignore);
  };
  const newExam = () => {
    setExam(null);
    if (section) setParams({ section: section.id });
  };
  const retry = (from: ExamState) => {
    setParams({ section: from.config.sectionIds[0] ?? '' }, { replace: true });
    setExam(retryWrong(from, { now: Date.now(), rng: Math.random, id: newId() }));
  };

  if (exam && exam.phase !== 'finished') {
    return <ExamSession key={exam.id} exam={exam} dispatch={dispatch} onQuit={quit} />;
  }

  const summaryExam = exam ?? (stored && stored.id === resultId ? stored.exam : null);

  let content;
  if (summaryExam) {
    content = (
      <Page title={t('exam.summary.title')} back="/" backLabel={t('nav.home')}>
        {saveFailed && exam && <p className="text-sm text-danger">{t('exam.saveFailed')}</p>}
        <ExamSummary exam={summaryExam} onRetryWrong={() => retry(summaryExam)} onNewExam={newExam} />
      </Page>
    );
  } else if (resultId) {
    content = (
      <Card>
        <p className="text-text-muted">
          {stored?.id === resultId ? t('exam.resultNotFound') : t('exam.loadingResult')}
        </p>
      </Card>
    );
  } else if (section && !isSectionUnlocked(section.id)) {
    return <LockedSection />;
  } else if (section) {
    content = (
      <Page title={t('exam.setup.title')} back="/" backLabel={t('nav.home')}>
        {pending && (
          <Card className="flex flex-col gap-3">
            <div>
              <h2 className="font-semibold">{t('exam.resume.title')}</h2>
              <p className="text-sm text-text-muted">
                {t('exam.resume.text', {
                  current: pending.index + 1,
                  total: pending.pinIds.length,
                  date: new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(
                    pending.startedAt,
                  ),
                })}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setPending(null);
                  progressRepo.saveActiveExam(null).catch(ignore);
                }}
              >
                {t('exam.resume.discard')}
              </Button>
              <Button
                onClick={() => {
                  setExam(resumeExam(pending, Date.now()));
                  setPending(null);
                }}
              >
                {t('exam.resume.continue')}
              </Button>
            </div>
          </Card>
        )}
        <ExamSetup section={section} onStart={start} />
      </Page>
    );
  }

  return (
    <div className="min-h-dvh bg-bg">
      <main className="pt-safe pb-safe mx-auto w-full max-w-content">
        <div className="px-4 pt-4 pb-6">{content}</div>
      </main>
    </div>
  );
}
