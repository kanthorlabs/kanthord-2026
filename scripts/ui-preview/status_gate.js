const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const H = require('./h_core.js');
const nav = require('./lens/h_nav.js');
const LIVE = require('path').join(__dirname, '.') + '/kd-ui/project/';
const dir = process.env.KD_DIR || LIVE;
const SHEET_DIR = process.env.SI_SHEET_DIR || path.join(os.tmpdir(), 'si0') + '/';
const FLOORS_FILE = path.join(__dirname, 'status-floors.json');
const DONE = [];

const KEYS = ['Completed', 'Executing', 'Available', 'Pending', 'Waiting', 'Evaluating', 'Blocked', 'Paused', 'Discarded', 'External.Requested', 'External.Success', 'External.Failed', 'scheduled', 'open', 'off', 'done', 'canceled', 'not_run', 'missed', 'works', 'waits', 'compacts', 'idle', 'stopped', 'failed', 'notstarted', 'planned'];
const WORDS = {
  Completed: ['Completed', 'completed', 'done', 'Result', 'Applied', 'built', 'Worked'], Executing: ['Executing', 'current', 'live'], Available: ['Available'], Pending: ['Pending', 'to do', 'No result yet', 'Waiting for the chat'],
  Waiting: ['Waiting'], Evaluating: ['Evaluating'], Blocked: ['Blocked'], Paused: ['Paused'], Discarded: ['Discarded'], 'External.Requested': ['External.Requested'],
  'External.Success': ['External.Success'], 'External.Failed': ['External.Failed'], scheduled: ['Scheduled', 'Set'], open: ['Open', 'due'], off: ['Turned off', 'Not connected'],
  done: ['Done', 'Posted', 'posted', 'Ran'], canceled: ['Canceled'], not_run: ['Not run'], missed: ['Late', 'late', 'missed'], works: ['Works', 'works', 'Picked up'],
  waits: ['Waits for you', 'waits for you'], compacts: ['Compacts', 'compacts'], idle: ['Idle'], stopped: ['Stopped'], failed: ['Failed'], notstarted: ['Not started', 'Refused'], planned: ['planned']
};
const STATUS_WORDS = [...new Set(Object.values(WORDS).flat())].sort((a, b) => b.length - a.length);
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORD_RE = '(?:' + STATUS_WORDS.map(esc).join('|') + ')';
const MIN_RMSE = 0.10;
const MIN_CONTRAST = 3;
const TIME_RE = /\b\d{1,2}:\d{2}\b|\b\d+[hms]\b/;

const NOT_FILES = ['NeedsRow', 'StatusBlock', 'ItemCard', 'AgentChip', 'AgentStrip', 'ProgressCard', 'ApprovalCard', 'EvidenceCard', 'DailyAgents', 'MissionChat', 'SchedulePage', 'Main'];
const SKIP_TEXT = [/^Blocked · Add recovery codes/];
const Z8_SOURCES = { EvidenceCard: 'states' };
const Z8_PALETTES = ['StatusBlock', 'NodeGrid'];

let checks = 0, passes = 0, fails = 0;
const record = (id, ok, msg) => { checks++; if (ok) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '-', msg); } return ok; };
const probe = (id, failedAsExpected) => { checks++; if (failedAsExpected) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '- the probe did not fail'); process.exitCode = 1; } };

const fileHtml = (name) => fs.readFileSync((process.env.SI_ICON_DIR || dir) + name, 'utf8');
function compile(html) {
  const script = html.match(/<script type="text\/x-dc" data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
  const C = new Function('DCLogic', script + ';return Component;')(global.DCLogic);
  const tpl = html.match(/<x-dc>([\s\S]*)<\/x-dc>/)[1];
  const props = JSON.parse(html.match(/data-props='([^']*)'/)[1]);
  return { C, tree: H.parse(tpl), props, options: props.sample ? props.sample.options : [] };
}
function render(comp, props) {
  const c = new comp.C(props);
  c.__nav = { tree: comp.tree };
  return nav.dom(c);
}
const hits = (root, pred) => nav.all(root, pred).map((x) => x.node);
const lum = (hex) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrast = (hex) => 1.05 / (lum(hex) + 0.05);

function z1(comp) {
  const inst = new comp.C({});
  const opts = comp.options.filter((o) => o !== 'all');
  const same = (a) => JSON.stringify([...a].sort()) === JSON.stringify([...KEYS].sort());
  return same(opts) && same(Object.keys(inst.table())) && same(Object.keys(inst.palette())) ? [] : ['enum, table or palette differs from the gate list of ' + KEYS.length + ' keys'];
}
function z2(comp) {
  const inst = new comp.C({});
  const bad = [];
  KEYS.forEach((key) => {
    const color = inst.palette()[key];
    if (!/^#[0-9a-f]{6}$/i.test(color || '') || contrast(color) < MIN_CONTRAST) bad.push(key + ' palette ' + color);
    const root = render(comp, { sample: key });
    const svgs = hits(root, (n) => n.tag === 'svg');
    if (svgs.length !== 1) { bad.push(key + ' svg count ' + svgs.length); return; }
    const paths = hits(svgs[0], (n) => n.tag === 'path');
    if (!paths[0] || !paths[0].attrs.d) bad.push(key + ' empty base d');
    const word = (WORDS[key] || [])[0];
    const imgs = hits(root, (n) => n.attrs.role === 'img');
    if (imgs.length !== 1 || imgs[0].attrs['aria-label'] !== word || imgs[0].attrs.title !== word || !word) bad.push(key + ' img span');
    const titled = hits(root, (n) => 'title' in n.attrs);
    if (titled.length !== 1 || titled[0] !== imgs[0]) bad.push(key + ' title count ' + titled.length);
    paths.forEach((p) => ['fill', 'stroke'].forEach((a) => { const v = p.attrs[a]; if (v && v !== 'none' && v !== '#fff' && v.toLowerCase() !== color.toLowerCase()) bad.push(key + ' ' + a + ' ' + v); }));
    if (!hits(root, (n) => n.attrs['data-status-icon'] === key).length) bad.push(key + ' marker');
  });
  return bad;
}
function signatures(comp) {
  const t = new comp.C({}).table();
  const sig = (k) => { const e = t[k]; return [e.base.d, e.base.dash || '', e.base.paint, (e.mark || {}).d || '', (e.mark || {}).paint || '', (e.mark2 || {}).d || ''].join('|'); };
  return Object.fromEntries(Object.keys(t).map((k) => [k, sig(k)]));
}
function z3(comp) {
  const seen = {};
  const bad = [];
  Object.entries(signatures(comp)).forEach(([k, v]) => { if (seen[v]) bad.push(seen[v] + ' = ' + k); else seen[v] = k; });
  return bad;
}
function svgOf(comp, key, shapeOnly) {
  const i = new comp.C({}).icon({ state: key, size: 12 });
  const ink = (v) => (shapeOnly && v !== 'none' && v !== '#fff' ? '#000' : v);
  const p = (m) => (m.d ? '<path d="' + m.d + '" fill="' + ink(m.fill) + '" stroke="' + ink(m.stroke) + '" stroke-width="' + m.width + '" stroke-dasharray="' + m.dash + '" stroke-linecap="round" stroke-linejoin="round"/>' : '');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 16 16">' + p(i.base) + p(i.mark) + p(i.mark2) + '</svg>';
}
function z3b(comp, sheetPath, shapeOnly) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'si-z3b-'));
  const keys = Object.keys(new comp.C({}).table());
  const gray = {};
  keys.forEach((k) => {
    const svg = path.join(work, k + '.svg');
    const png = path.join(work, k + '.png');
    fs.writeFileSync(svg, svgOf(comp, k, shapeOnly));
    cp.execFileSync('rsvg-convert', ['-w', '12', '-h', '12', '-b', 'white', '-o', png, svg]);
    gray[k] = path.join(work, k + '.gray.png');
    cp.execFileSync('magick', [png, '-colorspace', 'Gray', gray[k]]);
  });
  const bad = [];
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const r = cp.spawnSync('magick', ['compare', '-metric', 'RMSE', gray[keys[i]], gray[keys[j]], 'null:'], { encoding: 'utf8' });
      const norm = parseFloat(((r.stderr || '').match(/\(([\d.e+-]+)\)/) || [])[1]);
      if (!(norm >= MIN_RMSE)) bad.push(keys[i] + ' / ' + keys[j] + ' ' + norm);
    }
  }
  if (sheetPath) {
    cp.execFileSync('magick', ['montage', ...keys.map((k) => gray[k]), '-tile', '9x', '-geometry', '12x12+3+3', '-background', 'white', path.join(work, 'sheet.png')]);
    cp.execFileSync('magick', [path.join(work, 'sheet.png'), '-filter', 'point', '-resize', '1000%', sheetPath]);
  }
  fs.rmSync(work, { recursive: true, force: true });
  return bad;
}
function z4(comp) {
  const bad = [];
  KEYS.forEach((key) => {
    const word = WORDS[key][0];
    const root = render(comp, { status: { state: key, labeled: true, detail: 'x' } });
    const icon = hits(root, (n) => n.attrs['data-status-icon'] === key)[0];
    const img = icon && icon.kids[0];
    if (!img || img.attrs['aria-hidden'] !== 'true' || 'role' in img.attrs || 'title' in img.attrs) bad.push(key + ' img span');
    if (nav.text(root) !== word + ' x') bad.push(key + ' text "' + nav.text(root) + '"');
    if (hits(root, (n) => n.tag === 'time').length) bad.push(key + ' time element');
  });
  const bare = render(comp, { status: { state: 'Blocked', detail: 'review limit' } });
  if (nav.text(bare) !== 'review limit' || hits(bare, (n) => n.attrs.role === 'img').length !== 1) bad.push('unlabeled detail');
  return bad;
}
function zDecorative(comp) {
  const bad = [];
  KEYS.forEach((key) => {
    const root = render(comp, { status: { state: key, decorative: true, labeled: true, detail: 'x' } });
    const icon = hits(root, (n) => n.attrs['data-status-icon'] === key)[0];
    const img = icon && icon.kids[0];
    if (!img || 'role' in img.attrs || 'aria-label' in img.attrs || 'title' in img.attrs) bad.push(key + ' decorative attrs');
    if (nav.text(root) !== 'x') bad.push(key + ' decorative text "' + nav.text(root) + '"');
  });
  return bad;
}
function z5(comp) {
  const bad = [];
  const owner = {};
  KEYS.forEach((key) => WORDS[key].forEach((word) => {
    if (owner[word]) bad.push(word + ' in ' + owner[word] + ' and ' + key); else owner[word] = key;
    const root = render(comp, { status: { state: key, word } });
    const img = hits(root, (n) => n.attrs.role === 'img')[0];
    if (!img || img.attrs['aria-label'] !== word) bad.push(key + ' word ' + word);
  }));
  if (hits(render(comp, { status: { state: 'Blocked', word: 'Nope' } }), (n) => n.attrs.role === 'img')[0].attrs['aria-label'] !== 'Blocked') bad.push('unknown word does not fall back');
  return bad;
}

const PILL_BG = /background(?:-color)?\s*:\s*(?!#fff\b|#ffffff\b|transparent|none)[^;"]+/i;
const leadRe = new RegExp('^' + WORD_RE + '(?![\\w.])');
const aloneRe = new RegExp('^' + WORD_RE + '(?: ·| \\d|$)');
function z6Hits(root, notPlace) {
  const out = [];
  const walk = (n, popup) => {
    if (n.text !== undefined) return;
    if ('data-status-icon' in n.attrs || n.attrs.role === 'status') return;
    const popupNow = popup || 'data-popup' in n.attrs;
    const textKids = n.kids.filter((k) => k.text !== undefined);
    const elemKids = n.kids.filter((k) => k.text === undefined);
    const mixed = textKids.some((k) => k.text.trim()) && elemKids.length > 0;
    const own = textKids.map((k) => k.text).join('').replace(/\s+/g, ' ').trim();
    const style = n.attrs.style || '';
    const pill = /border-radius/.test(style) && PILL_BG.test(style);
    const skipped = SKIP_TEXT.some((r) => r.test(own));
    if (own && !skipped && !mixed) {
      if (pill && aloneRe.test(own)) out.push(own.split(' ')[0] + ' | pill | ' + own.slice(0, 40));
      else if (notPlace && elemKids.length === 0 && leadRe.test(own)) out.push(own.split(' ')[0] + ' | text | ' + own.slice(0, 40));
    }
    if (n.tag === 'button' && n.attrs['aria-expanded'] !== undefined && popupNow) {
      const outside = (m) => (m.text !== undefined ? m.text : 'data-status-icon' in m.attrs ? '' : m.kids.map(outside).join(''));
      const t = outside(n).replace(/\s+/g, ' ').trim();
      if (/· (works|waits for you|compacts)\b/.test(t)) out.push('chip | button | ' + t.slice(0, 40));
    }
    n.kids.forEach((k) => walk(k, popupNow));
  };
  root.kids.forEach((k) => walk(k, false));
  return out;
}
function iconTexts(root) {
  const bad = [];
  hits(root, (n) => 'data-status-icon' in n.attrs).forEach((n) => {
    if (hits(n, (x) => x.tag === 'time').length) bad.push('time element in ' + n.attrs['data-status-icon']);
    const t = nav.text(n);
    if (TIME_RE.test(t)) bad.push('time text "' + t + '"');
  });
  return bad;
}

const libFiles = () => H.library().filter((n) => fs.existsSync(dir + n + '.dc.html') && n !== 'StatusIcon');
const boardFiles = () => fs.readdirSync(dir).filter((f) => f.endsWith('.dc.html')).map((f) => f.replace('.dc.html', '')).filter((n) => !libFiles().includes(n) && n !== 'StatusIcon' && n !== 'Components');
const pressed = (c) => nav.find(c, (n) => n.tag === 'button' && n.attrs['aria-pressed'] !== undefined).map((n) => nav.text(n));
function boardRoots(name) {
  const f = name + '.dc.html';
  const roots = [nav.dom(nav.mount(f, ''))];
  pressed(nav.mount(f, '')).forEach((l) => { const c = nav.mount(f, ''); try { nav.click(c, l); roots.push(nav.dom(c)); } catch (e) { roots.push({ error: 'click ' + l + ': ' + e.message }); } });
  const c0 = nav.mount(f, '');
  if (name === 'DailyAgents' && c0.scenarioList) c0.scenarioList.forEach((o) => { const c = nav.mount(f, ''); c.setState(c.seed(o.key)); roots.push(nav.dom(c)); });
  if (name === 'DailyHandoff') { const c = nav.mount(f, ''); c.setState({ chip: { key: 'plan', label: 'Plan · Data export' }, draft: 'add x' }); c.sendDaily({ preventDefault() {} }); roots.push(nav.dom(c)); }
  if (name === 'Invite' && c0.state.viewer !== undefined) { const c = nav.mount(f, ''); c.setState({ viewer: 'guest' }); roots.push(nav.dom(c)); }
  return roots;
}
function componentRoots(name) {
  const l = H.load(name + '.dc.html');
  const tree = H.parse(l.tpl);
  const props = JSON.parse((l.html.match(/data-props='([^']*)'/) || [0, '{}'])[1]);
  const variants = [{}];
  Object.entries(props).forEach(([k, v]) => { if (v && v.editor === 'enum') v.options.forEach((o) => variants.push({ [k]: o })); });
  return variants.map((p) => { const c = new l.C(p); c.__nav = { tree }; return nav.dom(c); });
}
function z6Walk() {
  const found = {};
  const errors = {};
  const isNot = (n) => NOT_FILES.includes(n);
  const run = (name, fn) => {
    found[name] = [];
    try { fn().forEach((r) => { if (r.error) { (errors[name] = errors[name] || []).push(r.error); } else found[name].push(...z6Hits(r, isNot(name)), ...iconTexts(r).map((m) => 'Z4b | ' + m)); }); } catch (e) { (errors[name] = errors[name] || []).push(e.message); }
  };
  boardFiles().forEach((n) => run(n, () => boardRoots(n)));
  libFiles().forEach((n) => run(n, () => componentRoots(n)));
  return { found, errors };
}

const recorded = [];
const recordedAll = [];
const origExpand = H.expandImport;
H.expandImport = function (node, scope, opts) {
  const e = origExpand.call(H, node, scope, opts);
  if (e) recordedAll.push({ name: e.name, vals: e.scope });
  if (e && e.name === 'StatusIcon') recorded.push(e.props);
  return e;
};
const NOT_PLACES = {
  ItemCard: (v) => [v.status].concat(v.it && v.it.hasMetaStatus ? [v.it.metaStatus] : []),
  ApprovalCard: (v) => (v.a && v.a.hasMetaStatus ? [v.a.metaStatus] : []),
  AgentChip: (v) => (v.c && v.c.status && ['waits', 'compacts'].includes(v.c.status.state) ? [v.c.status] : []),
  NeedsRow: (v) => [v.status],
  StatusBlock: (v) => [v.c && v.c.nStatus].concat(v.c && v.c.isPast ? v.c.rows.map((q) => q.status) : []),
  ProgressCard: (v) => (v.phases || []).map((ph) => ph.status),
  EvidenceCard: (v) => [v.stateStatus],
  SchedulePage: (v) => (v.groups || []).flatMap((g) => g.rows.filter((r) => r.hasState).map((r) => r.status))
};
function z9NotPlaces(comp, entries) {
  const inst = new comp.C({});
  const bad = [];
  entries.forEach((en) => {
    const pick = NOT_PLACES[en.name];
    if (!pick) return;
    pick(en.vals).forEach((s) => {
      if (!s || !(KEYS.includes(s.state))) return;
      if (s.labeled && !s.decorative) { bad.push(en.name + ' ' + JSON.stringify(s) + ' is labeled'); return; }
      const text = inst.icon(s).text;
      if ((WORDS[s.state] || []).includes(text)) bad.push(en.name + ' ' + JSON.stringify(s) + ' shows "' + text + '"');
    });
  });
  return bad;
}
function ownEntries(names) {
  return names.flatMap((name) => {
    const l = H.load(name + '.dc.html');
    const props = JSON.parse((l.html.match(/data-props='([^']*)'/) || [0, '{}'])[1]);
    const variants = [{}];
    Object.entries(props).forEach(([k, v]) => { if (v && v.editor === 'enum') v.options.forEach((o) => variants.push({ [k]: o })); });
    return variants.map((p) => ({ name, vals: new l.C(p).renderVals() }));
  });
}
const threwImports = (misses) => [...misses].filter((m) => /^IMPORT StatusIcon threw/.test(m));
function z10States(tableKeys, props) {
  return props.map((p) => (p.status ? p.status.state : p.sample)).filter((state) => state !== undefined && state !== 'all' && !tableKeys.includes(state));
}
function z7Imports() {
  const ok = (s) => KEYS.includes(s.state) && (s.word === undefined || s.word === null || WORDS[s.state].includes(s.word));
  const bad = [];
  recorded.forEach((p) => { const s = p.status; if (s && !ok(s)) bad.push(JSON.stringify(s)); else if (!s && p.sample !== undefined && p.sample !== 'all' && !KEYS.includes(p.sample)) bad.push('sample ' + p.sample); });
  return bad;
}
function iconCounts(file, from) {
  const l = H.load(file + '.dc.html', {}, from);
  const c = new l.C({});
  c.__nav = { tree: H.parse(l.tpl) };
  const counts = {};
  hits(nav.dom(c), (n) => 'data-status-icon' in n.attrs).forEach((n) => { const k = n.attrs['data-status-icon']; counts[k] = (counts[k] || 0) + 1; });
  return counts;
}
function z7Floors(done, floors, from) {
  const bad = [];
  done.forEach((f) => {
    const want = floors[f];
    if (!want || !Object.keys(want).length) { bad.push(f + ' has no floors entry'); return; }
    let counts;
    try { counts = iconCounts(f, from); } catch (e) { bad.push(f + ' mount threw ' + e.message); return; }
    Object.entries(want).forEach(([key, min]) => { if ((counts[key] || 0) < min) bad.push(f + ' ' + key + ' ' + (counts[key] || 0) + '<' + min); });
  });
  return bad;
}

const palette = () => new (compile(fileHtml('StatusIcon.dc.html')).C)({}).palette();
function z8Text(file, text) {
  const name = Z8_SOURCES[file];
  const m = text.match(new RegExp('(?:const |this\\.)' + name + '\\s*=\\s*([\\[{][\\s\\S]*?[\\]}]);'));
  if (!m) return [file + ' has no ' + name];
  const pal = palette();
  const bad = [];
  const pairs = [...m[1].matchAll(/['"]?([A-Za-z_.]+)['"]?\s*[,:]\s*['"](#[0-9a-fA-F]{6})['"]/g)];
  if (!pairs.length) return [file + ' ' + name + ' has no colors'];
  pairs.forEach(([, key, col]) => { if ((pal[key] || '').toLowerCase() !== col.toLowerCase()) bad.push(file + ' ' + key + ' ' + col + ' != ' + pal[key]); });
  return bad;
}

function z8Palette(file, text) {
  const pal = palette();
  const own = new (compile(text).C)({}).palette();
  const keys = Object.keys(own);
  const bad = keys.filter((k) => (pal[k] || '').toLowerCase() !== String(own[k]).toLowerCase()).map((k) => file + ' ' + k + ' ' + own[k] + ' != ' + pal[k]);
  return keys.length >= 12 ? bad : bad.concat(file + ' palette has ' + keys.length + ' keys');
}

const html = fileHtml('StatusIcon.dc.html');
const comp = compile(html);
const sheet = SHEET_DIR + 'sheet-12px-gray.png';
fs.mkdirSync(SHEET_DIR, { recursive: true });

const e1 = z1(comp); record('Z1', e1.length === 0, e1.join('; '));
const e2 = z2(comp); record('Z2', e2.length === 0, e2.slice(0, 5).join('; '));
const e3 = z3(comp); record('Z3', e3.length === 0, e3.join('; '));
const e3b = z3b(comp, sheet, false); record('Z3b', e3b.length === 0, 'pairs under ' + MIN_RMSE + ': ' + e3b.join('; '));
const e3s = z3b(comp, null, true); record('Z3b-shape', e3s.length === 0, 'shape-only pairs under ' + MIN_RMSE + ': ' + e3s.join('; '));
const e4 = z4(comp); record('Z4', e4.length === 0, e4.slice(0, 5).join('; '));
const e4d = zDecorative(comp); record('Z4-decorative', e4d.length === 0, e4d.slice(0, 5).join('; '));
const e5 = z5(comp); record('Z5', e5.length === 0, e5.slice(0, 5).join('; '));

const { found, errors } = z6Walk();
const total = Object.values(found).reduce((a, l) => a + l.length, 0);
const doneBad = DONE.filter((f) => (found[f] || []).some((h) => !h.startsWith('Z4b')) || errors[f]);
record('Z6', doneBad.length === 0, 'status text or mount error in DONE files: ' + doneBad.join(', '));
const z4bBad = Object.entries(found).flatMap(([f, l]) => l.filter((h) => h.startsWith('Z4b')).map((h) => f + ' ' + h));
record('Z4b', z4bBad.length === 0, z4bBad.slice(0, 5).join('; '));
console.log('[Z6 transition] hits=' + (total - z4bBad.length) + ' in ' + Object.keys(found).filter((f) => found[f].length).length + ' files, mount errors=' + Object.keys(errors).length + ', DONE=' + DONE.length);
if (process.env.SI_CHILD) Object.entries(found).forEach(([f, l]) => l.forEach((h) => console.log('[Z6 hit] ' + f + ' | ' + h)));

const floors = fs.existsSync(FLOORS_FILE) ? JSON.parse(fs.readFileSync(FLOORS_FILE, 'utf8')) : {};
const e7 = z7Imports().concat(z7Floors(DONE, floors, dir));
record('Z7', e7.length === 0, e7.join('; '));
const e8 = DONE.filter((f) => Z8_SOURCES[f]).flatMap((f) => z8Text(f, fs.readFileSync(dir + f + '.dc.html', 'utf8'))).concat(Z8_PALETTES.flatMap((f) => z8Palette(f, fs.readFileSync(dir + f + '.dc.html', 'utf8'))));
record('Z8', e8.length === 0, e8.join('; '));
const e9 = z9NotPlaces(comp, recordedAll.concat(ownEntries(Object.keys(NOT_PLACES)))); record('Z9', e9.length === 0, e9.slice(0, 5).join('; '));
const tableKeys = Object.keys(new comp.C({}).table());
const e10 = threwImports(H.importMisses).concat(z10States(tableKeys, recorded).map((x) => 'state ' + x)); record('Z10', e10.length === 0, e10.slice(0, 5).join('; '));

const fixtureRoot = (src) => nav.dom({ __nav: { tree: H.parse(src) }, renderVals: () => ({}) });
const pillFixture = '<span style="font-size:11.5px;border-radius:10px;padding:1px 8px;background:#f6ead9;color:#7a470c">Blocked</span>';
probe('P1', z6Hits(fixtureRoot(pillFixture), false).length === 1 && z6Hits(fixtureRoot('<span>Blocked</span>'), true).length === 1);
const labeledRoot = render(comp, { status: { state: 'stopped', labeled: true } });
probe('P3', z6Hits(labeledRoot, true).length === 0);
const chipHits = z6Hits(fixtureRoot('<div data-popup="true"><button type="button" aria-expanded="false"><span data-status-icon="works">x</span> Reviewer · works 1s</button></div>'), false).length;
const chipOutside = z6Hits(fixtureRoot('<div data-popup="true"><button type="button" aria-expanded="false">Reviewer<span data-status-icon="works">· works 1s</span></button></div>'), false).length;
const chipNoPopup = z6Hits(fixtureRoot('<div><button type="button" aria-expanded="false">Reviewer · works 1s</button></div>'), false).length;
probe('P10', chipHits === 1 && chipOutside === 0 && chipNoPopup === 0);
const notEntry = (name, key, vals) => ({ name, vals: { [key]: vals } });
const metaOf = (status) => [notEntry('ItemCard', 'it', { hasMetaStatus: true, metaStatus: status })];
const chipOf = (status) => [notEntry('AgentChip', 'c', { status })];
probe('P12', z9NotPlaces(comp, metaOf({ state: 'External.Requested', labeled: true })).length === 1 && z9NotPlaces(comp, metaOf({ state: 'External.Requested' })).length === 0 && z9NotPlaces(comp, metaOf({ state: 'External.Requested', labeled: true, detail: 'Merge' })).length === 1 && z9NotPlaces(comp, [notEntry('ApprovalCard', 'a', { hasMetaStatus: true, metaStatus: { state: 'Pending', labeled: true } })]).length === 1);
probe('P13', z9NotPlaces(comp, chipOf({ state: 'waits', labeled: true })).length === 1 && z9NotPlaces(comp, chipOf({ state: 'waits' })).length === 0 && z9NotPlaces(comp, chipOf({ state: 'works', word: 'works', labeled: true })).length === 0);
probe('P14', threwImports(new Set(['IMPORT StatusIcon threw Unknown StatusIcon state "x"', 'IMPORT ItemCard threw y'])).length === 1 && threwImports(new Set()).length === 0);
probe('P15', z10States(Object.keys(comp.C.prototype.table.call({})), [{ status: { state: 'blocked' } }, { sample: 'Nope' }]).length === 2 && z10States(Object.keys(comp.C.prototype.table.call({})), [{ status: { state: 'Blocked' } }, { sample: 'all' }, {}]).length === 0);

if (!process.env.SI_NO_PROBES) {
  const mutate = (fn) => compile(fn(html));
  probe('P4', z2(mutate((h) => h.replace("Blocked: { words: ['Blocked']", 'Blocked: { words: []'))).length > 0);
  const waitsD = "'M3.75 1.5h8.5v1.5l-3.5 5 3.5 5v1.5h-8.5V13l3.5-5-3.5-5z'";
  const idleD = "'M9.5 1.9a6.25 6.25 0 1 0 4.6 9.6A5 5 0 0 1 9.5 1.9z'";
  probe('P5a', z3(mutate((h) => h.replace(idleD, waitsD))).length > 0);
  const shiftedComp = mutate((h) => h.replace(idleD, waitsD.replace('M3.75', 'M4')));
  probe('P5b', z3(shiftedComp).length === 0 && z3b(shiftedComp, null, false).length > 0);
  probe('P5c', z3b(shiftedComp, null, true).length > 0);
  probe('P6', z1(mutate((h) => h.replace('"planned"]', '"planned","extra"]'))).length > 0);
  probe('P11', zDecorative(mutate((h) => h.replace("role: labeled || decorative ? null : 'img'", "role: labeled ? null : 'img'"))).length > 0);
  probe('P9', iconTexts(render(comp, { status: { state: 'stopped', labeled: true, detail: '· 16:10' } })).length > 0 && iconTexts(render(comp, { status: { state: 'stopped', labeled: true, detail: 'review limit' } })).length === 0);

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'si-p7-'));
  fs.readdirSync(LIVE).filter((f) => f.endsWith('.dc.html')).forEach((f) => fs.symlinkSync(LIVE + f, path.join(work, f)));
  const imp = '<dc-import name="StatusIcon" status="{{ s }}" style="display:inline-flex;vertical-align:middle"></dc-import>';
  const fixture = (n) => '<!doctype html><html><body><x-dc><div>' + imp.repeat(n) + '</div></x-dc><script type="text/x-dc" data-dc-script data-props=\'{}\'>\nclass Component extends DCLogic {\n  renderVals() { return { s: { state: "Blocked", labeled: true } }; }\n}\n</script></body></html>';
  fs.writeFileSync(path.join(work, 'Fixture.dc.html'), fixture(2));
  const fl = { Fixture: { Blocked: 2 } };
  const okRun = z7Floors(['Fixture'], fl, work + '/');
  fs.rmSync(path.join(work, 'Fixture.dc.html'));
  fs.writeFileSync(path.join(work, 'Fixture.dc.html'), fixture(1));
  const missingImport = z7Floors(['Fixture'], fl, work + '/');
  const noEntry = z7Floors(['Fixture'], {}, work + '/');
  probe('P7', okRun.length === 0 && missingImport.length > 0 && noEntry.length > 0);
  fs.rmSync(work, { recursive: true, force: true });

  const pal = palette();
  const drift = (file) => {
    const src = fs.readFileSync(LIVE + file + '.dc.html', 'utf8');
    return { src, changed: src.replace(/(Completed: ')#[0-9a-fA-F]{6}/, '$1#123456') };
  };
  const sb = drift('StatusBlock');
  const ng = drift('NodeGrid');
  probe('P8', z8Palette('StatusBlock', sb.src).length === 0 && sb.changed !== sb.src && z8Palette('StatusBlock', sb.changed).length === 1);
  probe('P8b', z8Palette('NodeGrid', ng.src).length === 0 && ng.changed !== ng.src && z8Palette('NodeGrid', ng.changed).length === 1);

  const old = cp.spawnSync('node', [__filename], { env: { ...process.env, KD_DIR: path.join(__dirname, 'baselines/sw') + '/', SI_NO_PROBES: '1', SI_CHILD: '1', SI_ICON_DIR: LIVE, SI_SHEET_DIR: os.tmpdir() + '/' }, encoding: 'utf8', maxBuffer: 1 << 26 });
  const lines = (old.stdout || '').split('\n').filter((l) => l.startsWith('[Z6 hit] ')).map((l) => l.slice(9));
  const named = {
    needsRow: lines.some((l) => l.startsWith('NeedsRow | Blocked |')),
    statusBlockNode: lines.some((l) => l.startsWith('StatusBlock | Blocked |')),
    schedulePage: lines.filter((l) => l.startsWith('SchedulePage |')).length
  };
  console.log('[P2] hits on baselines/sw=' + lines.length + ' ' + JSON.stringify(named));
  probe('P2', lines.length >= 10 && named.needsRow && named.statusBlockNode && named.schedulePage >= 1);
}

console.log('[status gate] checks=' + checks + ' passes=' + passes);
console.log('passes', passes, 'fails', fails);
if (fails) process.exitCode = 1;
