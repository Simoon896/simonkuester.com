// The picture for Case 1, part 1: Microsoft's legacy test tenant and its corporate
// tenant, the identities and apps Microsoft named, the Exchange role, the mailboxes and
// the logs. Drawn at build time as SVG, once laid out wide and once tall for phones.
//
// Every labelled thing is from Microsoft's own reports (see the part's sources). The
// layout is an illustration, not a map, and the counts of accounts, apps and mailboxes
// are not published, so the page says the numbers drawn mean nothing.
//
// The numbers in `since`, `until`, `born` and `found` are moments in the part's story,
// 1 to STEPS: the part's `moments` have to be in this order.

import { GLYPH, type Glyph } from './glyphs';

export const STEPS = 7;

type P = [number, number];
type Anchor = 'start' | 'middle' | 'end';
export interface Layout {
  tall: boolean; vb: P; up?: boolean;
  net: { title: P; sub: P; dots: P; anchor: Anchor };
  e1: P[];
  test: { rect: [number, number, number, number]; title: P; sub: P };
  users: { rect: [number, number, number, number]; label: P };
  apps: { rect: [number, number, number, number]; label: P };
  acct: P; app: P;
  others: { discs: P[]; text: P };
  prot: P[]; props: P[];
  e2: P[];
  bound: { at: P; rot: number; anchor: Anchor };
  corp: { rect: [number, number, number, number]; title: P; sub: P };
  entra: { rect: [number, number, number, number]; label: P };
  exch: { rect: [number, number, number, number]; label: P };
  newApps: P; newUser: P;
  staff: { discs: P[]; text: P };
  e3a: P[]; e3b: P[];
  access: { at: P; anchor: Anchor };
  consent: { pts: P[]; at: P; anchor: Anchor };
  e5: P[];
  grant: { at: P; anchor: Anchor; text: string };
  role: P; roleText: P;
  rows: { y: number[]; spine: number; label: number; glyph: number; step: number };
  logs: { title: P; nodes: P[]; links: P[][]; foundAt: P };
  /** phones only: the top edge of the part shown at the start and at each moment */
  windows?: number[];
}

export const WIDE: Layout = {
  tall: false, vb: [960, 456], up: true,
  net: { title: [46, 216], sub: [46, 232], dots: [46, 172], anchor: 'middle' },
  e1: [[76, 172], [152, 172]],
  test: { rect: [104, 10, 272, 374], title: [120, 36], sub: [120, 53] },
  users: { rect: [116, 68, 120, 306], label: [128, 89] },
  apps: { rect: [244, 68, 120, 306], label: [256, 89] },
  acct: [176, 172], app: [304, 172],
  others: { discs: [[134, 252], [150, 252], [166, 252]], text: [179, 256] },
  prot: [[128, 298], [128, 336]], props: [[256, 298], [256, 336]],
  e2: [[198, 172], [280, 172]],
  bound: { at: [402, 290], rot: -90, anchor: 'middle' },
  corp: { rect: [420, 10, 540, 374], title: [436, 36], sub: [436, 53] },
  entra: { rect: [432, 68, 200, 306], label: [444, 89] },
  exch: { rect: [640, 68, 308, 306], label: [652, 89] },
  newApps: [500, 172], newUser: [500, 276],
  staff: { discs: [[450, 360], [466, 360], [482, 360]], text: [495, 364] },
  e3a: [[326, 172], [432, 172]], e3b: [[432, 172], [476, 172]],
  access: { at: [379, 194], anchor: 'middle' },
  consent: { pts: [[500, 254], [500, 197]], at: [513, 231], anchor: 'start' },
  e5: [[522, 172], [650, 172]],
  grant: { at: [587, 194], anchor: 'middle', text: 'granted by old app' },
  role: [668, 172], roleText: [692, 168],
  rows: { y: [234, 270, 306, 342], spine: 668, label: 684, glyph: 806, step: 22 },
  logs: { title: [8, 428], nodes: [[176, 424], [500, 424], [780, 424]], links: [[[176, 384], [176, 408]], [[500, 384], [500, 408]], [[780, 384], [780, 408]]], foundAt: [802, 445] },
};

export const TALL: Layout = {
  tall: true, vb: [400, 1110],
  net: { title: [12, 30], sub: [12, 47], dots: [292, 34], anchor: 'start' },
  e1: [[292, 58], [292, 198]],
  test: { rect: [8, 76, 384, 356], title: [24, 104], sub: [24, 122] },
  apps: { rect: [20, 138, 176, 282], label: [32, 160] },
  users: { rect: [204, 138, 176, 282], label: [216, 160] },
  acct: [292, 222], app: [108, 222],
  others: { discs: [[240, 322], [258, 322], [276, 322]], text: [290, 326] },
  prot: [[216, 358], [216, 392]], props: [[32, 358], [32, 392]],
  e2: [[270, 222], [132, 222]],
  bound: { at: [384, 449], rot: 0, anchor: 'end' },
  corp: { rect: [8, 456, 384, 496], title: [60, 484], sub: [60, 502] },
  entra: { rect: [20, 518, 360, 190], label: [60, 540] },
  exch: { rect: [20, 716, 360, 224], label: [60, 738] },
  newApps: [120, 592], newUser: [286, 592],
  staff: { discs: [[64, 694], [82, 694], [100, 694]], text: [114, 698] },
  e3a: [[86, 222], [40, 222], [40, 518]], e3b: [[40, 518], [40, 592], [96, 592]],
  access: { at: [52, 449], anchor: 'start' },
  consent: { pts: [[264, 592], [144, 592]], at: [203, 582], anchor: 'middle' },
  e5: [[203, 592], [203, 754]],
  grant: { at: [215, 736], anchor: 'start', text: 'granted by the old app' },
  role: [203, 772], roleText: [227, 768],
  rows: { y: [826, 858, 890, 922], spine: 203, label: 60, glyph: 216, step: 26 },
  logs: { title: [12, 984], nodes: [[30, 1012], [30, 1048], [30, 1084]], links: [], foundAt: [148, 1088.5] },
  // every window is 400 by 450
  windows: [0, 0, 0, 130, 430, 500, 500, 660],
};


interface M { since?: number; until?: number; born?: number; found?: number }
const marks = (o: M = {}) =>
  (['since', 'until', 'born', 'found'] as const).filter((k) => o[k]).map((k) => `data-${k}="${o[k]}"`).join(' ');
const path = (pts: P[]) => 'M' + pts.map((p) => p.join(' ')).join('L');
const text = (cls: string, [x, y]: P, s: string, extra = '') => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;
const rect = (cls: string, [x, y, w, h]: number[], rx: number) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;

function edge(pts: P[], o: M & { standing?: boolean; head?: boolean } = {}) {
  const [a, b] = pts.slice(-2);
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const head = o.head === false ? '' : `<path class="head" d="M1 0l-9-4.6v9.2z" transform="translate(${b[0]} ${b[1]}) rotate(${ang.toFixed(1)})"/>`;
  return `<g class="edge${o.standing ? ' standing' : ''}" ${marks(o)}><path class="hl" pathLength="1" d="${path(pts)}"/><path class="line" d="${path(pts)}"/>${head}</g>`;
}
// a word or two that gets a flat highlight behind it when it's the weak spot.
// The highlight is sized to the words by the page's script.
function chip([x, y]: P, s: string, o: M & { late?: boolean; mono?: boolean; anchor?: Anchor } = {}) {
  return `<g class="chip${o.late ? ' late' : ''}${o.mono ? ' mono' : ''}" ${marks(o)}><rect rx="5"/><text x="${x}" y="${y}" text-anchor="${o.anchor ?? 'middle'}">${s}</text></g>`;
}
function node([x, y]: P, glyph: Glyph, o: M & { r?: number; name?: string; attr?: string; up?: boolean } = {}) {
  const r = o.r ?? 22;
  let out = `<g class="node" ${marks(o)} transform="translate(${x} ${y})"><g class="pop"><circle class="disc" r="${r}"/><g class="glyph">${GLYPH[glyph]}</g></g></g>`;
  const [ny, ay] = o.up ? [y - r - 25, y - r - 8] : [y + r + 20, y + r + 37];
  if (o.name) out += text('t-name', [x, ny], o.name, `text-anchor="middle" ${marks({ born: o.born })}`);
  if (o.attr) out += text('t-attr', [x, ay], o.attr, `text-anchor="middle" ${marks({ born: o.born })}`);
  return out;
}
const small = ([x, y]: P) => `<g class="mini" transform="translate(${x} ${y})"><circle r="6"/></g>`;

export function drawDiagram(C: Layout, label = 'Diagram: a legacy test tenant and Microsoft’s corporate tenant, with the logs underneath.'): string {
  const R = C.rows;
  let s = '';
  // the internet, outside both tenants
  s += text('t-title', C.net.title, 'Internet', `text-anchor="${C.net.anchor}"`) + text('t-sub', C.net.sub, 'home addresses', `text-anchor="${C.net.anchor}"`);
  const [nx, ny] = C.net.dots;
  for (const [dx, dy] of [[-22, -14], [-6, -22], [12, -12], [-16, 4], [2, -2], [20, 6], [-4, 16]]) s += `<circle class="netdot" data-since="1" cx="${nx + dx}" cy="${ny + dy}" r="3"/>`;

  // the legacy test tenant
  s += rect('panel', C.test.rect, 18) + text('t-title', C.test.title, 'Legacy test tenant') + text('t-sub', C.test.sub, 'Non-production');
  s += rect('area', C.users.rect, 12) + text('t-area', C.users.label, 'Users');
  s += rect('area', C.apps.rect, 12) + text('t-area', C.apps.label, 'App registrations');
  s += C.others.discs.map(small).join('') + text('t-small', C.others.text, '+ others');
  ([['Volume lockout', 'not tripped'], ['Address lists', 'no help']] as const).forEach(([a, b], i) => {
    const [x, y] = C.prot[i];
    s += text('t-small', [x, y], a) + text('t-state', [x, y + 16], b, 'data-since="2"');
  });
  ([['Reaches', 'corporate tenant', 3], ['Owner', 'not published', 0]] as const).forEach(([a, b, since], i) => {
    const [x, y] = C.props[i];
    s += text('t-small', [x, y], a) + text('t-state', [x, y + 16], b, marks({ since }));
  });

  // the corporate tenant
  s += rect('panel', C.corp.rect, 18) + text('t-title', C.corp.title, 'Microsoft corporate tenant') + text('t-sub', C.corp.sub, 'Production');
  s += rect('area', C.entra.rect, 12) + text('t-area', C.entra.label, 'Entra ID');
  s += rect('area', C.exch.rect, 12) + text('t-area', C.exch.label, 'Exchange Online');
  s += C.staff.discs.map(small).join('') + text('t-small', C.staff.text, 'staff accounts');
  s += text('t-small', C.bound.at, 'tenant boundary', `text-anchor="${C.bound.anchor}" ${C.bound.rot ? `transform="rotate(${C.bound.rot} ${C.bound.at[0]} ${C.bound.at[1]})"` : ''}`);

  // the logs. Microsoft found it in Exchange Web Services activity and its audit logs.
  s += text('t-title', C.logs.title, 'Logs');
  C.logs.links.forEach((l) => { s += `<path class="link" d="${path(l)}"/>`; });
  ([['Sign-in logs', 0], ['Audit logs', 7], ['EWS activity', 7]] as const).forEach(([name, found], i) => {
    const [x, y] = C.logs.nodes[i];
    s += `<g class="log" ${marks({ found })} transform="translate(${x} ${y})"><circle class="disc" r="14"/><g class="glyph">${GLYPH.log}</g></g>`;
    s += text('t-name', [x + 22, y + 4.5], name);
  });
  s += text('t-found', C.logs.foundAt, 'found here, 12 January 2024', 'data-found="7"');

  // the lines between things. Access that was already there is dashed from the start.
  s += edge(C.e1, { since: 1 });
  s += edge(C.e2, { since: 3 });
  s += edge(C.e3a, { since: 3, standing: true, head: false });
  s += edge(C.e3b, { since: 4, born: 4 });
  s += edge(C.consent.pts, { since: 4, born: 4 });
  s += edge(C.e5, { since: 5, born: 5 });
  const spine: P[] = [[R.spine, C.role[1] + 16], [R.spine, R.y[3]]];
  s += `<g class="edge" data-since="6" data-until="7" data-born="6"><path class="hl" pathLength="1" d="${path(spine)}"/><path class="line" d="${path(spine)}${R.y.map((y) => `M${R.spine} ${y}h8`).join('')}"/></g>`;
  s += chip(C.access.at, 'elevated access', { since: 3, late: true, anchor: C.access.anchor });
  s += chip(C.consent.at, 'consent', { since: 4, born: 4, late: true, anchor: C.consent.anchor });
  s += chip(C.grant.at, C.grant.text, { since: 5, born: 5, late: true, anchor: C.grant.anchor });

  // identities and apps
  s += node(C.acct, 'user', { since: 1, name: 'Test account', up: C.up });
  s += chip([C.acct[0], C.acct[1] + (C.up ? -30 : 59)], 'MFA: off', { since: 1 });
  s += node(C.app, 'app', { since: 3, name: 'Legacy test app', attr: 'OAuth application', up: C.up });
  s += node(C.newApps, 'apps', { since: 4, born: 4, name: 'New OAuth apps', attr: 'number unknown', up: C.up });
  s += node(C.newUser, 'user', { since: 4, born: 4, name: 'New user account', attr: 'approved the apps' });
  s += node(C.role, 'key', { since: 5, born: 5, r: 16 });
  s += chip(C.roleText, 'full_access_as_app', { since: 5, born: 5, mono: true, anchor: 'start' });
  s += text('t-attr', [C.roleText[0], C.roleText[1] + 17], 'allows mailbox access', marks({ born: 5 }));

  // mailboxes, by the kinds of staff Microsoft named. Which ones light up is made up:
  // no count is published.
  const opened = [[1, 4], [2], [0, 5], [3]];
  ['Senior leadership', 'Cybersecurity', 'Legal', 'Other functions'].forEach((name, r) => {
    s += text('t-row', [R.label, R.y[r] + 4.5], name);
    for (let i = 0; i < 6; i++) {
      const hit = opened[r].includes(i);
      const delay = hit ? ` style="--d:${250 + (r * 2 + opened[r].indexOf(i)) * 90}ms"` : '';
      s += `<g class="mbox" ${hit ? 'data-since="6" data-until="7"' : ''}${delay} transform="translate(${R.glyph + i * R.step} ${R.y[r] - 6})"><rect width="16" height="11" rx="2.2"/><path d="M1.6 2.2 8 6.6l6.4-4.4"/></g>`;
    }
  });

  return `<svg class="arch${C.tall ? ' is-tall' : ''}" viewBox="0 0 ${C.vb[0]} ${C.vb[1]}" role="img" aria-label="${label}">${s}</svg>`;
}
