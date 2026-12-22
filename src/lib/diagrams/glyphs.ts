// Small line icons for the case pictures, drawn on a 24-unit box centred on 0,0.
export const GLYPH = {
  user: '<circle cy="-4.2" r="4.2"/><path d="M-8.2 9.4c0-5.2 3.7-7.6 8.2-7.6s8.2 2.4 8.2 7.6"/>',
  app: '<rect x="-8" y="-8" width="16" height="16" rx="3.5"/><path d="M0-8v16M-8 0h16"/>',
  apps: '<rect x="-9.5" y="-4.5" width="14" height="14" rx="3.2"/><path d="M-4.5-9.5h11a3.2 3.2 0 0 1 3.2 3.2v11"/>',
  key: '<circle cx="-4.2" r="3.4"/><path d="M-.8 0h8.6M4.6 0v3.2M7.8 0v2.2"/>',
  log: '<path d="M-5-4h10M-5 0h10M-5 4h6"/>',
  setting: '<rect x="-9" y="-5" width="18" height="10" rx="5"/><circle cx="4" r="2.4"/>',
} as const;
export type Glyph = keyof typeof GLYPH;
