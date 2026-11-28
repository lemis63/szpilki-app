import { Link } from 'react-router';
import { eligiblePins } from '@/core/session';
import { pins, sections } from '@/content/bundle';
import { useT } from '@/i18n/useT';
import { Button } from '@/ui/Button';
import { buttonClass } from '@/ui/buttonClass';
import { Card, Page } from '@/ui/Page';

export function HomePage() {
  const { t, lang } = useT();

  return (
    <Page title={t('home.section.title')}>
      <p className="text-text-muted">{t('app.tagline')}</p>

      {sections.map((section) => {
        const count = eligiblePins(pins, { sectionIds: [section.id], source: '3d' }).length;
        return (
          <Card key={section.id} className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">{section.names[lang]}</h2>
              <span className="text-xs text-text-muted">{t('home.pinCount', { count })}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {count > 0 ? (
                <Link to={`/exam?section=${section.id}`} className={buttonClass('primary')}>
                  {t('home.startExam')}
                </Link>
              ) : (
                <Button disabled>{t('home.startExam')}</Button>
              )}
              <Button variant="secondary" disabled title={t('home.comingSoon')}>
                {t('home.startDrill')} · {t('home.comingSoon')}
              </Button>
            </div>
          </Card>
        );
      })}
    </Page>
  );
}
