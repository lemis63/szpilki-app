/**
 * Tryb Treningowy (Szybki Drill): bez presji czasu, samoocena, kolejka powtórek (core/drill.ts).
 * Każda odpowiedź zapisuje się od razu (log + pudełko szpilki), więc „Zakończ” nie wymaga potwierdzenia.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { AnswerLang, Pin3D } from '@/core/content/schemas';
import { nextDrillPin, sectionMastery } from '@/core/drill';
import type { PinProgress } from '@/core/progress';
import { eligiblePins, type Grade } from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { PinScreen } from '@/features/pin/PinScreen';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Card } from '@/ui/Page';

const newId = () => `drill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

interface Current {
  pinId: string;
  shownAt: number;
  revealedAt: number | null;
}

export function DrillPage() {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const section = sections.find((s) => s.id === params.get('section')) ?? sections[0];
  const sectionPins = useMemo(
    () => (section ? (eligiblePins(pins, { sectionIds: [section.id], source: '3d' }) as Pin3D[]) : []),
    [section],
  );
  const pinById = useMemo(() => new Map(sectionPins.map((p) => [p.id, p])), [sectionPins]);
  const answerLangs: AnswerLang[] = lang === 'pl' ? ['pl', 'la'] : ['en', 'la'];

  const [sessionId] = useState(newId);
  const [progress, setProgress] = useState<Map<string, PinProgress> | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });
  const [saveFailed, setSaveFailed] = useState(false);

  // Postęp z bazy, potem pierwsza szpilka z kolejki.
  useEffect(() => {
    const start = (map: Map<string, PinProgress>) => {
      setProgress(map);
      const first = nextDrillPin(sectionPins, map, [], Math.random);
      if (first) setCurrent({ pinId: first, shownAt: Date.now(), revealedAt: null });
    };
    import('@/storage')
      .then(({ progressRepo }) => progressRepo.getProgress())
      .then((list) => start(new Map(list.map((p) => [p.pinId, p]))))
      .catch(() => {
        setSaveFailed(true);
        start(new Map());
      });
  }, [sectionPins]);

  const grade = useCallback(
    async (g: Grade) => {
      if (!current || !progress) return;
      const pin = pinById.get(current.pinId);
      if (!pin) return;
      const now = Date.now();
      const answer = {
        sessionId,
        pinId: pin.id,
        structureId: pin.structureId,
        grade: g,
        at: now,
        msToReveal: (current.revealedAt ?? now) - current.shownAt,
      };
      let updated: PinProgress;
      try {
        const { progressRepo } = await import('@/storage');
        updated = await progressRepo.recordDrillAnswer(answer);
      } catch {
        setSaveFailed(true);
        const { applyGrade } = await import('@/core/progress');
        updated = applyGrade(progress.get(pin.id), pin.id, g, now);
      }
      const nextProgress = new Map(progress).set(pin.id, updated);
      const nextRecent = [...recent, pin.id].slice(-10);
      setProgress(nextProgress);
      setRecent(nextRecent);
      setStats((s) => ({ ...s, [g]: s[g] + 1 }));
      const next = nextDrillPin(sectionPins, nextProgress, nextRecent, Math.random);
      setCurrent(next ? { pinId: next, shownAt: Date.now(), revealedAt: null } : null);
    },
    [current, progress, pinById, recent, sectionPins, sessionId],
  );

  if (!section || !sectionPins.length) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Card className="flex flex-col gap-4">
          <p className="text-text-muted">{t('drill.noPins')}</p>
          <Link to="/" className={buttonClass('secondary', 'self-start')}>
            {t('nav.home')}
          </Link>
        </Card>
      </main>
    );
  }

  const pin = current ? pinById.get(current.pinId) : undefined;
  if (!pin || !progress) return null;
  const mastery = sectionMastery(sectionPins, progress);

  return (
    <PinScreen
      pin={pin}
      answerLangs={answerLangs}
      revealed={current?.revealedAt != null}
      revealedNote={saveFailed && <p className="text-xs text-danger">{t('drill.saveFailed')}</p>}
      onReveal={() => setCurrent((c) => (c ? { ...c, revealedAt: Date.now() } : c))}
      onGrade={(g) => void grade(g)}
      header={
        <>
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="truncate font-semibold" title={section.names[lang]}>
              {t('drill.title')}
            </span>
            <span className="truncate text-xs text-text-muted">
              {t('drill.stats', stats)} · {t('drill.mastered', mastery)}
            </span>
          </div>
          <Button variant="ghost" className="text-sm" onClick={() => navigate('/')}>
            {t('drill.finish')}
          </Button>
        </>
      }
    />
  );
}
