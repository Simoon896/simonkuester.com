import { describe, expect, it } from 'vitest';
import { publicImageSize } from './image-size';

describe('publicImageSize', () => {
  it('reads PNG dimensions from files in public/', () => {
    expect(publicImageSize('/uploads/project-1.png')).toEqual({ width: 905, height: 771 });
    expect(publicImageSize('/uploads/strongdm logo.png')).toEqual({ width: 804, height: 217 });
  });

  it('reads JPEG dimensions', () => {
    expect(publicImageSize('/uploads/identity-week-2026/argus-booth.jpg')).toEqual({ width: 1600, height: 1200 });
  });

  it('returns null for a missing file', () => {
    expect(publicImageSize('/uploads/missing.png')).toBeNull();
  });

  it('returns null for a format it does not read', () => {
    expect(publicImageSize('/favicon.svg')).toBeNull();
  });
});
