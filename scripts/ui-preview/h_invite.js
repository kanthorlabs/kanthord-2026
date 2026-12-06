const safeShell = require('./inv/safe_shell.js');
const path = require('path');
const fs = require('fs');
const nav = require('./lens/h_nav.js');
const { all, text } = nav;

let passes = 0, fails = 0;
const check = (id, ok, msg) => { if (ok) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '-', msg); process.exitCode = 1; } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const style = (n) => n.attrs.style || '';
const first = (root, pred) => (all(root, pred)[0] || {}).node;
const byId = (root, id) => first(root, (n) => n.attrs.id === id);
const card = (c) => first(nav.dom(c), (n) => n.tag === 'section' && n.attrs['aria-label'] === 'Invite');
const formOf = (c) => first(nav.dom(c), (n) => n.tag === 'form' && n.attrs['data-form'] === 'invite');
const buttons = (root) => all(root, (n) => n.tag === 'button').map((x) => x.node);
const labelsOf = (root) => buttons(root).map(text);
const ev = (value) => ({ preventDefault() {}, stopPropagation() {}, target: { value } });
const setField = (c, kind, value) => { const f = formOf(c); const input = first(f, (n) => n.tag === 'input' && n.attrs.id.endsWith('-' + kind)); input.on.Change(ev(value)); };
const submit = (c, spy) => formOf(c).on.Submit({ preventDefault: spy || (() => {}) });
const fill = (c, u, n) => { setField(c, 'username', u); setField(c, 'name', n); };
const textarea = (c) => first(card(c), (n) => n.tag === 'textarea');
const errorsOf = (c) => {
  const f = formOf(c);
  if (!f) return null;
  const err = (kind) => { const e = first(f, (n) => n.attrs.id && n.attrs.id.endsWith('-' + kind + '-error')); return e ? text(e) : ''; };
  return [err('username'), err('name')];
};
const board = () => nav.mount('Invite.dc.html', '');
const attempt = (u, n) => { const c = board(); fill(c, u, n); submit(c); return { c, errors: errorsOf(c) }; };
const TEXT = {
  blank: 'Enter a username.',
  long: 'Use at most 64 characters.',
  space: 'Remove the spaces and other blank characters.',
  hyphen: 'Remove the hyphen at the start.',
  control: 'Remove the line breaks and other control characters.',
  used: 'Use another username. This one is in use.'
};
const a64 = 'a'.repeat(64);
const smile = '\u{1F642}';

let c = board();
let f = formOf(c);
const inputs = all(f, (n) => n.tag === 'input').map((x) => x.node);
const labels = all(f, (n) => n.tag === 'label').map((x) => x.node);
const formButtons = buttons(f);
check('IV1', !!f && inputs[0].attrs.value === 'hoa' && inputs[1].attrs.value === '' && labels.length === 2 && labels.every((l, i) => l.attrs.for === inputs[i].attrs.id) && eq(formButtons.map(text), ['Cancel the invite', 'Review']) && formButtons[1].attrs.type === 'submit' && inputs.every((i) => !('aria-describedby' in i.attrs)), 'fresh form');

c = board();
let prevented = 0;
setField(c, 'username', '');
submit(c, () => { prevented++; });
let uIn = first(formOf(c), (n) => n.tag === 'input' && n.attrs.id.endsWith('-username'));
check('IV2', prevented === 1 && eq(errorsOf(c), [TEXT.blank, '']) && uIn.attrs['aria-invalid'] === 'true' && uIn.attrs['aria-describedby'] === uIn.attrs.id + '-error' && !!byId(nav.dom(c), uIn.attrs['aria-describedby']) && !card(c).kids.some((k) => k.tag === 'textarea') && !textarea(c), 'blank username');

check('IV3', eq(attempt('hoa ', 'Hoa').errors, [TEXT.space, '']) && eq(attempt('a b', 'Hoa').errors, [TEXT.space, '']) && eq(attempt(a64 + 'a', 'Hoa').errors, [TEXT.long, '']) && eq(attempt('hoa', a64 + 'a').errors, ['', TEXT.long]), 'space and length');
check('IV4', eq(attempt('-x', 'Hoa').errors, [TEXT.hyphen, '']) && eq(attempt('hoa\u200b', 'Hoa').errors, [TEXT.control, '']) && eq(attempt('hoa', 'Hoa\nTran').errors, ['', TEXT.control]) && attempt('hoa', '-x').errors === null, 'hyphen and control');
check('IV5', eq(attempt(smile.repeat(33), 'Hoa').errors, [TEXT.long, '']) && eq(attempt('\u00a0', 'Hoa').errors, [TEXT.blank, '']), 'code units');
check('IV6', eq(attempt('ulrich', 'Hoa').errors, [TEXT.used, '']) && eq(attempt('kanthorlabs', 'Hoa').errors, [TEXT.used, '']), 'in use');
check('IV7', eq(attempt(' -x', 'Hoa').errors, [TEXT.space, '']) && eq(attempt('-x y', 'Hoa').errors, [TEXT.space, '']) && eq(attempt('hoa', 'a'.repeat(64) + '\n').errors, ['', TEXT.long]), 'first match');

c = attempt('hoa', 'Hoa').c;
const sec = card(c);
const spans = all(sec, (n) => n.tag === 'span').map((x) => text(x.node));
const rowLabels = spans.filter((_, i) => i % 2 === 0);
const rowValues = spans.filter((_, i) => i % 2 === 1);
const sentence = 'Run this command on the server host as the user that runs the server, then send the printed token to Hoa.';
const order = all(sec, () => true).map((x) => x.node);
const idx = (pred) => order.findIndex(pred);
const iSentence = idx((n) => n.tag === 'div' && text(n) === sentence);
const iLabel = idx((n) => n.tag === 'label' && text(n) === 'Command');
const iArea = idx((n) => n.tag === 'textarea');
const iStatus = idx((n) => n.attrs.role === 'status');
const iActs = idx((n) => n.attrs['data-acts'] === 'card');
const area = textarea(c);
const reviewButtons = buttons(sec);
check('IV8', eq(rowLabels, ['Username', 'Display name', 'Grants', 'Ends', 'Ends early']) && eq(rowValues, ['hoa', 'Hoa', 'Every project of this server, with the same authority as each signed-in human.', '1 year after the command runs, with the default server lifetime.', 'Only when an admin raises gateway.auth.version or replaces master_key. That ends every token of this server at once.']) && iSentence > 0 && iLabel > iSentence && iArea > iLabel && iStatus > iArea && iActs > iStatus && order[iLabel].attrs.for === area.attrs.id && 'readonly' in area.attrs && area.attrs.value === 'kanthord auth jwt generate hoa --name Hoa' && eq(reviewButtons.map(text), ['Edit', 'Copy command']) && style(reviewButtons[1]).includes('background:#1f6f5c') && all(sec, (n) => n.tag === 'a').length === 0 && !/token=|eyJ/.test(text(sec) + area.attrs.value) && !rowLabels.includes('Role') && !rowLabels.includes('Scope'), 'review rows');

c = attempt('hoa', '').c;
const spans9 = all(card(c), (n) => n.tag === 'span').map((x) => text(x.node));
check('IV9', spans9[3] === 'hoa' && textarea(c).attrs.value === 'kanthord auth jwt generate hoa' && text(card(c)).includes(' token to hoa.'), 'blank display name');
c = attempt('hoa', "Hoa'; touch \"$SENTINEL\" #").c;
check('IV10', textarea(c).attrs.value === "kanthord auth jwt generate hoa --name 'Hoa'\\''; touch \"$SENTINEL\" #'", 'quoted name');

const hostile = '**Hoa** <img src=x onerror=alert(1)> [x](http://e)';
c = attempt('hoa', hostile).c;
const rows13 = all(card(c), (n) => n.tag === 'span').map((x) => text(x.node));
check('IV13', rows13[3] === hostile && all(card(c), (n) => ['img', 'a', 'strong'].includes(n.tag)).length === 0, 'external text');

c = attempt('hoa', 'Hoa').c;
nav.click(c, 'Edit');
check('IV14', first(formOf(c), (n) => n.tag === 'input' && n.attrs.id.endsWith('-username')).attrs.value === 'hoa' && first(formOf(c), (n) => n.tag === 'input' && n.attrs.id.endsWith('-name')).attrs.value === 'Hoa', 'edit keeps values');

c = board();
nav.click(c, 'Cancel the invite');
check('IV15', text(card(c)) === 'Canceled · 09:12' && !formOf(c) && !textarea(c), 'cancel receipt');

const admin = board();
const guestSteps = [];
const guest0 = board(); nav.click(guest0, 'Guest view (planned)'); guestSteps.push(guest0);
const guest1 = board(); fill(guest1, 'hoa', 'Hoa'); submit(guest1); nav.click(guest1, 'Guest view (planned)'); guestSteps.push(guest1);
const guestOk = guestSteps.every((g) => !card(g) && !formOf(g) && !text(nav.dom(g)).includes('/invite') && !/Access ends|You see only/.test(text(nav.dom(g))));
const states = [admin, attempt('hoa', 'Hoa').c, (() => { const x = board(); nav.click(x, 'Cancel the invite'); return x; })(), ...guestSteps, (() => { const x = board(); nav.click(x, 'Guest view (planned)'); nav.click(x, 'Sign off as Hoa'); return x; })()];
check('IV16', guestOk && states.every((s) => !/joined/i.test(text(nav.dom(s)))) && states.every((s) => !s.renderVals().chatHeader.parts.some((p) => p.text === 'Hoa · guest (planned)')), 'guest and join');

const idsOf = (root) => all(root, (n) => 'id' in n.attrs).map((x) => x.node.attrs.id);
const uniqueIds = (cc) => { const ids = idsOf(nav.dom(cc)); return ids.length === new Set(ids).size && ids.every((i) => i !== ''); };
const steps = ['edit', 'review', 'canceled'];
const cardAlone = (step) => { const x = nav.mount('InviteCard.dc.html', ''); x.setState({ step }); return x; };
const boardAt = (step) => { const x = board(); if (step === 'review') { fill(x, 'hoa', 'Hoa'); submit(x); } if (step === 'canceled') nav.click(x, 'Cancel the invite'); return x; };
const bare = nav.mount('InviteCard.dc.html', '');
bare.props = { invite: { ...bare.sample('x'), domId: undefined } };
const bareSection = first(nav.dom(bare), (n) => n.tag === 'section');
let threw = '';
const pressAll = (cc) => all(nav.dom(cc), (n) => n.on && Object.keys(n.on).length).forEach((x) => { try { Object.values(x.node.on).forEach((fn) => fn(ev('@'))); } catch (e) { threw = e.message; } });
steps.forEach((s) => { pressAll(cardAlone(s)); pressAll(boardAt(s)); });
check('IV17', steps.every((s) => uniqueIds(cardAlone(s)) && uniqueIds(boardAt(s)) && !/id=""/.test(nav.html(cardAlone(s))) && !/id=""/.test(nav.html(boardAt(s)))) && !('id' in bareSection.attrs) && !('tabindex' in bareSection.attrs) && threw === '', 'ids ' + threw);

c = board();
nav.click(c, 'Review');
nav.click(c, 'Copy command');
const rows18 = all(first(nav.dom(c), (n) => n.attrs.id === 'members'), (n) => n.tag === 'li' && 'data-member' in n.attrs).map((x) => text(first(x.node, (n) => n.attrs['data-col'] === '1')));
check('IV18', textarea(c).attrs.value === 'kanthord auth jwt generate hoa' && eq(rows18, ['Ulrich', 'Minh', 'Lan']), 'review then copy ' + rows18);

const validateOf = (file) => {
  const m = fs.readFileSync(path.join(process.env.KD_DIR || path.join(__dirname, 'kd-ui/project'), file), 'utf8').match(/^  validate\(username, name\) \{\n[\s\S]*?\n  \}\n/m);
  return m ? m[0] : null;
};
const validates = ['Invite.dc.html', 'InviteCard.dc.html', 'InviteForm.dc.html'].map(validateOf);
check('IV18b', validates.every((v) => v !== null && v === validates[0]), 'validate text differs');

const formAlone = () => { const x = nav.mount('InviteForm.dc.html', ''); x.props = { uid: 'sample-invite' }; return x; };
const alone = formAlone();
setField(alone, 'username', '-x');
setField(alone, 'name', 'a'.repeat(65));
submit(alone);
const aloneName = first(formOf(alone), (n) => n.tag === 'input' && n.attrs.id.endsWith('-name'));
check('IV18c', eq(errorsOf(alone), [TEXT.hyphen, TEXT.long]) && aloneName.attrs['aria-describedby'] === 'sample-invite-name-error', 'form alone ' + JSON.stringify(errorsOf(alone)) + ' ' + aloneName.attrs['aria-describedby']);

const tick = () => new Promise((r) => setImmediate(r));
const setNavigator = (v) => Object.defineProperty(globalThis, 'navigator', { value: v, configurable: true, writable: true });
const statusOf = (cc) => text(first(nav.dom(cc), (n) => n.attrs.role === 'status' && n.attrs.id === 'sample-invite-status'));

async function copyChecks() {
  const saved = globalThis.navigator;
  let ok = true; let why = '';
  const note = (cond, m) => { if (!cond) { ok = false; why += m + '; '; } };
  const wrote = [];
  setNavigator({ clipboard: { writeText: (v) => { wrote.push(v); return Promise.resolve(); } } });
  let cc = nav.mount('InviteCard.dc.html', '');
  nav.click(cc, 'Copy command'); await tick();
  note(wrote[0] === textarea(cc).attrs.value && statusOf(cc) === 'Copied.', 'resolve');
  setNavigator({ clipboard: { writeText: () => Promise.reject(new Error('no')) } });
  cc = nav.mount('InviteCard.dc.html', '');
  nav.click(cc, 'Copy command'); await tick();
  note(statusOf(cc) === 'Copy failed. The command is selected.', 'reject');
  setNavigator({});
  cc = nav.mount('InviteCard.dc.html', '');
  try { nav.click(cc, 'Copy command'); await tick(); } catch (e) { note(false, 'throw ' + e.message); }
  note(statusOf(cc) === 'Copy failed. The command is selected.', 'no clipboard');
  setNavigator({ clipboard: { writeText: () => Promise.resolve() } });
  cc = nav.mount('InviteCard.dc.html', '');
  nav.click(cc, 'Copy command'); await tick();
  nav.click(cc, 'Edit');
  setField(cc, 'name', 'Other');
  nav.click(cc, 'Review');
  note(statusOf(cc) === '', 'status after new review');
  setNavigator(saved);
  check('IV12', ok, why);
}

const SHELLS = ['/bin/sh', '/bin/bash', '/bin/zsh', '/bin/dash'];
const stub = safeShell.stub;
const cases = [
  ['hoa', 'Hoa'], ['hoa', 'Hoa Tran'], ['hoa', "Hoa'; touch \"$SENTINEL\" #"], ['hoa', '$(touch "$SENTINEL")'], ['hoa', '`id`'], ['hoa', '${HOME}'],
  ['hoa', 'a\\b'], ['hoa', 'it\'s "x"'], ['hoa', '*'], ['hoa', '!!'], ['hoa', 'Ho\u00e0 Tr\u1ea7n \u{1F642}'], ['hoa', '=ls'], ['hoa', '~root'],
  ["o'brien", 'x'], ['hoa', '--config'], ['hoa', '-x'], ['hoa', '  Hoa  '], ['hoa', ''], ['hoa', '   '], ['a@b.c+d-e_f', 'x'],
  ['hoa', "''"], ['hoa', "'"], ['hoa', '\\'], ['hoa', 'x;y|z&w>v<u'], ['hoa', '#x'], ['#hoa', 'x'],
  ["'a", 'x'], ["a'", 'x'], ["''", 'x'], [a64, 'x'], [smile.repeat(32), 'x'], ['hoa', a64], ['hoa', smile.repeat(32)], ['hoa', '--help'],
  ['a b', 'x', TEXT.space, 0], ['hoa', 'a\tb', TEXT.control, 1], ['hoa', '\u202eevil', TEXT.control, 1], ['hoa ', 'x', TEXT.space, 0],
  ['\u2028', 'x', TEXT.blank, 0], ['hoa', '\u2028', TEXT.control, 1], ['\u0085', 'x', TEXT.control, 0], ['hoa', '\u0085', TEXT.control, 1],
  [smile.repeat(33), 'x', TEXT.long, 0], ['\ud800', 'x', TEXT.control, 0], ['hoa', '\ud800', TEXT.control, 1]
];

async function shellChecks() {
  let parse;
  try { ({ parse } = await import(path.join(__dirname, 'inv/cli.mjs'))); } catch (e) { check('IV11', false, 'BLOCKED'); console.log('IV11 BLOCKED: engine/node_modules/commander missing'); return; }
  if (!safeShell.available()) { check('IV11', false, 'BLOCKED: no working sandbox-exec'); console.log('IV11 BLOCKED: sandbox-exec unavailable, generated commands never run unsandboxed'); return; }
  let bad = 0; const lines = [];
  for (const [idx, [u, n, wantError, slot]] of cases.entries()) {
    const { c: cc, errors } = attempt(u, n);
    if (wantError) { if (!errors || errors[slot] !== wantError || errors[1 - slot] !== '') { bad++; lines.push('case ' + idx + ' validate mismatch'); } continue; }
    if (errors) { bad++; lines.push('case ' + idx + ' validate mismatch'); continue; }
    const command = textarea(cc).attrs.value;
    for (const shell of SHELLS) {
      let got;
      const r = safeShell.run(shell, command.replace(/^kanthord /, stub + ' '));
      if (r.injected) { bad++; lines.push('case ' + idx + ' ' + shell + ' INJECTED'); continue; }
      try { got = parse(JSON.parse(r.out)); } catch (e) { got = { shell: 'exit ' + r.status }; }
      const want = { u, name: n.trim() ? n : undefined };
      if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; lines.push('case ' + idx + ' ' + shell + ' mismatch'); }
    }
  }
  check('IV11', bad === 0, lines.slice(0, 5).join('; '));
  console.log('IV11 cases=' + cases.length + ' shells=' + SHELLS.length);
}

(async () => {
  await copyChecks();
  await shellChecks();
  console.log('passes ' + passes + ' fails ' + fails);
})();
