import { describe, expect, it } from 'vitest';
import { freeSectionIds, isSectionUnlocked } from './entitlements';

const sections = [
  { id: 'b', order: 2 },
  { id: 'a', order: 1 },
  { id: 'c', order: 3 },
];

describe('entitlements', () => {
  it('plan darmowy odblokowuje tylko pierwszy dział wg kolejności', () => {
    const free = freeSectionIds(sections);
    expect([...free]).toEqual(['a']);
    expect(isSectionUnlocked('free', 'a', free)).toBe(true);
    expect(isSectionUnlocked('free', 'b', free)).toBe(false);
  });

  it('plan pro odblokowuje wszystko', () => {
    const free = freeSectionIds(sections);
    for (const s of sections) expect(isSectionUnlocked('pro', s.id, free)).toBe(true);
  });
});
