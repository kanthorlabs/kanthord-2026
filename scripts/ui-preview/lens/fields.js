const H = require('../h_core.js');
const nav = require('./h_nav.js');

const DT = '2026-12-05T16:13+07:00';
let passes = 0;
let fails = 0;
const check = (id, ok, msg) => { if (ok) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '-', msg); } };
const safe = (id, fn) => { try { fn(); } catch (e) { fails++; console.log('FAIL', id, '- threw', e.message); } };

function render(name, props, prepare) {
  const l = H.load(name + '.dc.html');
  const c = new l.C(props);
  c.__nav = { tree: H.parse(l.tpl) };
  if (prepare) prepare(c);
  return { root: nav.dom(c), inst: c };
}
const all = (root, pred) => nav.all(root, pred).map((x) => x.node);
const times = (root) => nav.times(root).map((t) => ({ ts: t.time.attrs['data-ts'], dt: t.time.attrs.datetime, text: t.time.text, before: t.before, after: t.after }));
const statuses = (root) => all(root, (n) => n.attrs.role === 'status');
const icons = (root) => all(root, (n) => 'data-status-icon' in n.attrs).map((n) => n.attrs['data-status-icon']);

const noop = () => {};

safe('F-ItemCard-waitReceipt', () => {
  const item = (waitReceipt) => ({ title: 'T', status: { state: 'External.Requested', detail: 'Merge' }, why: 'w', waiting: true, waitText: 'Waits for the merge.', waitReceipt, acts: [], simulate: noop });
  const withId = statuses(render('ItemCard', { item: item({ head: 'Attempt 1 opened', time: '09:13', dt: DT, domId: 'wr-1' }) }).root);
  const noId = statuses(render('ItemCard', { item: item({ head: 'Attempt 1 opened', time: '09:13', dt: DT }) }).root);
  const absent = statuses(render('ItemCard', { item: item(null) }).root);
  check('F-ItemCard-waitReceipt', withId.length === 1 && withId[0].attrs.id === 'wr-1' && withId[0].attrs.tabindex === '-1' && noId.length === 1 && !('id' in noId[0].attrs) && !('tabindex' in noId[0].attrs) && absent.length === 0, 'waitReceipt: role=status with id and tabindex=-1 from data, none without id, no status when absent; got ' + JSON.stringify([withId.map((n) => n.attrs), noId.map((n) => n.attrs), absent.length]));
});

safe('F-ItemCard-actId', () => {
  const root = render('ItemCard', { item: { title: 'T', status: { state: 'External.Requested', detail: 'Merge' }, why: 'w', acts: [{ label: 'Go', id: 'act-go', fn: noop }, { label: 'Stay', fn: noop }] } }).root;
  const buttons = all(root, (n) => n.tag === 'button' && ['Go', 'Stay'].includes(nav.text(n)));
  const go = buttons.find((n) => nav.text(n) === 'Go');
  const stay = buttons.find((n) => nav.text(n) === 'Stay');
  check('F-ItemCard-actId', buttons.length === 2 && go.attrs.id === 'act-go' && !('id' in stay.attrs), 'acts[].id: the button has the id from data and no id attribute when absent; got ' + JSON.stringify(buttons.map((n) => n.attrs)));
});

safe('F-ApplyCard-doneReceipt', () => {
  const withdraw = (doneReceipt) => ({ warn: '', canRetire: true, note: 'n', buttons: [], toggle: { label: 'p', fn: noop }, outside: false, outsideButtons: [], done: true, doneReceipt });
  const apply = (doneReceipt) => ({ title: 'T', reason: { text: 'r', editing: false, toggle: noop, change: noop }, summary: 's', withdraw: withdraw(doneReceipt) });
  const withReceipt = render('ApplyCard', { apply: apply({ head: '1 node retired', time: 'Tue 09:48', dt: DT, domId: 'wd-1' }), stage: 'retire' }).root;
  const withoutReceipt = render('ApplyCard', { apply: apply(null), stage: 'retire' }).root;
  const rec = statuses(withReceipt);
  const afterToggle = nav.all(withoutReceipt, (n) => n.tag === 'button' && 'data-harness' in n.attrs && nav.text(n) === 'p').flatMap(({ node, path }) => path[path.length - 1].kids.slice(path[path.length - 1].kids.indexOf(node) + 1).filter((k) => k.text === undefined || k.text.trim()));
  check('F-ApplyCard-doneNothingAfterToggle', afterToggle.length === 0, 'with done and no doneReceipt, the retire block renders an element after the harness toggle: ' + afterToggle.map((k) => k.tag || k.text).join(', '));
  check('F-ApplyCard-doneReceipt', rec.length === 1 && rec[0].attrs.id === 'wd-1' && rec[0].attrs.tabindex === '-1' && times(withReceipt).some((t) => t.ts === 'act' && t.dt === DT) && statuses(withoutReceipt).length === 0, 'withdraw.doneReceipt renders a focusable receipt with an act time, and nothing renders without it');
});

safe('F-ChatHeader-harness', () => {
  const header = (harness) => ({ crumbs: [{ text: 'Daily', current: true }], side: 'row', parts: [{ type: 'button', text: 'Preview', harness, fn: noop }] });
  const on = all(render('ChatHeader', { header: header(true) }).root, (n) => n.tag === 'button' && nav.text(n) === 'Preview')[0];
  const off = all(render('ChatHeader', { header: header(false) }).root, (n) => n.tag === 'button' && nav.text(n) === 'Preview')[0];
  check('F-ChatHeader-harness', !!on && 'data-harness' in on.attrs && !!off && !('data-harness' in off.attrs), 'a part with harness: true renders data-harness on its button, and harness: false renders none');
});

safe('F-ResultCard-status', () => {
  const result = { status: { state: 'stopped', word: 'Stopped', labeled: true, size: 12 }, text: 'Reviewer gave no result.', notes: [], links: [] };
  const root = render('ResultCard', { result }).root;
  const text = nav.text(root);
  check('F-ResultCard-status', icons(root).join() === 'stopped' && times(root).length === 0 && text.startsWith('Stopped Reviewer gave no result.') && text.split('Stopped').length === 2, 'status renders one icon with the word, no time and no second title; got "' + text + '"');
});

safe('F-AgentChip-fail', () => {
  const base = new (H.load('AgentChip.dc.html').C)({}).sample('open', 'u');
  const chip = { ...base, hasFail: true, failText: 'Compaction failed at', failTime: '16:13', failDt: DT, failTail: '. The context stays as it is.', hasConfirm: true, confirmText: 'Start fresh?', cancelId: 'cancel-1' };
  const root = render('AgentChip', { chip }).root;
  const t = times(root).filter((x) => x.before.startsWith('Compaction failed at '));
  const cancel = all(root, (n) => n.tag === 'button' && nav.text(n) === 'Cancel')[0];
  const plain = render('AgentChip', { chip: { ...chip, cancelId: undefined } }).root;
  const cancelPlain = all(plain, (n) => n.tag === 'button' && nav.text(n) === 'Cancel')[0];
  check('F-AgentChip-fail', t.length === 1 && t[0].ts === 'obj' && t[0].dt === DT && t[0].text === '16:13' && t[0].after === '. The context stays as it is.' && !!cancel && cancel.attrs.id === 'cancel-1' && !!cancelPlain && !('id' in cancelPlain.attrs), 'failText, failTime, failDt and failTail render one obj time inside the Error row, and cancelId sets the id of Cancel only when given; got ' + JSON.stringify(t));
});

safe('F-AgentStrip-moreRows', () => {
  const base = new (H.load('AgentStrip.dc.html').C)({}).sample('multi', 's');
  const strip = { ...base, moreOpen: true, moreExpanded: 'true' };
  const root = render('AgentStrip', { strip }).root;
  const panel = all(root, (n) => n.tag === 'section' && n.attrs['aria-label'] === 'More agents')[0];
  const rows = panel ? all(panel, (n) => n.tag === 'div' && n.attrs.style && /padding:8px 16px/.test(n.attrs.style)) : [];
  const t = panel ? times(panel) : [];
  const plain = render('AgentStrip', { strip: { ...strip, moreRows: [{ text: 'Reviewer · re@1', sessionHref: '#', sessionAria: 'a', stopAria: 'b', onStop: noop }] } }).root;
  check('F-AgentStrip-moreRows', rows.length === 2 && rows.every((r) => icons(r).join() === 'works') && t.length === 2 && t.every((x) => x.ts === 'run' && /^PT\d+S$/.test(x.dt)) && icons(plain).filter((k) => k === 'works').length === base.chips.filter((c) => c.status && c.status.state === 'works').length && times(all(plain, (n) => n.attrs['aria-label'] === 'More agents')[0]).length === 0, 'moreRows with a status render the icon and a run time; a plain text row renders none; got ' + JSON.stringify(t));
});

safe('F-ScheduleCard-times', () => {
  const card = { showBody: true, title: 'T', lines: [{ text: 'Runs ', times: [{ time: 'Mon 09:00', dt: '2026-12-07T09:00+07:00' }, { time: 'Tue 09:00', dt: '2026-12-08T09:00+07:00' }], tail: ' each.' }], buttons: [] };
  const root = render('ScheduleCard', { card }).root;
  const t = times(root);
  check('F-ScheduleCard-times', t.length === 2 && t.every((x) => x.ts === 'plan') && t[0].dt === '2026-12-07T09:00+07:00' && t[1].dt === '2026-12-08T09:00+07:00' && nav.text(root).includes('Runs Mon 09:00 · Tue 09:00 each.'), 'times render one plan time each, joined by " · ", with the tail after; got ' + JSON.stringify(t));
});

safe('F-DiaryEntry-metaTime', () => {
  const entry = (extra) => ({ href: '#', current: 'false', dateHead: 'Today · ', date: 'Sat 5 Dec', dt: '2026-12-05', summary: 's', metaHead: 'summary at ', ...extra });
  const withTime = times(render('DiaryEntry', { entry: entry({ metaTime: '08:05', metaDt: DT, metaTail: ' ok' }) }).root).filter((x) => x.ts !== 'day');
  const withTs = times(render('DiaryEntry', { entry: entry({ metaTime: '08:05', metaDt: DT, metaTs: 'run' }) }).root).filter((x) => x.ts !== 'day');
  const without = times(render('DiaryEntry', { entry: entry({}) }).root).filter((x) => x.ts !== 'day');
  check('F-DiaryEntry-metaTime', withTime.length === 1 && withTime[0].ts === 'plan' && withTime[0].dt === DT && nav.text(render('DiaryEntry', { entry: entry({ metaTime: '08:05', metaDt: DT, metaTail: ' ok' }) }).root).includes('summary at 08:05 ok') && withTs.length === 1 && withTs[0].ts === 'run' && without.length === 0, 'metaTime renders one time with metaDt, metaTs (default plan), the head before it and the tail after it; none without metaTime; got ' + JSON.stringify([withTime, withTs, without]));
});

console.log('[fields] passes=' + passes + ' fails=' + fails);
if (fails) process.exitCode = 1;
