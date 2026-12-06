const fs = require('fs');
const nav = require('../lens/h_nav.js');
const out = process.argv[2];
const { all, text } = nav;
const av = (k, v) => (k === 'style' && process.env.MAP_MUTED ? v.replace(/#(5d6963|3c4641|b9c4bd|8a948e)/gi, '#1d2421').replace(/;?\s*opacity:[^;]*/g, '') : v);
const flatten = (kids) => kids.flatMap((k) => (k.attrs && 'data-sc-host' in k.attrs ? flatten(k.kids) : [k]));
const lines = [];
const walk = (n, depth) => {
  if (n.text !== undefined) { const t = n.text.replace(/\s+/g, ' ').trim(); if (t) lines.push('  '.repeat(depth) + '"' + t + '"'); return; }
  const attrs = Object.keys(n.attrs).filter((k) => (process.env.KEEP_STYLE || k !== 'style') && k !== 'data-sc-host').sort().map((k) => k + '=' + av(k, n.attrs[k])).join(' ');
  const on = Object.keys(n.on).sort().map((k) => 'on' + k).join(',');
  lines.push('  '.repeat(depth) + '<' + n.tag + (attrs ? ' ' + attrs : '') + (on ? ' [' + on + ']' : '') + '>');
  flatten(n.kids).forEach((k) => walk(k, depth + 1));
};
const snap = (c, label) => { lines.push('=== ' + label); flatten(nav.dom(c).kids).forEach((k) => walk(k, 0)); };
const buttons = (c) => all(nav.dom(c), (n) => n.tag === 'button' && (n.on.Click || n.attrs.type === 'submit')).map((x) => x.node);
const ev = { preventDefault() {}, stopPropagation() {}, target: {} };
const press = (b) => { if (b.on.Click) b.on.Click(ev); };
const openAll = (c) => { for (let g = 0; g < 40; g++) { const b = buttons(c).find((x) => x.attrs['aria-expanded'] === 'false'); if (!b) return; press(b); } };
const setups = [];
['busy', 'morning', 'empty'].forEach((k) => setups.push(['SchedulePage ' + k, () => { const c = nav.mount('SchedulePage.dc.html', ''); c.pickPreview(k); return c; }]));
const sl = nav.mount('SlashSchedule.dc.html', '');
sl.scenarioList.forEach((o) => ['daily', 'feature', 'project'].forEach((w) => setups.push(['SlashSchedule ' + o.key + ' ' + w, () => { const c = nav.mount('SlashSchedule.dc.html', ''); c.setState(c.seed(o.key, w)); return c; }])));
const ss = nav.mount('SlashStatus.dc.html', '');
ss.scenarioList.forEach((o) => setups.push(['SlashStatus ' + o.key, () => { const c = nav.mount('SlashStatus.dc.html', ''); c.pick(o.key); return c; }]));
let steps = 0;
setups.forEach(([name, make]) => {
  const base = make(); openAll(base); snap(base, name + ' open');
  const n = buttons(base).length;
  for (let i = 0; i < n; i++) {
    const c = make(); openAll(c);
    const first = buttons(c); const labels1 = new Set(first.map((b) => text(b)));
    press(first[i]); steps++;
    snap(c, name + ' click ' + i + ' ' + text(first[i]));
    const second = buttons(c).filter((b) => !labels1.has(text(b)));
    second.forEach((s, j) => {
      const c2 = make(); openAll(c2);
      press(buttons(c2)[i]);
      const cand = buttons(c2).filter((b) => !labels1.has(text(b)))[j];
      if (cand) { press(cand); steps++; snap(c2, name + ' click ' + i + '/' + j + ' ' + text(cand)); }
    });
  }
});
const typed = (c, value) => c.renderVals().onInput({ target: { value } });
const noReasonTurn = (c) => c.state.turns.find((x) => x.pend && x.pend.targetKind === 'node');
const typedSetups = [
  ['SlashSchedule slash daily', () => { const c = nav.mount('SlashSchedule.dc.html', ''); typed(c, '/'); return c; }],
  ['SlashSchedule slash feature', () => { const c = nav.mount('SlashSchedule.dc.html', ''); c.setState(c.seed('reminder', 'feature')); typed(c, '/'); return c; }],
  ['SlashSchedule empty', () => { const c = nav.mount('SlashSchedule.dc.html', ''); c.setState({ ...c.seed(sl.scenarioList[0].key, 'daily'), turns: [] }); return c; }],
  ['SlashSchedule no reason', () => { const c = nav.mount('SlashSchedule.dc.html', ''); c.setState(c.seed('nodeAct', 'daily')); c.setReason(noReasonTurn(c).id, ''); return c; }],
  ['SlashStatus slash', () => { const c = nav.mount('SlashStatus.dc.html', ''); typed(c, '/'); return c; }],
  ['SlashStatus from', () => { const c = nav.mount('SlashStatus.dc.html', ''); typed(c, '/status from='); return c; }]
];
typedSetups.forEach(([name, make]) => snap(make(), name));
fs.writeFileSync(out, lines.join('\n').replace(/card-h\d+/g, 'card-hN') + '\n');
console.log('lines ' + lines.length + ' steps ' + steps);
