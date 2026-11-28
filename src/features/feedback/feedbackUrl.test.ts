import { describe, expect, it } from 'vitest';
import { buildFeedbackUrl } from './feedbackUrl';

describe('buildFeedbackUrl', () => {
  const params = {
    pinId: 'p3d.ul-osteo.0001',
    structureId: 'caput-humeri',
    appVersion: '0.1.0',
    uiLang: 'pl',
  };

  it('dopisuje parametry techniczne, zachowując istniejące w adresie formularza', () => {
    const url = new URL(buildFeedbackUrl('https://tally.so/r/abc?ref=app', params)!);
    expect(url.searchParams.get('ref')).toBe('app');
    expect(url.searchParams.get('pinId')).toBe('p3d.ul-osteo.0001');
    expect(url.searchParams.get('structureId')).toBe('caput-humeri');
    expect(url.searchParams.get('uiLang')).toBe('pl');
  });

  it('pomija puste parametry', () => {
    const url = new URL(buildFeedbackUrl('https://forms.gle/x', { appVersion: '0.1.0', uiLang: 'en' })!);
    expect(url.searchParams.has('pinId')).toBe(false);
  });

  it('bez adresu, z błędnym albo nie-https — brak przycisku', () => {
    expect(buildFeedbackUrl(undefined, params)).toBeNull();
    expect(buildFeedbackUrl('  ', params)).toBeNull();
    expect(buildFeedbackUrl('nie-url', params)).toBeNull();
    expect(buildFeedbackUrl('http://example.com', params)).toBeNull();
  });
});
