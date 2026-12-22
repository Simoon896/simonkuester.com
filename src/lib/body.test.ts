import { describe, expect, it } from 'vitest';
import { sections, sizeImages } from './body';

it('sections cuts before every h2 and keeps all of the text', () => {
  const html = '<p>Before</p>\n<h2 id="a">One &amp; <em>two</em></h2>\n<p>x</p><h3>small</h3>\n<h2 id="b">Three</h2><p>y</p>';
  const s = sections(html);
  expect(s.map((x) => x.heading)).toEqual([null, 'One &amp; two', 'Three']);
  expect(s.map((x) => x.html).join('')).toBe(html);
});

describe('sizeImages', () => {
  const sizeOf = (src: string) => (src === '/uploads/a%20b.jpg' ? { width: 1600, height: 1200 } : null);
  it('adds the size of an image it knows', () => {
    expect(sizeImages('<p><img src="/uploads/a%20b.jpg" alt="A > b"></p>', sizeOf)).toBe('<p><img src="/uploads/a%20b.jpg" alt="A > b" width="1600" height="1200" loading="lazy"></p>');
  });
  it('leaves other images alone, apart from loading them late', () => {
    expect(sizeImages('<img src="https://example.com/x.png" alt="">', sizeOf)).toBe('<img src="https://example.com/x.png" alt="" loading="lazy">');
  });
});
