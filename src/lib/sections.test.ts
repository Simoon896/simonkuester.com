import { describe, expect, it } from 'vitest';
import { NO_SECTION, SECTIONS, contrastRatio, mixHex, navSections, sectionEnds, sectionForPath } from './sections';

describe('sectionForPath', () => {
  it('maps each section page to its section', () => {
    expect(sectionForPath('/about/')).toBe('about');
    expect(sectionForPath('/work/')).toBe('work');
    expect(sectionForPath('/contact/')).toBe('contact');
  });

  it('puts project and post pages under Work', () => {
    expect(sectionForPath('/projects/ai-detection-engineering-platform/')).toBe('work');
    expect(sectionForPath('/writing/building-this-site/')).toBe('work');
  });

  it('gives Cases pages their own section', () => {
    expect(sectionForPath('/cases/')).toBe('cases');
    expect(sectionForPath('/cases/midnight-blizzard/')).toBe('cases');
    expect(sectionForPath('/cases/midnight-blizzard/what-happened/')).toBe('cases');
    expect(sectionForPath('/casesfile/')).toBeNull();
    // the old section's URLs only redirect now
    expect(sectionForPath('/lab/')).toBeNull();
  });

  it('gives the home page and 404 no section', () => {
    expect(sectionForPath('/')).toBeNull();
    expect(sectionForPath('/404')).toBeNull();
    expect(sectionForPath('/aboutness/')).toBeNull();
  });
});

describe('SECTIONS', () => {
  it('lists the sections in nav order', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(['About', 'Work', 'Cases', 'Contact']);
    expect(SECTIONS.map((s) => s.href)).toEqual(['/about/', '/work/', '/cases/', '/contact/']);
  });

  it('leaves Cases out of the nav until it has something to show', () => {
    expect(navSections(false).map((s) => s.label)).toEqual(['About', 'Work', 'Contact']);
    expect(navSections(true).map((s) => s.label)).toEqual(['About', 'Work', 'Cases', 'Contact']);
  });

  it('keeps every accent readable as text in both themes', () => {
    for (const s of [...SECTIONS, NO_SECTION]) {
      expect(contrastRatio(s.accentDark, '#0F0E0C')).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(s.accentLight, '#FAF9F7')).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('contrastRatio', () => {
  it('matches the WCAG extremes', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5);
  });
});

describe('mixHex', () => {
  it('returns the ends at 0 and 1 and the midpoint between', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
  });
  it('keeps t inside 0 to 1', () => {
    expect(mixHex('#102030', '#405060', -2)).toBe('#102030');
    expect(mixHex('#102030', '#405060', 9)).toBe('#405060');
  });
});

describe('sectionEnds', () => {
  it("gives the two colours of the Work ball", () => {
    expect(sectionEnds('work')).toEqual(['#ffce6a', '#ff7a30']);
  });
});
