// Which ink-dot picture goes with a project or a post, and how it stands in its box: a tile
// on the Work wall, the wide cover of a post, or the whole first screen of a project. src/scripts/print.js draws them.

export const PRINTS = ['fork', 'links', 'targets', 'photo'] as const;
export type PrintKind = (typeof PRINTS)[number];

interface Fields { print?: PrintKind; printPhoto?: string; printShift?: number; coverImage?: string }
export interface Print { kind: PrintKind | 'broken'; photo?: string; at: string; atNarrow?: string; edges?: string; edgesNarrow?: string }
export type Place = 'tile' | 'cover' | 'screen';

type Pose = Omit<Print, 'kind' | 'photo'>;
/** x, y and size, on a wide and on a narrow screen; edges are where the dots fade out (see print.js). */
const POSE: Record<Place, Record<Exclude<PrintKind, 'photo'>, Pose>> = {
  tile: {
    fork: { at: '0.02,-0.02,0.56', atNarrow: '0.02,-0.02,0.48' },
    links: { at: '0,0.02,0.54', atNarrow: '0,0.02,0.465' },
    targets: { at: '-0.01,0.03,0.50', atNarrow: '-0.01,0.03,0.43' },
  },
  cover: {
    fork: { at: '0.02,-0.02,0.56', atNarrow: '0.02,-0.02,0.50' },
    links: { at: '0,0.02,0.54', atNarrow: '0,0.02,0.48' },
    targets: { at: '-0.02,0.01,0.55', atNarrow: '0.04,0,0.50' },
  },
  screen: {
    fork: { at: '0.20,-0.005,0.445', atNarrow: '0.04,0.075,0.245', edges: '0,170,0,120', edgesNarrow: '0,215,0,120' },
    links: { at: '0.225,0.02,0.50', atNarrow: '0.06,0.085,0.265', edges: '0,0,0,60', edgesNarrow: '0,0,0,60' },
    targets: { at: '0.225,0.02,0.44', atNarrow: '0.05,0.085,0.25', edges: '0,0,0,60', edgesNarrow: '0,0,0,60' },
  },
};

/** The 404's picture: the chain links, come apart. Not offered for projects and posts. */
export const BROKEN: Print = { kind: 'broken', at: '0.20,0.03,0.40', atNarrow: '0.01,0.085,0.195', edges: '0,0,0,60', edgesNarrow: '0,0,0,60' };

/** The entry's picture, or null when it has neither a chosen one nor a photo. */
export function printFor({ print, printPhoto, printShift = 0, coverImage }: Fields, place: Place = 'tile'): Print | null {
  if (print && print !== 'photo') return { kind: print, ...POSE[place][print] };
  const photo = printPhoto ?? coverImage;
  return photo ? { kind: 'photo', photo, at: `0,${printShift},1` } : null;
}

/** Newest first by the last year named in the period, then by the order set in the content. */
export function byNewest(a: { period: string; order: number; title: string }, b: { period: string; order: number; title: string }): number {
  const year = (p: string) => Math.max(0, ...(p.match(/\d{4}/g) ?? []).map(Number));
  return year(b.period) - year(a.period) || a.order - b.order || a.title.localeCompare(b.title);
}

/** The entry after this one in a list, going round to the first; null when it's the only one. */
export function nextAfter<T extends { id: string }>(list: T[], id: string): T | null {
  const i = list.findIndex((e) => e.id === id);
  return i < 0 || list.length < 2 ? null : list[(i + 1) % list.length];
}
