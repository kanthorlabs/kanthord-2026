const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const nav = require('./h_nav.js');

const S = require('path').join(__dirname, '..');
const DIR = process.env.KD_DIR || S + '/kd-ui/project/';
const DUMP_OPEN = '<<A-GATE-DUMP>>';
const DUMP_CLOSE = '<<END-A-GATE-DUMP>>';
const BASELINE_DIR = S + '/baselines/sw/';
const SKIP_FILES = ['Main.dc.html', 'Rail.dc.html', 'Diary.dc.html'];
const A0_SKIP_FILES = ['Components.dc.html'];
const MARKERS = ['card', 'row', 'popover', 'message', 'panel-head', 'form', 'composer', 'confirm', 'header', 'strip', 'timeline', 'chips'];
const A1_EXEMPT = ['composer', 'header', 'timeline'];
const BAD_JUSTIFY = ['flex-end', 'end', 'right', 'center', 'space-between', 'space-around', 'space-evenly'];
const HARNESS_LABELS = [/^Preview(:| as\b)/, /^Time travel/, /^Reset preview/, /^Jump to /];
const CARD_LINK_COLOR = '#1f6f5c';
const FLOORS = { strip: 10, popover: 8, harness: 9, composer: 14, card: 25, form: 8, row: 9, 'panel-head': 8, header: 9, confirm: 2, chips: 1, timeline: 2, message: 2 };

const RANK = [
  [1, ['Cancel', 'Close', 'Skip for now', 'Stop editing']],
  [2, ['Open', 'Go to the approval', 'Show all', 'Edit', 'Edit the draft', 'Edit the request', 'Edit in', 'Export plan files', 'Reply in the thread', 'Check now', 'Open the project page', 'Fix the plan in', 'Split in']],
  [3, ['Snooze', 'Reject', 'Keep the draft', 'Keep ip_address', 'Ask for changes', 'Send summary to Daily', 'Turn off', 'Turn on', 'Pin as page', 'Not now', 'Add web-app only', 'Do not schedule', 'Do not retire', 'Cancel the invite']],
  [4, ['Approve', 'Apply', 'Done', 'Save', 'Send', 'Schedule', 'Confirm', 'Unblock with this change', 'Update node for the next attempt', 'Preview the import', 'Add both', 'Binding added, attach it', 'Start fresh', 'Start a fresh context', 'Sign off as Hoa', 'Contribute my machine', 'Review', 'Copy command', 'Resume', 'Run now', 'Restart from main', 'Continue on the node branch', 'Drop ip_address', 'Start attempt 2', 'Try again']],
  [5, ['Discard', 'Delete', 'Retire and apply', 'Override as success', 'Stop', '■', 'Stop Yumi', 'Cancel the reminder', 'Cancel the', 'Cancel this run', 'Confirm discard', 'Confirm override', 'Update, then restart']]
];
const rankOf = (label) => {
  for (const [r, ls] of RANK) if (ls.includes(label)) return r;
  let best = null;
  let len = 0;
  for (const [r, ls] of RANK) {
    for (const p of ls) {
      if (!label.startsWith(p) || p.length <= len) continue;
      const next = label.charAt(p.length);
      if (next && /[A-Za-z0-9]/.test(next) && /[A-Za-z0-9]$/.test(p)) continue;
      best = r;
      len = p.length;
    }
  }
  return best;
};

const OLD_LABEL = (l) => (/^Cancel (the|this) /.test(l) && l !== 'Cancel the invite') || l === 'Do not schedule' || l === 'Do not retire' ? 'Cancel' : l;

const css = (n) => {
  const out = {};
  String((n.attrs && n.attrs.style) || '').split(';').forEach((d) => {
    const i = d.indexOf(':');
    if (i > 0) out[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim().toLowerCase();
  });
  return out;
};
const visibleBorder = (c) => !!c.border && !/^(0|none)\b/.test(c.border);
const framed = (n) => {
  const c = css(n);
  return !!c['border-radius'] && (visibleBorder(c) || !!c.background) && !!(c.padding || c['min-height']);
};
const isAct = (n) => n.tag === 'button' || (n.tag === 'a' && framed(n));
const isHost = (n) => n.attrs && n.attrs['data-sc-host'] !== undefined;
const kidsThrough = (n) => n.kids.flatMap((k) => (k.text === undefined && isHost(k) ? kidsThrough(k) : [k]));
const txt = (n) => nav.text(n);
const hasAct = (n) => n.text === undefined && (isAct(n) || n.kids.some(hasAct));
const isTextSibling = (k) => (k.text !== undefined ? k.text.trim() !== '' : txt(k) !== '' && !hasAct(k));
const filledAct = (n) => {
  const c = css(n);
  return /^(#1f6f5c|#9a5b12)/.test(c.background || '') && /^(#fff|#ffffff)$/.test(c.color || '');
};

const isCard = (n) => n.tag === 'section' && !!css(n)['border-radius'];
const isExternal = (n) => n.attrs.target === '_blank' || /^https?:/.test(n.attrs.href || '');

const walk = (n, chain, fn) => {
  if (n.text !== undefined) return;
  fn(n, chain);
  n.kids.forEach((k) => walk(k, chain.concat([n]), fn));
};
const effParent = (chain) => {
  for (let i = chain.length - 1; i >= 0; i--) if (!isHost(chain[i])) return chain[i];
  return null;
};

const markerOf = (g, acts) => {
  const m = g.attrs['data-acts'];
  if (m !== undefined) return m;
  if (g.attrs['data-harness'] !== undefined || acts.every((a) => a.attrs['data-harness'] !== undefined)) return 'harness';
  return null;
};

const autoExempt = (g, ks, acts) => {
  if (acts.some((a) => a.attrs.role === 'tab')) return true;
  if (acts.every((a) => a.attrs['aria-pressed'] !== undefined)) return true;
  if (g.attrs.role === 'group' && acts.every((a) => a.attrs['aria-expanded'] !== undefined)) return true;
  if (acts.every((a) => css(a)['width'] === '100%')) return true;
  if (acts.length === 1 && !framed(acts[0])) {
    const sibling = ks.some((k) => k !== acts[0] && isTextSibling(k));
    if (sibling || acts[0].attrs['aria-expanded'] !== undefined) return true;
  }
  return false;
};

const dashed = (n) => /dashed/.test(css(n).border || '');
const harnessAct = (a) => dashed(a) || a.attrs['aria-pressed'] !== undefined || a.attrs.role === 'tab' || HARNESS_LABELS.some((re) => re.test(txt(a)));

const growOf = (c) => {
  if (c['flex-grow'] !== undefined) return parseFloat(c['flex-grow']);
  if (c.flex !== undefined) return parseFloat(c.flex);
  return 0;
};

const label = (acts) => acts.map(txt).join('|');

const checkA0 = (f, g, acts, marker, auto, fail) => {
  if (A0_SKIP_FILES.includes(f)) return;
  const dm = g.attrs['data-acts'];
  if (dm !== undefined && !MARKERS.includes(dm)) fail('A0', f, 'unknown data-acts "' + dm + '" acts=' + label(acts));
  if (!marker && !auto) fail('A0', f, 'unmarked group ' + g.tag + ' acts=' + label(acts));
  if (marker === 'harness') {
    const bad = acts.filter((a) => !harnessAct(a));
    if (bad.length) fail('A0', f, 'harness group holds a product act: ' + bad.map(txt).join('|'));
  }
};

const checkA1 = (f, g, chain, acts, ks, marker, auto, fail) => {
  if (auto || A1_EXEMPT.includes(marker)) return;
  const parents = [];
  for (let i = chain.length - 1; i >= 0; i--) { parents.push(chain[i]); if (!isHost(chain[i])) break; }
  const where = (marker || 'unmarked') + ' acts=' + label(acts);
  [g].concat(parents).forEach((n) => {
    const c = css(n);
    if (BAD_JUSTIFY.includes(c['justify-content'])) fail('A1', f, 'justify-content:' + c['justify-content'] + ' on ' + (n === g ? 'group' : 'parent') + ' ' + where);
    if (c['flex-direction'] === 'row-reverse') fail('A1', f, 'row-reverse on ' + (n === g ? 'group' : 'parent') + ' ' + where);
  });
  [g].concat(acts).forEach((n) => {
    const c = css(n);
    if (c['margin-left'] === 'auto' || c.float === 'right') fail('A1', f, 'margin-left:auto or float:right on ' + (n === g ? 'group' : 'act') + ' ' + where);
  });
  const parent = effParent(chain);
  if (!parent) return;
  const sibs = kidsThrough(parent).filter((k) => k !== g && !isAct(k));
  const texts = sibs.filter(isTextSibling);
  if (marker === 'row' && texts.length && css(parent)['flex-direction'] !== 'column') fail('A1', f, 'row group beside text needs flex-direction:column on the parent ' + where);
  texts.filter((k) => k.text === undefined && k.tag === 'span' && growOf(css(k)) >= 1).forEach((k) => fail('A1', f, 'sibling text span grows (flex-grow>=1) ' + where));
};

const checkA2 = (f, acts, marker, fail) => {
  const ranks = acts.map((a) => rankOf(txt(a)));
  const known = ranks.filter((r) => r !== null);
  if (known.some((r, i) => i && r < known[i - 1])) fail('A2', f, (marker || 'unmarked') + ' acts=' + label(acts) + ' ranks=' + ranks.join(','));
};

const trailingOk = (s) => {
  if (s.text !== undefined) return s.text.trim() === '';
  const a = s.attrs;
  if (a.role === 'status' || a['data-acts'] === 'confirm' || a['data-harness'] !== undefined) return true;
  if (txt(s) === '' && !hasAct(s)) return true;
  return !hasAct(s) && s.kids.every(trailingOk);
};

const cardGroups = (card) => {
  const out = [];
  const visit = (n) => {
    n.kids.forEach((k) => {
      if (k.text !== undefined) return;
      if (isCard(k)) return;
      if (k.attrs['data-acts'] === 'card') out.push(k);
      visit(k);
    });
  };
  visit(card);
  return out;
};

const unmarkedGroups = (card) => {
  const out = [];
  const visit = (n) => {
    n.kids.forEach((k) => {
      if (k.text !== undefined || isCard(k)) return;
      const ks = kidsThrough(k);
      const acts = ks.filter(isAct);
      if (acts.length && k.attrs['data-acts'] === undefined && !markerOf(k, acts) && !autoExempt(k, ks, acts)) out.push(k);
      visit(k);
    });
  };
  visit(card);
  return out;
};

const pathTo = (card, target) => {
  let found = null;
  const visit = (n, chain) => {
    if (found || n.text !== undefined) return;
    if (n === target) { found = chain.concat([n]); return; }
    n.kids.forEach((k) => visit(k, chain.concat([n])));
  };
  visit(card, []);
  return found;
};

const holdsMarked = (n, pred) => {
  let hit = false;
  walk(n, [], (x) => { if (pred(x)) hit = true; });
  return hit;
};

const checkA3 = (f, root, fail) => {
  walk(root, [], (card) => {
    if (!isCard(card)) return;
    const groups = cardGroups(card);
    const hasRef = holdsMarked(card, (x) => x.attrs['data-links'] === 'ref');
    if (groups.length > 1) fail('A3', f, 'card holds ' + groups.length + ' data-acts="card" groups');
    if (hasRef && !groups.some((g) => kidsThrough(g).some((a) => isAct(a) && framed(a)))) fail('A3', f, 'card has a ref link line and no framed act in its card group');
    unmarkedGroups(card).forEach((g) => {
      const gc = css(g);
      const labels = label(kidsThrough(g).filter(isAct));
      if (gc.background && gc.background !== css(card).background) fail('A3', f, 'unmarked action row background ' + gc.background + ' acts=' + labels);
      if (gc['border-top'] && !/^(0|none)\b/.test(gc['border-top'])) fail('A3', f, 'unmarked action row border-top acts=' + labels);
    });
    groups.forEach((g) => {
      const p = pathTo(card, g);
      for (let i = p.length - 1; i > 0; i--) {
        const sibs = p[i - 1].kids;
        sibs.slice(sibs.indexOf(p[i]) + 1).filter((s) => !trailingOk(s)).forEach((s) => {
          fail('A3', f, 'a block follows the card group: ' + (s.text !== undefined ? 'text' : s.tag + ' "' + txt(s).slice(0, 40) + '"') + ' (group acts=' + label(kidsThrough(g).filter(isAct)) + ')');
        });
      }
      const gc = css(g);
      const cardBg = css(card).background;
      if (gc.background && gc.background !== cardBg) fail('A3', f, 'card group background ' + gc.background + ' acts=' + label(kidsThrough(g).filter(isAct)));
      if (gc['border-top'] && !/^(0|none)\b/.test(gc['border-top'])) fail('A3', f, 'card group border-top acts=' + label(kidsThrough(g).filter(isAct)));
    });
  });
  walk(root, [], (n, chain) => {
    if (n.attrs['data-links'] !== 'ref' && n.attrs['data-acts'] !== 'card') return;
    const card = chain.slice().reverse().find(isCard);
    if (!card || n.attrs['data-links'] !== 'ref') return;
    const g = cardGroups(card)[0];
    if (!g) return;
    const p = pathTo(card, g);
    const q = pathTo(card, n);
    for (let i = 1; i < Math.min(p.length, q.length); i++) {
      if (p[i] !== q[i]) { if (p[i - 1].kids.indexOf(q[i]) > p[i - 1].kids.indexOf(p[i])) fail('A3', f, 'ref link line follows the card group'); break; }
    }
  });
};

const anchorsIn = (n) => {
  const out = [];
  walk(n, [], (x) => { if (x.tag === 'a') out.push(x); });
  return out;
};

const inlineAnchor = (a, chain) => {
  const parent = effParent(chain);
  if (!framed(a) && chain.some((x) => /^(li|td|th)$/.test(x.tag) || /^(row|cell|gridcell|listitem)$/.test(x.attrs.role || ''))) return true;
  return !!parent && kidsThrough(parent).some((k) => k !== a && isTextSibling(k));
};

const checkA4 = (f, root, fail) => {
  walk(root, [], (n) => {
    if (n.attrs['data-acts'] === 'card') {
      anchorsIn(n).filter((a) => !framed(a)).forEach((a) => fail('A4', f, 'unframed link in a card action row: "' + txt(a) + '"'));
      if (!kidsThrough(n).some((a) => isAct(a))) fail('A4', f, 'card action row holds no framed act');
    }
    if (n.attrs['data-links'] === 'ref') {
      anchorsIn(n).forEach((a) => {
        const c = css(a);
        const bad = [];
        if (framed(a)) bad.push('framed');
        if (c.color !== CARD_LINK_COLOR) bad.push('color ' + c.color);
        if (!/underline/.test(c['text-decoration'] || '')) bad.push('no underline');
        if (bad.length) fail('A4', f, 'reference link "' + txt(a) + '": ' + bad.join(', '));
      });
    }
  });
  walk(root, [], (a) => {
    if (a.tag !== 'a') return;
    const href = a.attrs.href;
    if (href === '#' && a.attrs['data-nav'] === undefined && !isExternal(a) && (a.on.Click || /^(Pin|New|Edit)\b/.test(txt(a)))) fail('A4', f, 'state act as <a href="#">: "' + txt(a) + '"');
  });
  walk(root, [], (card, chain) => {
    if (!isCard(card)) return;
    if (cardGroups(card).length) return;
    const found = [];
    const visit = (n, ch) => {
      if (n.text !== undefined || (n !== card && isCard(n))) return;
      if (n.tag === 'a' && !inlineAnchor(n, ch) && !ch.some((x) => x !== card && (x.attrs['data-links'] === 'ref' || x.attrs['data-acts'] !== undefined || x.tag === 'nav'))) found.push(n);
      n.kids.forEach((k) => visit(k, ch.concat([n])));
    };
    visit(card, [card]);
    found.forEach((a) => fail('A4', f, 'card has no action row and holds a stand-alone link "' + txt(a) + '"'));
  });
};

const inspect = (f, state, root, sink) => {
  const fail = (rule, file, detail) => sink.fails.push({ rule, file, detail, state });
  walk(root, [], (g, chain) => {
    if (g.tag === 'root') return;
    const ks = kidsThrough(g);
    const acts = ks.filter(isAct);
    if (!acts.length) return;
    const marker = markerOf(g, acts);
    const auto = autoExempt(g, ks, acts) || chain.some((x) => x.tag === 'nav');
    if (marker) {
      sink.pairs = sink.pairs || new Set();
      if (!sink.pairs.has(f + '|' + marker)) { sink.pairs.add(f + '|' + marker); sink.counts[marker] = (sink.counts[marker] || 0) + 1; }
    }
    sink.groups.push({ file: f, state, labels: acts.map((a) => OLD_LABEL(txt(a))).sort().join('|'), filled: acts.filter(filledAct).map((a) => OLD_LABEL(txt(a))).sort().join('|') });
    checkA0(f, g, acts, marker, auto, fail);
    checkA1(f, g, chain, acts, ks, marker, auto, fail);
    checkA2(f, acts, marker, fail);
  });
  checkA3(f, root, fail);
  checkA4(f, root, fail);
};

const compareA5 = (current, baseline, sink) => {
  const base = {};
  baseline.forEach((g) => { const k = g.file + '\u0000' + g.state + '\u0000' + g.labels; (base[k] = base[k] || new Set()).add(g.filled); });
  let matched = 0;
  current.forEach((g) => {
    const k = g.file + '\u0000' + g.state + '\u0000' + g.labels;
    if (!base[k]) return;
    matched++;
    if (!base[k].has(g.filled)) sink.fails.push({ rule: 'A5', file: g.file, detail: 'filled set changed in "' + g.state + '" labels=' + g.labels + ' filled=[' + g.filled + '] was [' + [...base[k]].join(' / ') + ']', state: g.state });
  });
  sink.unmatched = current.length - matched;
  return matched;
};

const clickNode = (n) => n.on.Click({ currentTarget: {}, target: {}, preventDefault() {}, stopPropagation() {} });
const mountWith = (f, props) => {
  const b = nav.board(f);
  global.location = { search: '', hash: '', href: f };
  const c = new b.C(props || {});
  c.__nav = { file: f, tree: b.tree };
  return c;
};
const expanders = (c) => nav.find(c, (n) => n.tag === 'button' && n.attrs['aria-expanded'] === 'false' && n.on.Click);
const confirmOpeners = (c) => nav.find(c, (n) => n.tag === 'button' && n.attrs['aria-pressed'] === undefined && n.attrs['aria-expanded'] === undefined && n.on.Click && rankOf(txt(n)) === 5);

const SAMPLES = {
  'NeedsRow.dc.html': ['blocked', 'reminder', 'approval', 'inbox'].map((s) => ({ sample: s })),
  'ItemCard.dc.html': ['blocked', 'merge', 'linkupdate'].flatMap((v) => ['open', 'resolved'].map((s) => ({ variant: v, sample: s }))),
  'ApprovalCard.dc.html': ['agent', 'node'].map((v) => ({ variant: v }))
};

const statesOf = (f, errors) => {
  const out = [];
  const add = (name, make) => out.push({ name, make });
  const def = () => mountWith(f, {});
  add('default', def);
  const pressed = nav.find(def(), (n) => n.tag === 'button' && n.attrs['aria-pressed'] !== undefined).map(txt);
  const occ = (labels) => labels.map((l, i) => l + '#' + labels.slice(0, i).filter((x) => x === l).length);
  occ(pressed).forEach((n, i) => add('press ' + n, () => { const c = def(); nav.click(c, pressed[i]); return c; }));
  const scenarios = def().scenarioList || [];
  const seeded = (key) => () => { const c = def(); if (typeof c.pick === 'function') c.pick(key); else c.setState(c.seed(key, c.state.where)); nav.flush(); return c; };
  scenarios.forEach((o) => add('seed ' + o.key, seeded(o.key)));
  const bases = [{ name: 'default', make: def }].concat(scenarios.map((o) => ({ name: 'seed ' + o.key, make: seeded(o.key) })));
  (SAMPLES[f] || []).forEach((p) => bases.push({ name: 'sample ' + JSON.stringify(p), make: () => mountWith(f, p) }));
  (SAMPLES[f] || []).forEach((p) => add('sample ' + JSON.stringify(p), () => mountWith(f, p)));
  bases.forEach((b) => {
    let expNames = [];
    let confNames = [];
    try { expNames = occ(expanders(b.make()).map(txt)); confNames = occ(confirmOpeners(b.make()).map(txt)); } catch (e) { errors.push(f + ' ' + b.name + ': ' + e.message); }
    expNames.forEach((n, i) => add(b.name + ' expand ' + n, () => { const c = b.make(); clickNode(expanders(c)[i]); nav.flush(); return c; }));
    confNames.forEach((n, i) => add(b.name + ' confirm ' + n, () => { const c = b.make(); clickNode(confirmOpeners(c)[i]); nav.flush(); return c; }));
  });
  return out;
};

const listFiles = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.dc.html') && !SKIP_FILES.includes(f));

const collect = () => {
  const sink = { fails: [], counts: {}, groups: [], errors: [], states: 0 };
  listFiles().forEach((f) => {
    let states;
    try { states = statesOf(f, sink.errors); } catch (e) { sink.errors.push(f + ': ' + e.message); return; }
    states.forEach((s) => {
      try { inspect(f, s.name, nav.dom(s.make()), sink); sink.states++; } catch (e) { sink.errors.push(f + ' ' + s.name + ': ' + e.message); }
    });
  });
  return sink;
};

const el = (tag, attrs, kids, on) => ({ tag, attrs: attrs || {}, kids: kids || [], on: on || {} });
const tx = (s) => ({ text: s });
const BTN = 'border:1px solid #1f6f5c;border-radius:8px;padding:6px 12px;min-height:32px;';
const FILL = 'background:#1f6f5c;color:#fff;';
const btn = (l, extra, attrs) => el('button', Object.assign({ type: 'button', style: BTN + (extra || '') }, attrs || {}), [tx(l)]);
const card = (kids, style) => el('section', { style: 'border:1px solid #cfd8d3;border-radius:10px;background:#fff;' + (style || '') }, kids);
const actionRow = (kids, style, attrs) => el('div', Object.assign({ 'data-acts': 'card', style: 'display:flex;gap:8px;' + (style || '') }, attrs || {}), kids);
const root = (kids) => el('root', {}, kids);

const PROBES = [
  ['P-A0a', 'A0', () => root([card([el('div', {}, [btn('Open'), btn('Approve')])])])],
  ['P-A0b', 'A0', () => root([el('div', { 'data-harness': '' }, [btn('Reject'), btn('Approve')])])],
  ['P-A1', 'A1', () => root([card([actionRow([btn('Reject'), btn('Approve')], 'justify-content:space-between')])])],
  ['P-A2', 'A2', () => root([card([actionRow([btn('Approve', FILL), btn('Reject')])])])],
  ['P-A3', 'A3', () => root([card([actionRow([btn('Approve', FILL)], 'background:#eef1ee')])])],
  ['P-A3d', 'A3', () => root([card([actionRow([btn('Approve', FILL)], 'border-top:1px solid #d9ded9')])])],
  ['P-A3c', 'A3', () => root([card([actionRow([btn('Approve', FILL)]), el('div', {}, [tx('Next steps after the action row')])])])],
  ['P-A4a', 'A4', () => root([card([el('div', {}, [el('a', { href: 'Plan.dc.html', style: 'color:#1f6f5c' }, [tx('Open the plan')])])])])],
  ['P-A4b', 'A4', () => root([card([el('div', {}, [tx('Pin it ')]), el('a', { href: '#' }, [tx('Pin as page')])])])],
  ['P-A4c', 'A4', () => root([card([actionRow([el('a', { href: 'Plan.dc.html', style: 'color:#1f6f5c' }, [tx('Open the plan')])])])])],
  ['P-A1c', 'A1', () => root([el('div', { style: 'display:flex' }, [el('span', {}, [tx('Row text')]), el('div', { 'data-acts': 'row', style: 'display:flex' }, [btn('Reject'), btn('Approve')])])])],
  ['P-A1d', 'A1', () => root([el('div', { style: 'display:flex;flex-direction:column' }, [el('span', { style: 'flex:1 1 320px' }, [tx('Row text')]), el('div', { 'data-acts': 'row', style: 'display:flex' }, [btn('Reject'), btn('Approve')])])])],
  ['P-A3e', 'A3', () => root([card([actionRow([btn('Reject')]), el('div', { 'data-acts': 'confirm' }, [actionRow([btn('Approve', FILL)])])])])],
  ['P-A4d', 'A4', () => root([card([el('div', { 'data-links': 'ref' }, [el('a', { href: 'x.html', style: 'color:#2d5878;text-decoration:underline' }, [tx('Source')])]), actionRow([btn('Open')])])])],
  ['P-A3b', 'A3', () => root([card([actionRow([btn('Open')]), el('div', { 'data-links': 'ref' }, [el('a', { href: 'x.html', style: 'color:#1f6f5c;text-decoration:underline' }, [tx('Source')])])])])]
];
const PASS_PROBES = [
  ['P-A1b', () => root([el('div', { role: 'group' }, [el('button', { type: 'button', role: 'tab', style: 'justify-content:space-between' }, [tx('By state')]), el('button', { type: 'button', role: 'tab' }, [tx('By repository')])])])],
  ['P-OK2', () => root([card([actionRow([btn('Reject'), btn('Approve', FILL)]), el('div', {}, [el('div', { role: 'status' }, [tx('Approved')])])])])],
  ['P-OK', () => root([card([el('div', {}, [tx('Body')]), el('div', { 'data-links': 'ref' }, [el('a', { href: 'x.html', style: 'color:#1f6f5c;text-decoration:underline' }, [tx('Source')])]), actionRow([btn('Reject'), btn('Approve', FILL)]), el('div', { role: 'status' }, [tx('Approved')])])])]
];

const probeFails = (build) => {
  const sink = { fails: [], counts: {}, groups: [], errors: [] };
  inspect('probe.dc.html', 'probe', build(), sink);
  return sink.fails;
};

const probes = () => {
  const results = PROBES.map(([id, rule, build]) => ({ id, ok: probeFails(build).some((x) => x.rule === rule) }));
  PASS_PROBES.forEach(([id, build]) => results.push({ id, ok: probeFails(build).length === 0 }));
  const group = (filledLabel) => ({ file: 'p.dc.html', state: 'default', labels: 'Approve|Reject', filled: filledLabel });
  const sink = { fails: [] };
  compareA5([group('Reject')], [group('Approve')], sink);
  results.push({ id: 'P-A5', ok: sink.fails.length === 1 });
  const same = { fails: [] };
  compareA5([group('Approve')], [group('Approve')], same);
  results.push({ id: 'P-A5b', ok: same.fails.length === 0 });
  return results;
};

const baselineGroups = () => {
  if (path.resolve(DIR) === path.resolve(BASELINE_DIR)) return null;
  const out = execFileSync(process.execPath, [__filename, '--dump'], { env: Object.assign({}, process.env, { KD_DIR: BASELINE_DIR }), maxBuffer: 512 * 1024 * 1024 });
  const text = out.toString();
  const from = text.indexOf(DUMP_OPEN);
  const to = text.indexOf(DUMP_CLOSE);
  if (from < 0 || to < from) throw new Error('baseline dump delimiters missing');
  return JSON.parse(text.slice(from + DUMP_OPEN.length, to));
};

const group = (fails) => {
  const seen = new Map();
  fails.forEach((x) => {
    const k = x.rule + '|' + x.file + '|' + x.detail;
    if (!seen.has(k)) seen.set(k, { rule: x.rule, file: x.file, detail: x.detail, states: 0 });
    seen.get(k).states++;
  });
  return [...seen.values()].sort((a, b) => a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.detail.localeCompare(b.detail));
};

const report = (opts) => {
  const out = { probeFailures: 0, aFailures: 0, floorFailures: 0, list: [] };
  const pr = probes();
  pr.forEach((p) => console.log((p.ok ? 'PASS ' : 'FAIL ') + p.id + (p.ok ? '' : ' probe did not behave as expected')));
  out.probeFailures = pr.filter((p) => !p.ok).length;
  const sink = collect();
  const base = baselineGroups();
  let matched = 0;
  if (base) matched = compareA5(sink.groups, base, sink);
  const grouped = group(sink.fails);
  grouped.forEach((x) => console.log('FAIL ' + x.rule + '|' + x.file + '|' + x.detail + (x.states > 1 ? ' (x' + x.states + ' states)' : '')));
  ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((r) => {
    const n = grouped.filter((x) => x.rule === r).length;
    console.log((n ? (opts.gateOn ? 'FAIL ' : 'REPORT ') : 'PASS ') + r + ' ' + n + ' failure(s)' + (n && !opts.gateOn ? ' (report mode)' : ''));
  });
  console.log('A-gate states=' + sink.states + ' groups=' + sink.groups.length + ' stateErrors=' + sink.errors.length + ' a5Matched=' + (base ? matched : 'skipped (baseline run)') + ' a5Unmatched=' + (base ? sink.unmatched : 'skipped'));
  sink.errors.slice(0, 40).forEach((e) => console.log('     state error: ' + e));
  const floorBad = Object.keys(FLOORS).filter((m) => (sink.counts[m] || 0) < FLOORS[m]);
  console.log('A-gate files per marker ' + JSON.stringify(sink.counts));
  floorBad.forEach((m) => console.log('FAIL FLOOR|' + m + '|saw ' + (sink.counts[m] || 0) + ' groups, floor ' + FLOORS[m]));
  out.aFailures = grouped.length;
  out.floorFailures = floorBad.length;
  out.list = grouped;
  return out;
};

if (require.main === module && process.argv.includes('--dump')) {
  process.stdout.write(DUMP_OPEN + JSON.stringify(collect().groups) + DUMP_CLOSE);
}

module.exports = { report, probes, inspect, compareA5, collect, rankOf, FLOORS };
