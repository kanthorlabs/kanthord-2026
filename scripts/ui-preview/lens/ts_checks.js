const fs = require('fs');
const nav = require('./h_nav.js');

const DIR = process.env.KD_DIR || require('path').join(__dirname, '..') + '/kd-ui/project/';
const STRICT = process.argv.includes('--strict');
const LIVE_DAY = process.env.TS_LIVE_DAY || '2026-12-05';
const TYPES = ['post', 'state', 'act', 'obj', 'plan', 'run', 'since', 'day'];
const FLOORS = { post: 150, state: 90, act: 60, plan: 40, since: 20, run: 15, day: 30 };
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86400000;

const TS0_PATTERNS = [
  /\b\d{1,2}:\d\d\b/,
  /\b\d+[hms]\b/,
  /\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/,
  /\b(since|to|merged|on) (Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b(?! \d)/
];
const RECURRENCE = [/every (day|weekday|\w+day) \d\d:\d\d/g, /at \d\d:\d\d on /g];
const CRON = /(?:[\d*/,-]+ ){4}[\d*/,-]+/g;
const TS7_PATTERNS = [/\b\d+ ?(min|minutes?|hours?|h|m|s) ago\b/, /\bjust now\b/, /\bToday \d\d:\d\d\b/, /\btomorrow \d\d:\d\d\b/];
const CLOCK_RE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?([+-]\d\d:\d\d|Z)$/;
const DATE_RE = /^\d{4}-\d\d-\d\d$/;
const WEEK_RE = /^\d{4}-W\d\d$/;
const DURATION_RE = /^PT(\d+H)?(\d+M)?(\d+S)?$/;
const VISIBLE_DURATION_RE = /^\d+s$|^\d+m \d+s$|^\d+h \d+m \d+s$/;
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

const isPassedRow = (n) => is(n, 'data-row', 'passed') || is(n, 'data-row', 'decided');
const has = (n, k) => n.attrs && n.attrs[k] !== undefined;
const is = (n, k, v) => n.attrs && n.attrs[k] === v;
const dayStamp = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d); };
const weekdayOf = (iso) => WEEKDAYS[new Date(dayStamp(iso)).getUTCDay()];
const dayOfMonth = (iso) => Number(iso.slice(8, 10));
const monthOf = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1];
const pad = (n) => String(n).padStart(2, '0');

function flatten(root) {
  const texts = [];
  const visit = (n, anc, parent) => {
    if (n.text !== undefined) {
      const idx = parent.kids.indexOf(n);
      texts.push({ node: n, anc, prev: idx > 0 ? parent.kids[idx - 1] : null });
      return;
    }
    const here = anc.concat([n]);
    n.kids.forEach((k) => visit(k, here, n));
  };
  visit(root, [], { kids: [root] });
  return texts;
}

function timesOf(entry) {
  const segs = entry.node.segments || [];
  return segs.map((sg, index) => (sg.time ? { sg, index } : null)).filter(Boolean).map(({ sg, index }) => ({
    time: sg.time,
    index,
    before: segs.slice(0, index).map((x) => (x.text !== undefined ? x.text : x.time.text)).join(''),
    after: segs.slice(index + 1).map((x) => (x.text !== undefined ? x.text : x.time.text)).join(''),
    entry
  }));
}

function exempt(anc) {
  return anc.some((a) => ['input', 'textarea', 'code'].includes(a.tag) || has(a, 'data-not-ts') || has(a, 'data-harness') || is(a, 'data-bubble', 'human'));
}

function checkTree(root, opts) {
  opts = opts || {};
  const liveDay = opts.liveDay || LIVE_DAY;
  const fails = [];
  const counts = Object.fromEntries(TYPES.map((t) => [t, 0]));
  const fail = (id, msg) => fails.push({ id, msg });
  const texts = flatten(root);
  const flatNodes = [];
  const walkAnchor = (n, scope, state) => {
    if (n.text !== undefined) { flatNodes.push({ node: n, anchor: state.get(scope) }); return; }
    const sc = n.tag === 'main' ? n : scope;
    if (!state.has(sc)) state.set(sc, null);
    n.kids.forEach((k) => walkAnchor(k, sc, state));
    if (has(n, 'data-divider')) {
      const found = [];
      const collect = (m) => { if (m.text !== undefined) { (m.segments || []).forEach((s) => { if (s.time) found.push(s.time); }); } else m.kids.forEach(collect); };
      collect(n);
      if (found[0] && found[0].attrs.datetime) state.set(sc, found[0].attrs.datetime.slice(0, 10));
    }
  };
  walkAnchor(root, root, new Map());
  const anchorOfNode = new Map(flatNodes.map((x) => [x.node, x.anchor]));

  const allTimes = [];
  texts.forEach((entry) => {
    if (entry.node.segments) timesOf(entry).forEach((t) => allTimes.push(t));
    const textSegs = entry.node.segments ? entry.node.segments.filter((s) => s.text !== undefined).map((s) => s.text) : [entry.node.text];
    if (!exempt(entry.anc)) {
      textSegs.forEach((seg) => {
        let probe = seg;
        RECURRENCE.forEach((re) => { probe = probe.replace(re, ' '); });
        probe = probe.replace(CRON, ' ');
        const hit = TS0_PATTERNS.map((re) => probe.match(re)).find(Boolean);
        if (hit) fail('TS0', 'uncovered "' + hit[0] + '" in "' + seg.trim() + '"');
        const age = TS7_PATTERNS.map((re) => probe.match(re)).find(Boolean);
        if (age) fail('TS7', 'relative age "' + age[0] + '" in "' + seg.trim() + '"');
      });
    }
  });

  const senderPosts = new Map();
  const msgCounts = new Map();
  const statusActs = new Map();
  const rowCounts = new Map();
  const lineCounts = new Map();
  allTimes.forEach((t) => {
    const { time, before, after, entry } = t;
    const attrs = time.attrs;
    const type = attrs['data-ts'];
    const dt = attrs.datetime || '';
    const visible = time.text.trim();
    const anc = entry.anc;
    const label = type + ' "' + visible + '"';
    const typeOk = TYPES.includes(type);
    if (typeOk) counts[type]++;
    const dtKind = CLOCK_RE.test(dt) ? 'clock' : DATE_RE.test(dt) ? 'date' : WEEK_RE.test(dt) ? 'week' : DURATION_RE.test(dt) && dt !== 'PT' ? 'duration' : null;

    if (!typeOk) fail('TS1', 'data-ts "' + type + '" on "' + visible + '"');
    if (!dt) fail('TS1', 'empty datetime on ' + label);
    else if (!dtKind) fail('TS1', 'datetime "' + dt + '" has no valid form on ' + label);
    else if (dtKind === 'clock') {
      const m = visible.match(/\b(\d\d):(\d\d)\b/);
      if (m && (m[1] !== dt.slice(11, 13) || m[2] !== dt.slice(14, 16))) fail('TS1', 'visible clock differs from datetime ' + dt + ' on ' + label);
      const wd = visible.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/);
      if (wd && wd[1] !== weekdayOf(dt)) fail('TS1', 'visible weekday differs from datetime ' + dt + ' on ' + label);
    } else if (dtKind === 'date') {
      const wd = visible.match(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/);
      if (wd && wd[1] !== weekdayOf(dt)) fail('TS1', 'visible weekday differs from datetime ' + dt + ' on ' + label);
    } else if (dtKind === 'duration') {
      const d = dt.match(DURATION_RE);
      const secs = (Number(d[1] ? d[1].slice(0, -1) : 0) * 3600) + (Number(d[2] ? d[2].slice(0, -1) : 0) * 60) + Number(d[3] ? d[3].slice(0, -1) : 0);
      const v = visible.match(/^(?:(\d+)h )?(?:(\d+)m )?(?:(\d+)s)?$/);
      if (v) { const vs = Number(v[1] || 0) * 3600 + Number(v[2] || 0) * 60 + Number(v[3] || 0); if (vs !== secs) fail('TS1', 'visible duration differs from datetime ' + dt + ' on ' + label); }
    }

    const inSender = anc.some((a) => has(a, 'data-sender'));
    const inFooter = anc.some((a) => has(a, 'data-footer'));
    const statusAnc = anc.filter((a) => is(a, 'role', 'status'));
    const inStatus = statusAnc.length > 0;
    const inTitle = anc.some((a) => HEADINGS.has(a.tag) || is(a, 'data-zone', 'title'));
    const lineText = (before + visible + after);

    if (type === 'post') {
      if (!inSender) fail('TS2', 'post outside [data-sender]: ' + label);
      else { const s = anc.filter((a) => has(a, 'data-sender')).pop(); senderPosts.set(s, (senderPosts.get(s) || 0) + 1); }
    }
    if (type === 'state') {
      if (!inFooter) fail('TS2', 'state outside [data-footer]: ' + label);
      else if (before !== 'From KanthorD state at ' || after !== '') fail('TS2', 'footer text is not "From KanthorD state at <time>": "' + lineText + '"');
    }
    if (type === 'act') {
      const request = anc.some((a) => has(a, 'data-request-line'));
      const passed = anc.some(isPassedRow);
      const rowKind = anc.filter(isPassedRow).pop();
      if (!request && rowKind && !hasActPredecessor(rowKind, entry, before)) fail('TS2', 'act of a ' + rowKind.attrs['data-row'] + ' row has no ' + (is(rowKind, 'data-row', 'passed') ? 'StatusIcon' : 'receipt head') + ' before it: ' + label);
      if (!request) {
        if (inStatus) { if (after.trim() !== '' || !lastTextOf(statusAnc[statusAnc.length - 1], entry.node)) fail('TS2', 'act is not the last segment of its receipt: ' + label); }
        else if (!passed) fail('TS2', 'act outside [role="status"], a Passed row and [data-request-line]: ' + label);
        else if (after.trim() !== '' && !isLastInRow(anc, entry.node)) fail('TS2', 'act is not at the end of its Passed row: ' + label);
      }
    }
    if (type === 'since' && !/(since |Since |[Ss]ince your last message at )$/.test(before)) fail('TS2', 'since time lacks its label: "' + (before + visible).trim() + '"');
    if (type === 'run') {
      const inProgress = anc.some((a) => has(a, 'data-progress'));
      const afterIcon = entry.prev && has(entry.prev, 'data-sc-host') && before.replace(/\s*·\s*$/, '').trim() === '';
      const labelled = /(works |Works |started |last answer )$/.test(before) || /\S · $/.test(before);
      if (!inProgress && !afterIcon && !labelled) fail('TS2', 'run time has no state before it: "' + (before + visible).trim() + '"');
    }
    if (type === 'obj') {
      const inFixedZone = inSender || inFooter || inStatus;
      const listRow = anc.some((a) => ['li', 'tr', 'td'].includes(a.tag) || is(a, 'role', 'listitem'));
      if (inFixedZone) fail('TS2', 'obj inside a sender line, a footer or a receipt: ' + label);
      else if (before.trim() === '' && !listRow) fail('TS2', 'obj has no event before it: ' + label);
    }
    if (type === 'plan') {
      if (inSender || inFooter) fail('TS2', 'plan inside a sender line or a footer: ' + label);
      else if (inStatus && after.trim() === '' && lastTextOf(statusAnc[statusAnc.length - 1], entry.node)) fail('TS2', 'plan is the last segment of a receipt: ' + label);
    }
    if (type === 'day') {
      const marker = anc.some((a) => has(a, 'data-marker'));
      if (dtKind === 'clock' && !marker) fail('TS2', 'day time with a clock outside [data-marker]: ' + label);
    }

    if (inTitle && typeOk) {
      if (['post', 'state', 'act', 'run', 'obj'].includes(type)) fail('TS3', type + ' time in a title: ' + label);
      else if (type === 'plan' && !/ to $/.test(before)) fail('TS3', 'plan time in a title without "to": "' + (before + visible).trim() + '"');
      else if (type === 'day' && dtKind === 'clock') fail('TS3', 'day time with a clock in a title: ' + label);
    }

    const anchor = anchorOfNode.get(entry.node) || liveDay;
    if (dtKind === 'clock' || dtKind === 'date') {
      const sameYear = dt.slice(0, 4) === anchor.slice(0, 4);
      const full = dtKind === 'clock' ? 'Ddd D Mon' + (sameYear ? '' : ' YYYY') + ' HH:MM' : 'Ddd D Mon' + (sameYear ? '' : ' YYYY');
      const fullText = weekdayOf(dt) + ' ' + dayOfMonth(dt) + ' ' + monthOf(dt) + (sameYear ? '' : ' ' + dt.slice(0, 4)) + (dtKind === 'clock' ? ' ' + dt.slice(11, 16) : '');
      let expected;
      if (dtKind === 'date') expected = fullText;
      else {
        const diff = Math.round((dayStamp(anchor) - dayStamp(dt)) / DAY_MS);
        const clock = dt.slice(11, 16);
        if (diff === 0) expected = clock;
        else if (diff >= 1 && diff <= 6) expected = weekdayOf(dt) + ' ' + clock;
        else expected = fullText;
      }
      if (dtKind === 'clock' && (type === 'post' || type === 'state')) {
        if (!/^\d\d:\d\d$/.test(visible)) fail('TS4', type + ' time must read HH:MM, got "' + visible + '" (anchor ' + anchor + ')');
      } else if (visible !== expected) fail('TS4', label + ' reads "' + visible + '", expected "' + expected + '" (anchor ' + anchor + ', form ' + full + ')');
    }

    if (type === 'run' && dtKind === 'duration' && !VISIBLE_DURATION_RE.test(visible)) fail('TS6', 'run duration "' + visible + '" is not Ns, Nm Ns or Nh Nm Ns');

    const msg = anc.filter((a) => has(a, 'data-msg')).pop();
    if (msg && (type === 'post' || type === 'state')) {
      const m = msgCounts.get(msg) || { post: 0, state: 0 };
      m[type]++;
      msgCounts.set(msg, m);
    }
    if (statusAnc.length && type === 'act') { const r = statusAnc[statusAnc.length - 1]; statusActs.set(r, (statusActs.get(r) || 0) + 1); }
    const row = anc.filter((a) => ['li', 'tr'].includes(a.tag) || is(a, 'role', 'listitem')).pop();
    const bump = (map, key) => { const m = map.get(key) || {}; m[type] = (m[type] || 0) + 1; map.set(key, m); };
    if (row) bump(rowCounts, row);
    bump(lineCounts, entry.node);
  });

  senderPosts.forEach((n) => { if (n !== 1) fail('TS2', 'a [data-sender] holds ' + n + ' post times'); });
  anc_senders(texts).forEach((s) => { if (!senderPosts.has(s)) fail('TS2', 'a [data-sender] holds no post time'); });
  msgCounts.forEach((m) => { if (m.post > 1) fail('TS5', 'a [data-msg] holds ' + m.post + ' post times'); if (m.state > 1) fail('TS5', 'a [data-msg] holds ' + m.state + ' state times'); });
  statusActs.forEach((n) => { if (n > 1) fail('TS5', 'a receipt holds ' + n + ' act times'); });
  [rowCounts, lineCounts].forEach((map) => map.forEach((m) => Object.entries(m).forEach(([type, n]) => { if (type !== 'plan' && n > 1) fail('TS5', 'a row or line holds ' + n + ' ' + type + ' times'); })));

  dividerBeforeFirstMessage(root).forEach((x) => fail(x.id, x.msg));

  return { fails, counts };
}

function dividerBeforeFirstMessage(root) {
  const fails = [];
  const walkMain = (n) => {
    if (n.text !== undefined) return;
    if (n.tag === 'main') {
      let first = null;
      const order = (m) => {
        if (m.text !== undefined || first) return;
        if (has(m, 'data-divider')) { first = 'divider'; return; }
        if (has(m, 'data-msg') || has(m, 'data-sender') || has(m, 'data-bubble')) { first = 'message'; return; }
        m.kids.forEach(order);
      };
      order(n);
      if (first === 'message') fails.push({ id: 'F2', msg: 'a transcript holds a message before its first day divider' });
      return;
    }
    n.kids.forEach(walkMain);
  };
  walkMain(root);
  return fails;
}

function anc_senders(texts) {
  const set = new Set();
  texts.forEach((t) => t.anc.forEach((a) => { if (has(a, 'data-sender')) set.add(a); }));
  return set;
}

function lastTextOf(container, textNode) {
  let last = null;
  const walk = (n) => { if (n.text !== undefined) { if (n.text.trim() !== '' || n === textNode) last = n; return; } n.kids.forEach(walk); };
  walk(container);
  return last === textNode;
}

function endsWithIcon(n) {
  if (n.text !== undefined) return false;
  if (has(n, 'data-sc-host')) return true;
  const kids = n.kids.filter((k) => k.text === undefined || k.text.trim() !== '');
  return kids.length > 0 && endsWithIcon(kids[kids.length - 1]);
}

function hasActPredecessor(row, entry, before) {
  const head = before.replace(/\s*·\s*$/, '').trim();
  if (is(row, 'data-row', 'decided')) return head !== '';
  return head === '' && Boolean(entry.prev) && endsWithIcon(entry.prev);
}

function isLastInRow(anc, textNode) {
  const row = anc.filter(isPassedRow).pop();
  return lastTextOf(row, textNode);
}

const el = (tag, attrs, ...kids) => ({ tag, attrs: attrs || {}, on: {}, kids });
const tx = (...parts) => {
  const segments = parts.map((p) => (typeof p === 'string' ? { text: p } : { time: p }));
  const text = segments.map((s) => (s.text !== undefined ? s.text : s.time.text)).join('');
  return segments.some((s) => s.time) ? { text, segments } : { text };
};
const tm = (type, dt, text) => ({ attrs: { datetime: dt, 'data-ts': type }, text });
const root = (...kids) => el('root', {}, ...kids);

const GOOD_CLOCK = '2026-12-05T16:10+07:00';
const PROBES = [
  { id: 'P0 clean tree passes every check', expect: [], tree: root(el('main', {}, el('div', { 'data-divider': '' }, tx('Today · ', tm('day', '2026-12-05', 'Sat 5 Dec'))), el('div', { 'data-msg': '' }, el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10'), ' · handoff')), el('div', { 'data-footer': '' }, tx('From KanthorD state at ', tm('state', GOOD_CLOCK, '16:10'))), el('div', { role: 'status' }, tx('Approved · ', tm('act', GOOD_CLOCK, '16:10'))), el('div', {}, tx('Works ', tm('run', 'PT1M40S', '1m 40s'))), el('div', {}, tx('Open · since ', tm('since', '2026-12-05T08:41+07:00', '08:41'))), el('div', {}, tx('blocked at ', tm('obj', GOOD_CLOCK, '16:10'))), el('div', {}, tx('Reminder · ', tm('plan', '2026-12-07T09:00+07:00', 'Mon 7 Dec 09:00')))))) },
  { id: 'P1 ResultCard title "Stopped · 16:10" with no time element', expect: ['TS0'], tree: root(el('h3', {}, tx('Stopped · 16:10'))) },
  { id: 'P2 footer time with an empty datetime', expect: ['TS1'], tree: root(el('div', { 'data-footer': '' }, tx('From KanthorD state at ', tm('state', '', '16:10')))) },
  { id: 'P3 post time inside a title', expect: ['TS3'], tree: root(el('div', { 'data-zone': 'title', 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10')))) },
  { id: 'P4a chip text "works 1:40" with no time element', expect: ['TS0'], tree: root(el('span', {}, tx('Reviewer · works 1:40'))) },
  { id: 'P4b run duration "1:40" in a time element', expect: ['TS6'], tree: root(el('span', {}, tx('works ', tm('run', 'PT1M40S', '1:40')))) },
  { id: 'P5 text "5 min ago"', expect: ['TS7'], tree: root(el('p', {}, tx('Posted 5 min ago'))) },
  { id: 'P6 sender line "Fri 16:40" under a Sat divider', expect: ['TS4'], tree: root(el('main', {}, el('div', { 'data-divider': '' }, tx(tm('day', '2026-12-05', 'Sat 5 Dec'))), el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', '2026-12-04T16:40+07:00', 'Fri 16:40'))))) },
  { id: 'P7a since time after "at "', expect: ['TS2'], tree: root(el('p', {}, tx('Waits at ', tm('since', GOOD_CLOCK, '16:10')))) },
  { id: 'P7b act time outside a receipt', expect: ['TS2'], tree: root(el('p', {}, tx('Approved · ', tm('act', GOOD_CLOCK, '16:10')))) },
  { id: 'P8a back link then a Sat divider then a sender line "16:10" passes TS4', expect: [], tree: root(el('main', {}, el('a', {}, tx('Back to ', tm('day', '2026-12-04', 'Fri 4 Dec'))), el('div', { 'data-divider': '' }, tx('Today · ', tm('day', '2026-12-05', 'Sat 5 Dec'))), el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10'))))) },
  { id: 'P8b back link and sender line "16:10" with no divider and board day Sat passes TS4', expect: [], tree: root(el('div', {}, el('a', {}, tx('Back to ', tm('day', '2026-12-04', 'Fri 4 Dec'))), el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10'))))) },
  { id: 'P9 two post times in one message', expect: ['TS5'], tree: root(el('div', { 'data-msg': '' }, el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10'))), el('div', { 'data-sender': '' }, tx('Jeremy · ', tm('post', GOOD_CLOCK, '16:10'))))) },
  { id: 'P10a text "ends 19 Dec" with no time element', expect: ['TS0'], tree: root(el('p', {}, tx('ends 19 Dec'))) },
  { id: 'P11a plan time "09:00" on the board day, no divider, board day Mon passes TS4', expect: [], opts: { liveDay: '2026-12-07' }, tree: root(el('p', {}, tx('Runs at ', tm('plan', '2026-12-07T09:00+07:00', '09:00')))) },
  { id: 'P11b plan time "09:00" on Mon with board day Sat fails TS4', expect: ['TS4'], opts: { liveDay: '2026-12-05' }, tree: root(el('p', {}, tx('Runs at ', tm('plan', '2026-12-07T09:00+07:00', '09:00')))) },
  { id: 'P12 since time after "Since your last message at " passes', expect: [], tree: root(el('p', {}, tx('Since your last message at ', tm('since', GOOD_CLOCK, '16:10')))) },
  { id: 'P13a sender line before the first day divider', expect: ['F2'], tree: root(el('main', {}, el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10'))), el('div', { 'data-divider': '' }, tx('Today · ', tm('day', '2026-12-05', 'Sat 5 Dec'))))) },
  { id: 'P13c human bubble before the first day divider', expect: ['F2'], tree: root(el('main', {}, el('div', { 'data-bubble': 'human' }, tx('Check the build')), el('div', { 'data-divider': '' }, tx('Today · ', tm('day', '2026-12-05', 'Sat 5 Dec'))))) },
  { id: 'P13b transcript with a message and no divider', expect: ['F2'], tree: root(el('main', {}, el('div', { 'data-msg': '' }, el('div', { 'data-sender': '' }, tx('Yumi · ', tm('post', GOOD_CLOCK, '16:10')))))) },
  { id: 'P14a Schedule Passed row with a StatusIcon before the act time passes', expect: [], tree: root(el('article', { 'data-row': 'passed' }, el('span', {}, tx('Schedule · ')), el('div', { 'data-sc-host': '' }), tx(' · ', tm('act', GOOD_CLOCK, '16:10')))) },
  { id: 'P14b Schedule Passed row with a wrapped StatusIcon before the act time passes', expect: [], tree: root(el('li', { 'data-row': 'passed' }, tx('Reminder'), el('span', {}, el('div', { 'data-sc-host': '' })), tx(' · ', tm('act', GOOD_CLOCK, '16:10')))) },
  { id: 'P14c Schedule Passed row without a StatusIcon before the act time', expect: ['TS2'], tree: root(el('article', { 'data-row': 'passed' }, el('span', {}, tx('Schedule ·')), tx(' · ', tm('act', GOOD_CLOCK, '16:10')))) },
  { id: 'P14d decided row with a receipt head before the act time passes', expect: [], tree: root(el('li', { 'data-row': 'decided' }, el('span', {}, tx('Fix the build')), el('span', {}, tx('Approved · ', tm('act', GOOD_CLOCK, '16:10'))))) },
  { id: 'P14e decided row without a receipt head before the act time', expect: ['TS2'], tree: root(el('li', { 'data-row': 'decided' }, el('span', {}, tx('Fix the build')), el('span', {}, tx(tm('act', GOOD_CLOCK, '16:10'))))) },
  { id: 'P14f passed row with text and no StatusIcon before the act time', expect: ['TS2'], tree: root(el('li', { 'data-row': 'passed' }, el('span', {}, tx('Fix the build')), el('span', {}, tx('Approved · ', tm('act', GOOD_CLOCK, '16:10'))))) },
  { id: 'P10b text "since Fri" with no time element', expect: ['TS0'], tree: root(el('p', {}, tx('since Fri'))) }
];

function runProbes() {
  const bad = [];
  PROBES.forEach((p) => {
    const ids = new Set(checkTree(p.tree, p.opts).fails.map((f) => f.id));
    if (p.expect.length === 0) { if (ids.size) bad.push(p.id + ': expected a pass, got ' + [...ids].join(',')); }
    else p.expect.forEach((id) => { if (!ids.has(id)) bad.push(p.id + ': ' + id + ' did not fail'); });
    if (p.expect.length && [...ids].some((id) => !p.expect.includes(id))) bad.push(p.id + ': also failed ' + [...ids].filter((id) => !p.expect.includes(id)).join(','));
  });
  return bad;
}

const jumpButtons = (c) => nav.find(c, (n) => n.tag === 'button' && /^Jump to /.test(nav.text(n))).map((n) => nav.text(n));
const liveDayOf = (c) => (c.state && c.state.clock > 1e12 ? new Date(c.state.clock + 7 * 3600000).toISOString().slice(0, 10) : undefined);
const pressedButtons = (c) => nav.find(c, (n) => n.tag === 'button' && n.attrs['aria-pressed'] !== undefined).map((n) => nav.text(n));
function stateSets(f, seeds) {
  const out = [{ name: 'default', c: nav.mount(f, '') }];
  pressedButtons(out[0].c).forEach((l) => { const c = nav.mount(f, ''); try { nav.click(c, l); out.push({ name: l, c }); } catch (e) { out.push({ name: l, err: e.message }); } });
  jumpButtons(out[0].c).forEach((l) => { const c = nav.mount(f, ''); try { nav.click(c, l); out.push({ name: l, c }); } catch (e) { out.push({ name: l, err: e.message }); } });
  if (seeds) seeds.forEach((k) => { const c = nav.mount(f, ''); c.setState(c.seed(k)); out.push({ name: 'seed ' + k, c }); });
  return out;
}

const clickNode = (c, n) => { n.on.Click({ preventDefault() {}, stopPropagation() {}, currentTarget: null, target: {} }); nav.flush(); };
function expandFolds(c) {
  for (let i = 0; i < 40; i++) {
    const hit = nav.all(nav.dom(c), (n) => n.tag === 'button' && n.attrs['aria-expanded'] === 'false').find((x) => x.path.some((p) => p.tag === 'h3'));
    if (!hit || !hit.node.on.Click) return;
    clickNode(c, hit.node);
  }
}
function showAll(c) {
  const hit = nav.all(nav.dom(c), (n) => n.tag === 'button' && /^Show all\b/.test(nav.text(n)) && n.on.Click)[0];
  if (hit) clickNode(c, hit.node);
}
const EDIT_BOARDS = ['SchedulePage.dc.html', 'SlashSchedule.dc.html', 'Main.dc.html', 'DailyAgents.dc.html'];
const editButtons = (c) => nav.all(nav.dom(c), (n) => n.tag === 'button' && nav.text(n) === 'Edit' && n.on.Click).map((x) => x.node);
const rowButtons = (c) => nav.all(nav.dom(c), (n) => n.attrs.role === 'listitem').map((x) => nav.all(x.node, (n) => n.tag === 'button' && n.attrs['aria-expanded'] !== undefined && n.on.Click)[0]).filter(Boolean).map((x) => x.node);
function foldSets(f, seeds) {
  const out = [];
  const starts = [{ tag: 'default', seed: null }].concat((seeds || []).map((k) => ({ tag: 'seed ' + k, seed: k })));
  starts.forEach(({ tag, seed }) => {
    const open = (row) => {
      const c = nav.mount(f, '');
      if (seed) c.setState(c.seed(seed));
      expandFolds(c); showAll(c); expandFolds(c);
      if (row !== undefined) clickNode(c, rowButtons(c)[row]);
      return c;
    };
    const add = (name, make) => { try { out.push({ name: tag + ' ' + name, c: make() }); } catch (e) { out.push({ name: tag + ' ' + name, err: e.message }); } };
    add('folds open', () => open());
    if (!EDIT_BOARDS.includes(f)) return;
    let rows = 0;
    try { rows = rowButtons(open()).length; } catch (e) { out.push({ name: tag + ' row count', err: e.message }); }
    const stages = rows ? Array.from({ length: rows }, (_, j) => j) : [undefined];
    stages.forEach((row) => {
      if (row !== undefined) add('row ' + row + ' open', () => open(row));
      let count = 0;
      try { count = editButtons(open(row)).length; } catch (e) { out.push({ name: tag + ' edit count', err: e.message }); }
      for (let i = 0; i < count; i++) add('row ' + row + ' edit ' + i, () => { const c = open(row); clickNode(c, editButtons(c)[i]); return c; });
    });
  });
  return out;
}

function enumSets(f) {
  const m = fs.readFileSync(DIR + f, 'utf8').match(/data-props='([^']*)'/);
  if (!m) return [];
  let props;
  try { props = JSON.parse(m[1]); } catch (e) { return []; }
  return Object.entries(props).filter(([, v]) => v && v.editor === 'enum').flatMap(([k, v]) => v.options.filter((o) => o !== v.default).map((o) => {
    const c = nav.mount(f, '');
    c.props = { ...c.props, [k]: o };
    return { name: k + '=' + o, c };
  }));
}

function runBoards() {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.dc.html')).sort();
  const D10_BOARDS = ['Main.dc.html', 'DailyHandoff.dc.html', 'DailyAgents.dc.html', 'DailyDay.dc.html', 'SlashStatus.dc.html', 'SlashPlan.dc.html', 'MissionChat.dc.html', 'Team.dc.html', 'Invite.dc.html', 'SlashSchedule.dc.html', 'SchedulePage.dc.html'];
  const total = Object.fromEntries(TYPES.map((t) => [t, 0]));
  const perCheck = {};
  const distinct = {};
  const perFile = {};
  const errors = [];
  let mounts = 0;
  files.forEach((f) => {
    let sets;
    let seeds;
    try {
      if (f === 'DailyAgents.dc.html') seeds = nav.mount(f, '').scenarioList.map((o) => o.key);
      sets = D10_BOARDS.includes(f) ? stateSets(f, seeds) : [{ name: 'default', c: nav.mount(f, '') }];
    } catch (e) { errors.push(f + ': ' + e.message); return; }
    if (D10_BOARDS.includes(f)) { try { sets = sets.concat(foldSets(f, seeds)); } catch (e) { errors.push(f + ' fold sets: ' + e.message); } }
    try { sets = sets.concat(enumSets(f)); } catch (e) { errors.push(f + ' enum props: ' + e.message); }
    sets.forEach((s) => {
      if (s.err) { errors.push(f + ' ' + s.name + ': ' + s.err); return; }
      try {
        mounts++;
        const r = checkTree(nav.dom(s.c), { liveDay: liveDayOf(s.c) });
        TYPES.forEach((t) => { total[t] += r.counts[t]; });
        r.fails.forEach((x) => {
          perCheck[x.id] = (perCheck[x.id] || 0) + 1;
          const key = x.id + '|' + f + '|' + x.msg;
          distinct[key] = true;
          perFile[f] = perFile[f] || {};
          perFile[f][x.id] = (perFile[f][x.id] || 0) + 1;
        });
      } catch (e) { errors.push(f + ' ' + s.name + ': ' + e.message); }
    });
  });
  if (process.env.TS_VERBOSE) Object.keys(distinct).filter((k) => process.env.TS_VERBOSE === 'all' || !k.startsWith('TS0|')).forEach((k) => console.log('  detail ' + k));
  const distinctPerCheck = {};
  Object.keys(distinct).forEach((k) => { const id = k.split('|')[0]; distinctPerCheck[id] = (distinctPerCheck[id] || 0) + 1; });
  return { files: files.length, mounts, total, perCheck, distinctPerCheck, perFile, errors };
}

const probeBad = runProbes();
console.log(probeBad.length ? 'FAIL probes ' + probeBad.length + ' of ' + PROBES.length : 'PASS probes ' + PROBES.length + ' of ' + PROBES.length);
probeBad.forEach((b) => console.log('  ' + b));

const res = runBoards();
console.log('[ts gate] files=' + res.files + ' mounts=' + res.mounts + ' dir=' + DIR);
console.log('[ts gate] times checked ' + TYPES.map((t) => t + '=' + res.total[t]).join(' '));
const ts0 = res.perCheck.TS0 || 0;
console.log('TS0 baseline failures: ' + ts0 + ' (distinct ' + (res.distinctPerCheck.TS0 || 0) + ')');
Object.keys(res.perCheck).filter((k) => k !== 'TS0').forEach((k) => console.log(k + ' failures: ' + res.perCheck[k] + ' (distinct ' + res.distinctPerCheck[k] + ')'));
Object.keys(res.perFile).sort().forEach((f) => console.log('  ' + f + ' ' + JSON.stringify(res.perFile[f])));
res.errors.forEach((e) => console.log('MOUNT ERROR ' + e));

const floorMisses = Object.keys(FLOORS).filter((t) => res.total[t] < FLOORS[t]);
console.log((floorMisses.length ? 'floors not met (' + (STRICT ? 'strict' : 'report mode') + '): ' : 'floors met: ') + floorMisses.map((t) => t + ' ' + res.total[t] + '<' + FLOORS[t]).join(', '));

const checkFailures = Object.values(res.perCheck).reduce((a, b) => a + b, 0);
console.log('[ts gate] mode=' + (STRICT ? 'strict' : 'report') + ' check failures=' + checkFailures);
if (probeBad.length || res.errors.length || (STRICT && (checkFailures || floorMisses.length))) process.exit(1);
