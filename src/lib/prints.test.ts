import { describe, expect, it } from 'vitest';
import { byNewest, printFor } from './prints';

describe('printFor', () => {
  it('uses the drawn picture an entry names, even when it also has a cover', () => {
    const print = printFor({ print: 'fork', coverImage: '/uploads/a.png' });
    expect(print?.kind).toBe('fork');
    expect(print?.photo).toBeUndefined();
  });
  it('prints the cover of an entry that names nothing', () => {
    expect(printFor({ coverImage: '/uploads/a.jpg' })).toEqual({ kind: 'photo', photo: '/uploads/a.jpg', at: '0,0,1' });
  });
  it('prefers the photo chosen for printing, moved as asked', () => {
    expect(printFor({ print: 'photo', printPhoto: '/uploads/b.jpg', printShift: 0.09, coverImage: '/uploads/a.jpg' })).toEqual({ kind: 'photo', photo: '/uploads/b.jpg', at: '0,0.09,1' });
  });
  it('leaves the picture out when there is nothing to print', () => {
    expect(printFor({})).toBeNull();
    expect(printFor({ print: 'photo' })).toBeNull();
  });
});

it('byNewest goes by the last year, then the set order, then the title', () => {
  const p = (title: string, period: string, order = 1) => ({ title, period, order });
  const list = [p('B', '2026'), p('Old', '2024'), p('A', '2026'), p('First', '2026', 0), p('Running', '2025-2027')];
  expect(list.sort(byNewest).map((x) => x.title)).toEqual(['Running', 'First', 'A', 'B', 'Old']);
});
