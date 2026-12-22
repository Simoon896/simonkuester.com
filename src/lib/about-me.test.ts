import { describe, expect, it } from 'vitest';
import { aboutPost, asJson } from './about-me';

describe('data for search engines', () => {
  it('gives a post full addresses and a plain date', () => {
    const d = aboutPost({ title: 'T', summary: 'S', date: new Date('2026-09-06'), image: '/og.jpg', path: '/writing/t/' });
    expect(d).toMatchObject({ datePublished: '2026-09-06', image: 'https://simonkuester.com/og.jpg', mainEntityOfPage: 'https://simonkuester.com/writing/t/' });
  });
  it("can't be broken out of", () => { expect(asJson({ a: '</script>' })).not.toContain('</script>'); });
});
