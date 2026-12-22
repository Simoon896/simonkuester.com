// The rules behind a case's story: a picture you step through, moment by moment.
// Pure functions, so they can be tested and shared with the page's small script.

/** When a thing in the picture is part of the story: lit from `since`, out again from
 * `until`, not drawn at all before `born`, and marked as where it was found from `found`. */
export interface Marks { since?: number; until?: number; born?: number; found?: number }

export function elementState(m: Marks, step: number) {
  const since = m.since ?? 0;
  const on = since > 0 && since <= step && step < (m.until ?? Infinity);
  return {
    on,
    now: on && since === step,
    unborn: (m.born ?? 0) > step,
    found: m.found !== undefined && step >= m.found,
  };
}

/** Where a press takes you: next (back to the start after the last moment), back, or a moment. */
export function stepAfter(go: 'next' | 'back' | number, step: number, total: number): number {
  if (go === 'next') return step >= total ? 0 : step + 1;
  const to = go === 'back' ? step - 1 : go;
  return Math.max(0, Math.min(total, to));
}

export const nextLabel = (step: number, total: number): string =>
  step === 0 ? 'Start' : step >= total ? 'Start over' : 'Next';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Plain text from the content files, with `backticks` shown as code. Nothing else is markup. */
export const codeSpans = (s: string): string =>
  escape(s).replace(/`([^`]+)`/g, '<code>$1</code>');

/** Every moment has to say where it comes from, using a source the part lists. */
export function missingSources(moments: { sources: string[] }[], sources: { key: string }[]): string[] {
  const known = new Set(sources.map((s) => s.key));
  const out: string[] = [];
  moments.forEach((m, i) => {
    if (m.sources.length === 0) out.push(`(moment ${i + 1} has no source)`);
    for (const k of m.sources) if (!known.has(k) && !out.includes(k)) out.push(k);
  });
  return out;
}

/** A part's address within its case. Part files start with the case's name so they stay
 * unique across cases (every case has a "What happened"); the address leaves it off. */
export const partSlug = (c: { id: string }, part: { id: string }): string =>
  part.id.startsWith(`${c.id}-`) ? part.id.slice(c.id.length + 1) : part.id;
