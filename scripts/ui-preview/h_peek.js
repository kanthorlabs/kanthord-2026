const fs = require('fs');
const H = require('./h_core.js');
const cp = require('child_process');
const nav = require('./lens/h_nav.js');
const imports = [];
const origExpand = H.expandImport;
H.expandImport = function (node, scope, opts) {
  const e = origExpand.call(H, node, scope, opts);
  if (e) imports.push({ name: e.name, props: e.props });
  return e;
};
const dir = process.env.KD_DIR || require('path').join(__dirname, '.') + '/kd-ui/project/';

let queue = [];
let now = 0;
global.setTimeout = (fn, ms) => { const t = { fn, at: now + (ms || 0), live: true }; queue.push(t); return t; };
global.clearTimeout = (t) => { if (t) t.live = false; };
const advance = (ms) => {
  const end = now + ms;
  for (let guard = 0; guard < 100; guard++) {
    const due = queue.filter((t) => t.live && t.at <= end).sort((a, b) => a.at - b.at)[0];
    if (!due) break;
    now = Math.max(now, due.at);
    due.live = false;
    due.fn();
  }
  now = end;
};

const log = [];
const listeners = { keydown: [], pointerdown: [] };
const rootFor = (sel) => ({ contains: (n) => !!(n && n.inside && (n.of === undefined || sel.includes('"' + n.of + '"'))) });
global.document = {
  activeElement: null,
  addEventListener: (type, fn) => listeners[type].push(fn),
  removeEventListener: (type, fn) => { listeners[type] = listeners[type].filter((f) => f !== fn); },
  getElementById: (id) => ({ focus: () => log.push('focus ' + id), scrollIntoView: (o) => log.push('scroll ' + id + ' ' + o.block) }),
  querySelector: (sel) => rootFor(sel)
};
const fire = (type, e) => listeners[type].slice().forEach((fn) => fn(e));

let passes = 0;
let fails = 0;
let xfails = 0;
const check = (id, ok, why) => { if (ok) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '-', why || ''); } };
const xcheck = (id, ok, why) => { if (ok) { fails++; console.log('FAIL', id, '- expected to fail, now passes: remove the mark'); } else { xfails++; console.log('XFAIL', id, '-', why || ''); } };
const mk = (props, keep) => {
  if (!keep) {
    queue = [];
    now = 0;
    log.length = 0;
    listeners.keydown = [];
    listeners.pointerdown = [];
  }
  const l = H.load('NodeGrid.dc.html');
  const c = new l.C({ uid: 'g', ...props });
  c.__nav = { tree: H.parse(l.tpl) };
  c.componentDidMount();
  return c;
};
const dom = (c) => nav.dom(c);
const fnd = (n, pred) => nav.all(n, pred).map((x) => x.node);
const g = (c) => c.renderVals().g;
const mouse = { pointerType: 'mouse' };
const cell = (c, i) => g(c).cells[i];
const peekName = (c) => { const r = dom(c); const h = fnd(r, (n) => n.tag === 'h4')[0]; return h ? nav.text(h) : null; };
const isOpen = (c) => g(c).isOpen;
const spy = (o) => { const e = { ...o, called: [] }; e.preventDefault = () => e.called.push('preventDefault'); e.stopPropagation = () => e.called.push('stopPropagation'); return e; };

(() => {
  imports.length = 0;
  const c = mk({});
  const r = dom(c);
  const groups = fnd(r, (n) => n.attrs.role === 'group' && /^8 nodes in plan order:/.test(n.attrs['aria-label'] || ''));
  const buttons = fnd(r, (n) => n.tag === 'button');
  check('P1a one group, 8 buttons', groups.length === 1 && buttons.length === 8, groups.length + ' groups ' + buttons.length + ' buttons');
  check('P1b cell 6 label', buttons[6].attrs['aria-label'] === '7 Add recovery codes · Blocked', buttons[6].attrs['aria-label']);
  check('P1c closed attrs', buttons.every((b) => b.attrs.type === 'button' && b.attrs['aria-expanded'] === 'false' && !('aria-controls' in b.attrs) && !('aria-haspopup' in b.attrs) && !('title' in b.attrs)), 'attrs');
  check('P1d one tab stop', buttons.filter((b) => b.attrs.tabindex === '0').length === 1 && buttons[0].attrs.tabindex === '0', 'tabindex');
  check('P1e no empty id, no peek id', fnd(r, (n) => n.attrs.id === '').length === 0 && fnd(r, (n) => n.attrs.id === 'g-peek').length === 0, 'ids');
  const icons = fnd(r, (n) => 'data-status-icon' in n.attrs);
  check('P2 decorative glyphs', icons.length === 8 && icons.every((n) => fnd(n, (x) => x.attrs.role === 'img' || 'aria-label' in x.attrs || 'title' in x.attrs).length === 0 && nav.text(n) === ''), icons.length + ' icons');
  const cellImports = imports.filter((x) => x.name === 'StatusIcon').map((x) => x.props.status);
  const want = g(c).cells.map((x, i) => ({ state: ['Completed', 'Completed', 'Blocked', 'Pending', 'Completed', 'Executing', 'Blocked', 'External.Requested'][i], size: 16, decorative: true }));
  check('P2c import status objects', JSON.stringify(cellImports) === JSON.stringify(want), JSON.stringify(cellImports));
  check('P2b cell style', /background:#fff/.test(g(c).cells[0].style) && /border:1px solid #d9ded9/.test(g(c).cells[0].style), g(c).cells[0].style);
})();

(() => {
  const c = mk({});
  cell(c, 6).onEnter(mouse);
  advance(499);
  check('P3a no peek at 499', !isOpen(c), 'open');
  advance(1);
  const r = dom(c);
  const peek = fnd(r, (n) => n.attrs.id === 'g-peek')[0];
  const btn = fnd(r, (n) => n.tag === 'button')[6];
  check('P3b peek at 500', !!peek && peek.attrs.role === 'group' && peek.attrs.tabindex === '-1' && btn.attrs['aria-expanded'] === 'true' && btn.attrs['aria-controls'] === 'g-peek' && log.length === 0, 'peek ' + !!peek + ' log ' + log.join('|'));
})();

(() => {
  const c = mk({});
  cell(c, 6).onEnter({ pointerType: 'touch' });
  advance(1000);
  check('P4 touch opens nothing', !isOpen(c), 'open');
})();

(() => {
  const c = mk({});
  cell(c, 6).onEnter(mouse); advance(500);
  cell(c, 6).onLeave(mouse); advance(199);
  const a = isOpen(c);
  g(c).peek.onEnter(mouse); advance(1000);
  const b = isOpen(c);
  g(c).peek.onLeave(mouse); advance(200);
  check('P5 grace', a && b && !isOpen(c), a + ' ' + b + ' ' + isOpen(c));
})();

(() => {
  const c = mk({});
  cell(c, 6).onEnter(mouse); advance(500);
  cell(c, 6).onLeave(mouse);
  cell(c, 7).onEnter(mouse); advance(0);
  check('P6 move with no delay', peekName(c) === 'Add password reset', peekName(c));
})();

(() => {
  const c = mk({});
  cell(c, 3).onEnter(mouse);
  cell(c, 2).onClick();
  advance(1000);
  const a = peekName(c) === 'Backfill credential ids' && cell(c, 2).tab === '0' && log.includes('scroll g-peek nearest');
  cell(c, 2).onLeave(mouse); cell(c, 5).onEnter(mouse); advance(1000);
  check('P7 pin and scroll', a && peekName(c) === 'Backfill credential ids', 'a ' + a + ' ' + peekName(c));
  const n = log.length;
  cell(c, 2).onClick();
  const closed = !isOpen(c) && log.length === n;
  cell(c, 2).onClick(); cell(c, 4).onClick();
  check('P8 toggle and move', closed && peekName(c) === 'Passkey registration API' && cell(c, 2).expanded === 'false', 'closed ' + closed + ' ' + peekName(c));
})();

(() => {
  const c = mk({});
  const e1 = spy({ key: 'ArrowRight' });
  cell(c, 0).onKey(e1); advance(0);
  const a = cell(c, 1).tab === '0' && log[log.length - 1] === 'focus g-cell-1' && e1.called.includes('preventDefault');
  cell(c, 1).onKey(spy({ key: 'End' })); advance(0);
  const b = log[log.length - 1] === 'focus g-cell-7';
  cell(c, 7).onKey(spy({ key: 'Home' })); advance(0);
  const d = log[log.length - 1] === 'focus g-cell-0';
  cell(c, 0).onKey(spy({ key: 'ArrowLeft' })); advance(0);
  const e = log[log.length - 1] === 'focus g-cell-0';
  const other = spy({ key: 'a' });
  cell(c, 0).onKey(other);
  check('P9 keys', a && b && d && e && other.called.length === 0, [a, b, d, e, other.called.length].join(' '));
  const sbl = H.load('StatusBlock.dc.html');
  const sampleGrid = new sbl.C({ sample: 'states', uid: 'sb' }).renderVals().c.grid;
  const big = mk({ grid: sampleGrid, uid: 'sb' });
  cell(big, 1).onKey(spy({ key: 'ArrowDown' })); advance(0);
  check('P9b arrow down moves one row', sampleGrid.nodes.length === 28 && log[log.length - 1] === 'focus sb-cell-15', log[log.length - 1]);
})();

(() => {
  const c = mk({});
  cell(c, 1).onClick();
  cell(c, 1).onKey(spy({ key: 'ArrowRight' })); advance(0);
  const a = peekName(c) === 'Backfill credential ids' && log.includes('scroll g-peek nearest');
  c.close();
  cell(c, 4).onEnter(mouse); advance(500);
  cell(c, 4).onKey(spy({ key: 'ArrowRight' }));
  check('P10 keys and the peek', a && !isOpen(c), 'a ' + a + ' open ' + isOpen(c));
})();

(() => {
  const c = mk({});
  cell(c, 4).onClick();
  const e = spy({ key: 'Escape' });
  g(c).onKey(e);
  check('P11a escape in root', !isOpen(c) && log[log.length - 1] === 'focus g-cell-4' && e.called.includes('stopPropagation'), log.join('|'));
  c.close();
  cell(c, 4).onEnter(mouse); advance(500);
  const n = log.length;
  document.activeElement = { inside: false };
  fire('keydown', { key: 'Escape' });
  check('P11b document escape closes hover peek', !isOpen(c) && log.length === n, 'open ' + isOpen(c));
  cell(c, 4).onClick();
  fire('keydown', { key: 'Escape' });
  check('P11c document escape keeps pinned peek', isOpen(c), 'open');
})();

(() => {
  const c = mk({});
  cell(c, 4).onClick();
  g(c).onBlur({ relatedTarget: null });
  const a = isOpen(c);
  g(c).onBlur({ relatedTarget: { inside: true } });
  const b = isOpen(c);
  g(c).onBlur({ relatedTarget: { inside: false } });
  check('P12 blur', a && b && !isOpen(c), a + ' ' + b + ' ' + isOpen(c));
})();

(() => {
  const c = mk({});
  cell(c, 4).onEnter(mouse); advance(500);
  g(c).peek.onFocus();
  g(c).peek.onLeave(mouse); advance(1000);
  check('P13 focus pins', isOpen(c), 'closed');
})();

(() => {
  const c = mk({ uid: 'a' });
  const d = mk({ uid: 'b' }, true);
  cell(c, 4).onClick();
  fire('pointerdown', { target: { inside: false } });
  const a = !isOpen(c);
  cell(c, 4).onClick();
  fire('pointerdown', { target: { inside: true, of: 'a' } });
  const b = isOpen(c);
  cell(c, 1).onClick();
  cell(d, 1).onClick();
  fire('pointerdown', { target: { inside: true, of: 'b' } });
  check('P14 pointerdown outside and in another grid', a && b && !isOpen(c) && isOpen(d), [a, b, isOpen(c), isOpen(d)].join(' '));
})();

(() => {
  const c = mk({});
  const rows = (i) => { cell(c, i).onClick(); const r = dom(c); const dl = fnd(r, (n) => n.tag === 'dl')[0]; const out = fnd(dl, (n) => n.tag === 'div' && n.kids.some((k) => k.tag === 'dt')).map((d) => nav.text(fnd(d, (n) => n.tag === 'dt')[0]) + '=' + nav.text(fnd(d, (n) => n.tag === 'dd')[0])); cell(c, i).onClick(); return { out, r }; };
  const six = rows(6);
  check('P15a cell 6 rows', six.out.join('|') === 'State=Blocked|Intent=implement|Feature=Acme Platform › Passkey sign-in|Attempt=1|Depends on=1 of 1 completed|Repository=api-repo', six.out.join('|'));
  const seven = rows(7);
  check('P15b cell 7 rows', /Attempt=1\|Depends on=None/.test(seven.out.join('|')), seven.out.join('|'));
  const three = rows(3);
  check('P15c cell 3 rows', !/Attempt=/.test(three.out.join('|')) && /Depends on=1 of 2 completed/.test(three.out.join('|')), three.out.join('|'));
  const states = ['Completed', 'Completed', 'Blocked', 'Pending', 'Completed', 'Executing', 'Blocked', 'External.Requested'];
  const colorsOf = (n) => [...(n.attrs.style || '').matchAll(/(?<![-\w])color:(#[0-9a-fA-F]{3,6})/g)].map((m) => m[1].toLowerCase()).concat(...n.kids.map((k) => (k.text === undefined ? colorsOf(k) : [])));
  states.forEach((state, i) => {
    cell(c, i).onClick();
    imports.length = 0;
    const r = dom(c);
    const peek = fnd(r, (n) => n.attrs.id === 'g-peek')[0];
    const stateImports = imports.filter((x) => x.name === 'StatusIcon' && !x.props.status.decorative).map((x) => x.props.status);
    const band = fnd(r, (n) => n.attrs['data-acts'] === 'popover')[0];
    const stateDd = fnd(peek, (n) => n.tag === 'div' && n.kids.some((k) => k.tag === 'dt' && nav.text(k) === 'State'))[0];
    const icon = fnd(stateDd, (n) => 'data-status-icon' in n.attrs)[0];
    const colors = colorsOf(peek);
    const link = fnd(r, (n) => n.tag === 'a')[0];
    check('P15d peek ' + i, !!peek && !!band && !/justify-content/.test(band.attrs.style) && peek.attrs['aria-labelledby'] === 'g-peek-title' && fnd(r, (n) => n.tag === 'h4' && n.attrs.id === 'g-peek-title').length === 1 && JSON.stringify(stateImports) === JSON.stringify([{ state, labeled: true, size: 12 }]) && !!icon && icon.attrs['data-status-icon'] === state && nav.text(icon) === state && colors.length > 0 && colors.every((x) => ['#1d2421', '#fff'].includes(x)) && !!link && link.attrs['data-nav'] === 'chat' && nav.text(link) === 'Open in Passkey sign-in' && link.attrs['data-board'] === 'MissionChat.dc.html', JSON.stringify(stateImports) + ' ' + colors.join(','));
    cell(c, i).onClick();
  });
  const colors = [...fs.readFileSync(dir + 'NodeGrid.dc.html', 'utf8').matchAll(/(?<![-\w])color:(#[0-9a-fA-F]{3,6})/g)].map((m) => m[1].toLowerCase());
  check('P15e text colors in the file', colors.every((x) => ['#1d2421', '#fff'].includes(x)), [...new Set(colors)].join(','));
})();

(() => {
  const c = mk({});
  const counts = { k: listeners.keydown.length, p: listeners.pointerdown.length };
  cell(c, 1).onEnter(mouse);
  c.componentWillUnmount();
  check('P19 lifecycle', counts.k === 1 && counts.p === 1 && listeners.keydown.length === 0 && listeners.pointerdown.length === 0 && queue.filter((t) => t.live).length === 0, JSON.stringify(counts) + ' live ' + queue.filter((t) => t.live).length);
})();

(() => {
  const sb = fs.readFileSync(dir + 'StatusBlock.dc.html', 'utf8');
  const sg = fs.readFileSync(dir + 'StatusGroup.dc.html', 'utf8');
  const sec = (src, re) => (src.match(re) || [''])[0];
  const a = sec(sb, /<section id="\{\{ c\.domId \}\}"[^>]*>\n<div style="padding:12px 16px 6px;display:flex;flex-wrap:wrap;justify-content:space-between/);
  const states = sb.slice(sb.indexOf('<sc-if value="{{ c.isStates }}"'));
  const first = states.slice(0, states.indexOf('>', states.indexOf('<section')) + 1);
  const second = sec(sg, /<section aria-label="\{\{ group\.aria \}\}"[^>]*>/);
  check('P20 no clip', !!first && !/overflow:hidden/.test(first) && !!second && !/overflow:hidden/.test(second) && !!a, first + ' | ' + second);
})();


const MODEL_STATES = ['Completed', 'Executing', 'Available', 'Pending', 'Waiting', 'Evaluating', 'Blocked', 'Paused', 'Discarded', 'External.Requested', 'External.Success', 'External.Failed'];
const NODE_KEYS = ['name', 'state', 'intent', 'feature', 'attempt', 'deps', 'repos', 'open'];
const statesComps = (v) => {
  const out = [];
  const seen = new Set();
  const walk = (x, depth) => {
    if (!x || typeof x !== 'object' || typeof x === 'function' || depth > 9 || seen.has(x)) return;
    seen.add(x);
    if (!Array.isArray(x) && x.isStates === true && x.hasNodes) out.push(x);
    Object.keys(x).forEach((k) => { if (typeof x[k] === 'object') walk(x[k], depth + 1); });
  };
  walk(v, 0);
  return out;
};
const boardComps = (file, prep) => {
  const c = nav.mount(file, '');
  if (prep) prep(c);
  return statesComps(c.renderVals());
};
const slashComps = () => {
  const out = [];
  const probe = nav.mount('SlashStatus.dc.html', '');
  probe.scenarioList.forEach((o) => ['daily', 'feature', 'project'].forEach((chat) => {
    const c = nav.mount('SlashStatus.dc.html', '');
    c.pick(o.key);
    if (chat !== 'daily') c.setChat(chat);
    statesComps(c.renderVals()).forEach((comp) => out.push({ comp, chat, scenario: o.key }));
  }));
  return out;
};
const peekLink = (grid, uid, i) => {
  const c = mk({ grid, uid });
  cell(c, i).onClick();
  const r = dom(c);
  return { links: fnd(r, (n) => n.tag === 'a'), band: fnd(r, (n) => n.attrs['data-acts'] === 'popover') };
};

(() => {
  const list = slashComps();
  let bad = [];
  let seenLinks = 0;
  let seenNone = 0;
  list.forEach(({ comp, chat, scenario }) => comp.grid.nodes.forEach((n, i) => {
    const { links, band } = peekLink(comp.grid, 'p16', i);
    if (!n.open) { seenNone++; if (links.length || band.length) bad.push(scenario + '/' + chat + ' ' + n.name + ' has a link without open'); return; }
    seenLinks++;
    const a = links[0];
    const expectHref = n.open.href === '#' ? '#' : 'MissionChat.dc.html?from=SlashStatus.dc.html';
    if (links.length !== 1 || a.attrs['data-nav'] !== 'chat' || a.attrs.href !== expectHref || (expectHref === '#' && a.attrs['data-board'] !== 'none') || (expectHref !== '#' && a.attrs['data-board'] !== 'MissionChat.dc.html')) bad.push(scenario + '/' + chat + ' ' + n.name + ' ' + (a ? a.attrs.href + ' ' + a.attrs['data-board'] : 'no link'));
  }));
  check('P16a SlashStatus links', bad.length === 0 && seenLinks > 0, bad.slice(0, 3).join('; '));
  const feat = list.filter((x) => x.chat === 'feature');
  const noneInFeature = feat.length > 0 && feat.every(({ comp }) => comp.grid.nodes.filter((n) => /Passkey sign-in$/.test(n.feature)).every((n) => n.open === null));
  const someInDaily = list.filter((x) => x.chat === 'daily').some(({ comp }) => comp.grid.nodes.some((n) => /Passkey sign-in$/.test(n.feature) && n.open));
  check('P16b feature chat shows no link for its own nodes, daily does', noneInFeature && someInDaily && seenNone > 0, noneInFeature + ' ' + someInDaily + ' ' + seenNone);
  const dd = boardComps('DailyDay.dc.html');
  check('P16c DailyDay grid link href # board none', dd.length > 0 && dd.every((x) => x.grid && x.grid.nodes.every((n) => n.open && n.open.href === '#' && n.open.board === 'none')), 'DailyDay passes cells, not grid, until node-peek step 5');
  const mn = boardComps('Main.dc.html');
  check('P16d Main grid link', mn.length > 0 && mn.every((x) => x.grid && x.grid.nodes.every((n) => n.open && n.open.href === 'MissionChat.dc.html?from=Main.dc.html' && n.open.board === 'MissionChat.dc.html')), 'Main grid link');
})();

(() => {
  const gridProblems = (comp) => {
    const bad = [];
    const g = comp.grid;
    if (!g) return ['no grid'];
    const count = Number((comp.heading.match(/· (\d+)$/) || [])[1]);
    if (g.nodes.length !== count) bad.push('count ' + g.nodes.length + ' vs ' + count);
    if (!g.label.startsWith(g.nodes.length + ' nodes in plan order:')) bad.push('label ' + g.label);
    g.nodes.forEach((n) => {
      if (!MODEL_STATES.includes(n.state)) bad.push('state ' + n.state);
      NODE_KEYS.forEach((k) => { if (!(k in n)) bad.push(n.name + ' lacks ' + k); });
      if (!['implement', 'examine'].includes(n.intent)) bad.push(n.name + ' intent ' + n.intent);
    });
    if ('cells' in comp || 'gridLabel' in comp) bad.push('cells or gridLabel');
    return bad;
  };
  const sample = new (H.load('StatusBlock.dc.html').C)({ sample: 'states', uid: 'sb' }).sampleComp('states', 'sb');
  const b0 = gridProblems(sample);
  check('P17a StatusBlock sample', b0.length === 0, b0.slice(0, 3).join('; '));
  const list = slashComps();
  const b1 = list.flatMap(({ comp, chat, scenario }) => gridProblems(comp).map((x) => scenario + '/' + chat + ' ' + x));
  check('P17b SlashStatus data', b1.length === 0 && list.length > 0, b1.slice(0, 3).join('; '));
  const ex = new Set(sample.grid.nodes.filter((n) => n.intent === 'examine').map((n) => n.name));
  const ss = nav.mount('SlashStatus.dc.html', '');
  const sameIntent = list.every(({ comp }) => comp.grid.nodes.every((n) => (ss.examine.includes(n.name) ? 'examine' : 'implement') === n.intent)) && [...ex].every((name) => ss.examine.includes(name));
  check('P17c one intent per node on every board', sameIntent, 'intent differs');
  const dd = boardComps('DailyDay.dc.html').flatMap((x) => gridProblems(x));
  check('P17d DailyDay data', dd.length === 0, dd.slice(0, 2).join('; '));
  const mn = boardComps('Main.dc.html').flatMap((x) => gridProblems(x));
  check('P17e Main data', boardComps('Main.dc.html').length > 0 && mn.length === 0, mn.slice(0, 2).join('; '));
})();

(() => {
  const l = H.load('StatusBlock.dc.html');
  const sample = new l.C({ sample: 'states', uid: 'old' }).sampleComp('states', 'old');
  const render = (comp) => {
    imports.length = 0;
    const c = new l.C({ comp, uid: 'old' });
    c.__nav = { tree: H.parse(l.tpl) };
    const r = nav.dom(c);
    return { r, grids: imports.filter((x) => x.name === 'NodeGrid').length };
  };
  const b = render(sample);
  const imgs2 = fnd(b.r, (n) => n.attrs.role === 'img' && /nodes in plan order/.test(n.attrs['aria-label'] || ''));
  check('P18b grid branch', imgs2.length === 0 && b.grids === 1, imgs2.length + ' imgs ' + b.grids + ' grids');
})();

const underCov = process.env.COV_CHILD === '1';
if (!process.env.H_PEEK_CHILD && !underCov) {
  const run = (script, args) => cp.spawnSync('node', [script, ...(args || [])], { cwd: __dirname, env: { ...process.env, H_PEEK_CHILD: '1' }, encoding: 'utf8', maxBuffer: 1 << 28 });
  const gal = run('h_gallery.js');
  const galOut = gal.stdout || '';
  check('P21a h_gallery', gal.status === 0 && /items=44 /.test(galOut) && /passes 12 fails 0/.test(galOut) && /PASS G6b\b/.test(galOut), (galOut.match(/FAIL.*/) || ['status ' + gal.status])[0]);
  const sg = run('status_gate.js');
  check('P21b status_gate', sg.status === 0 && /fails 0/.test(sg.stdout) && /PASS Z8/.test(sg.stdout), (sg.stdout.match(/FAIL.*/) || ['status ' + sg.status])[0]);
  const lc = run('lens/checks.js');
  check('P21c lens', lc.status === 0 && /all 20 checks pass/.test(lc.stdout), (lc.stdout.match(/\d+ of \d+ checks fail/) || ['status ' + lc.status])[0]);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.dc.html')).sort();
  const bb = cp.spawnSync('node', [__dirname + '/builderb/harness.js', ...files], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28 });
  const miss = ((bb.stdout || '').match(/"missing":(\d+)/) || [])[1];
  check('P21d builderb missing 0', miss === '0', 'missing ' + miss + ' ' + ((bb.stdout || '').match(/.*MISSING\/ERR.*/g) || []).join(' | '));
  const cv = run('cov.js');
  check('P21e cov ok', cv.status === 0 && /cov ok\s*$/.test(cv.stdout || ''), ((cv.stdout || '').match(/COV FAIL.*/g) || ['status ' + cv.status]).slice(0, 3).join(' | '));
}

console.log('passes', passes, 'fails', fails, 'expected-failures', xfails);
if (fails) process.exitCode = 1;
