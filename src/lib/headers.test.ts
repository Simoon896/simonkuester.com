import { describe, expect, it } from 'vitest';
import { headers, inlineScripts, policy } from './headers.mjs';

const COUNTER = 'https://static.cloudflareinsights.com/beacon.min.js/';

describe('security headers', () => {
  it('hashes inline scripts once each, and leaves files and data alone', () => {
    const page = '<script>alert(1)</script><script src="/a.js"></script><script type="application/ld+json">{}</script>';
    expect(inlineScripts([page, page])).toEqual(["'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"]);
  });

  it('allows no other inline scripts, and nothing from other sites but the visitor counter', () => {
    const scripts = policy(["'sha256-x'"]).split('; ').find((d) => d.startsWith('script-src'));
    expect(scripts).toBe(`script-src 'self' ${COUNTER} 'sha256-x'`);
    expect(policy([]).replace(COUNTER, '')).not.toMatch(/https?:|\*/);
  });

  it('writes the detach lines the way Cloudflare needs them', () => {
    const text = headers([]);
    expect(text).toContain('/admin/*\n  ! Content-Security-Policy\n');
    expect(text).not.toMatch(/![^ ]/); // "!Header" without the space fails the deploy
  });
});
