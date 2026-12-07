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
import { hardPins } from '@/core/stats';
import { pins, sections } from '@/content/bundle';
import { PinScreen } from '@/features/pin/PinScreen';
import { LockedSection } from '@/features/pro/ProDialog';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useT } from '@/i18n/useT';
import { track } from '@/lib/analytics';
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
  // ?mode=hard — „Powtórz trudne” z Profilu: trudne szpilki ze wszystkich działów (pula ustalona na starcie).
  const hardMode = params.get('mode') === 'hard';
  const { isSectionUnlocked } = useEntitlements();
  const section = hardMode
    ? undefined
    : (sections.find((s) => s.id === params.get('section')) ?? sections[0]);
  const basePins = useMemo(() => {
    // „Powtórz trudne” bierze tylko działy dostępne w planie użytkownika.
    const ids = hardMode
      ? sections.filter((s) => isSectionUnlocked(s.id)).map((s) => s.id)
      : section
        ? [section.id]
        : [];
    return eligiblePins(pins, { sectionIds: ids, source: '3d' }) as Pin3D[];
  }, [hardMode, section, isSectionUnlocked]);
  const pinById = useMemo(() => new Map(basePins.map((p) => [p.id, p])), [basePins]);
  const [pool, setPool] = useState<Pin3D[] | null>(null);
  const answerLangs: AnswerLang[] = lang === 'pl' ? ['pl', 'la'] : ['en', 'la'];

  const [sessionId] = useState(newId);
  const [progress, setProgress] = useState<Map<string, PinProgress> | null>(null);
  const [current, setCurrent] = useState<Current | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });
  const [saveFailed, setSaveFailed] = useState(false);

  const sectionKey = hardMode ? 'hard' : (section?.id ?? '');
  useEffect(() => {
    track('section_opened', { sectionId: sectionKey, mode: 'drill' }, `${sessionId}:${sectionKey}`);
  }, [sectionKey, sessionId]);

  // Postęp z bazy, potem pierwsza szpilka z kolejki.
  useEffect(() => {
    const start = (map: Map<string, PinProgress>) => {
      const chosen = hardMode ? hardPins(basePins, map) : basePins;
      setPool(chosen);
      setProgress(map);
      const first = nextDrillPin(chosen, map, [], Math.random);
      if (first) setCurrent({ pinId: first, shownAt: Date.now(), revealedAt: null });
    };
    import('@/storage')
      .then(({ progressRepo }) => progressRepo.getProgress())
      .then((list) => start(new Map(list.map((p) => [p.pinId, p]))))
      .catch(() => {
        setSaveFailed(true);
        start(new Map());
      });
  }, [basePins, hardMode]);

  const grade = useCallback(
    async (g: Grade) => {
      if (!current || !progress) return;
      const pin = pinById.get(current.pinId);
      if (!pin) return;
      track('drill_pin_rated', { known: g === 'known' });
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
      const next = nextDrillPin(pool ?? [], nextProgress, nextRecent, Math.random);
      setCurrent(next ? { pinId: next, shownAt: Date.now(), revealedAt: null } : null);
    },
    [current, progress, pinById, recent, pool, sessionId],
  );

  if (section && !isSectionUnlocked(section.id)) return <LockedSection />;

  if (!basePins.length || pool?.length === 0) {
    return (
      <main className="pt-safe mx-auto max-w-content">
        <div className="px-4 py-10">
          <Card className="flex flex-col gap-4">
            <p className="text-text-muted">{t(hardMode ? 'drill.noHardPins' : 'drill.noPins')}</p>
            <Link to="/" className={buttonClass('secondary', 'self-start')}>
              {t('nav.home')}
            </Link>
          </Card>
        </div>
      </main>
    );
  }

  const pin = current ? pinById.get(current.pinId) : undefined;
  if (!pin || !progress || !pool) return null;
  const mastery = sectionMastery(pool, progress);

  return (
    <PinScreen
      pin={pin}
      answerLangs={answerLangs}
      revealed={current?.revealedAt != null}
      revealedNote={saveFailed && <p className="text-xs text-danger">{t('drill.saveFailed')}</p>}
      onReveal={() => setCurrent((c) => (c ? { ...c, revealedAt: Date.now() } : c))}
      onGrade={(g) => void grade(g)}
      onClose={() => navigate('/')}
      title={hardMode ? t('drill.hardTitle') : `${t('drill.title')} · ${section?.names[lang] ?? ''}`}
      subtitle={`${t('drill.stats', stats)} · ${t('drill.mastered', mastery)}`}
      progress={mastery.total ? mastery.mastered / mastery.total : 0}
    />
  );
}
