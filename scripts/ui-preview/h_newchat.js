const fs = require('fs');
const nav = require('./lens/h_nav.js');
const { mount, dom, text, all, find, click, flush } = nav;

const DIR = process.env.KD_DIR || require('path').join(__dirname, '.') + '/kd-ui/project/';
const FILE = 'NewChat.dc.html';
const results = [];
const record = (id, errs) => { results.push({ id, errs }); console.log(errs.length ? 'FAIL ' + id + ' ' + errs[0] + (errs.length > 1 ? ' (+' + (errs.length - 1) + ' more)' : '') : 'PASS ' + id); if (errs.length > 1) errs.slice(1, 6).forEach((e) => console.log('     ' + e)); };
const run = (id, fn) => { const errs = []; try { fn(errs); } catch (e) { errs.push('THROW ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)); } record(id, errs); };

const KEYS = mount(FILE, '').scenarioList.map((o) => o.key);
const SETUP_KEYS = KEYS.filter((k) => k !== 'p-ready');
const seeded = (key) => { const c = mount(FILE, ''); c.setState(c.seed(key)); return c; };
const pageText = (c) => text(dom(c));
const crumbs = (c) => {
  const navs = find(c, (n) => n.tag === 'nav' && n.attrs['aria-label'] === 'Breadcrumb');
  if (navs.length !== 1) return null;
  return all(navs[0], (n) => n.tag === 'li').map((x) => text(x.node)).join(' › ');
};
const clickOption = (c, label) => {
  const hit = all(dom(c), (n) => n.tag === 'button' && n.kids.some((k) => k.tag === 'span') && text(n.kids.find((k) => k.tag === 'span')) === label)[0];
  if (!hit) throw new Error('no option "' + label + '"');
  hit.node.on.Click({ preventDefault() {}, stopPropagation() {}, target: {} });
  flush();
};
const typeInto = (c, suffix, value) => {
  const hit = all(dom(c), (n) => n.tag === 'input' && n.attrs.id && n.attrs.id.endsWith('-' + suffix))[0];
  if (!hit) throw new Error('no input ' + suffix);
  hit.node.on.Change({ target: { value } });
  flush();
};
const receipts = (c) => find(c, (n) => n.attrs.role === 'status').map((n) => text(n));
const hasLink = (c, label) => all(dom(c), (n) => n.tag === 'a' && text(n) === label).map((x) => x.node);
const hasButton = (c, label) => all(dom(c), (n) => n.tag === 'button' && text(n) === label).map((x) => x.node);
const TIME = /^(.+) · \d\d:\d\d$/;

run('N1', (errs) => {
  const tpl = fs.readFileSync(DIR + 'Rail.dc.html', 'utf8').match(/<x-dc>([\s\S]*)<\/x-dc>/)[1];
  const anchors = [...tpl.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].filter((m) => m[2].trim() === 'New block');
  if (anchors.length !== 1) { errs.push(anchors.length + ' anchors with the text New block'); return; }
  const attrs = anchors[0][1];
  if (!/href="NewChat\.dc\.html\?from=Main\.dc\.html"/.test(attrs)) errs.push('href: ' + attrs);
  if (!/border:1px solid/.test(attrs) || !/padding:2px 10px/.test(attrs)) errs.push('no border or padding');
  if (/href="#"/.test(attrs)) errs.push('href is #');
});

run('N2', (errs) => {
  const b = nav.board('Rail.dc.html');
  const rail = (active) => { const c = new b.C({ active }); c.__nav = { file: 'Rail.dc.html', tree: b.tree }; return c; };
  const blockOf = (c, name) => all(dom(c), (n) => { const k = n.kids.filter((x) => x.tag); return n.tag === 'div' && k.length > 1 && k[0].tag === 'div' && text(k[0]) === name; })[0];
  let c = rail('newproject');
  let blk = blockOf(c, 'Acme Payments');
  const row = blk && all(blk.node, (n) => n.tag === 'a' && text(n) === 'Project chat')[0];
  if (!row) errs.push('no link Project chat in the block Acme Payments');
  else if (!/background:#e2efe9/.test(row.node.attrs.style)) errs.push('Project chat is not active');
  c = rail('daily');
  if (blockOf(c, 'Acme Payments')) errs.push('Acme Payments shows with daily');
  blk = blockOf(c, 'acme-billing');
  const fin = blk && all(blk.node, (n) => n.tag === 'a' && text(n) === 'Finish setup')[0];
  if (!fin) errs.push('no link Finish setup in acme-billing');
  else if (fin.node.attrs.href !== 'NewChat.dc.html?scenario=p-resume&from=Main.dc.html') errs.push('Finish setup href ' + fin.node.attrs.href);
});

run('N3', (errs) => {
  const c = mount(FILE, '');
  if (!pageText(c).includes('Name the block and the project.')) errs.push('no name question');
  if (crumbs(c) !== 'New block › Project chat') errs.push('crumbs ' + crumbs(c));
  const l = hasLink(c, 'Start a feature chat in Daily')[0];
  if (!l || l.attrs.href !== 'SlashPlan.dc.html') errs.push('feature chat link ' + (l && l.attrs.href));
  const bad = mount(FILE, '?scenario=nope');
  if (!pageText(bad).includes('Name the block and the project.')) errs.push('unknown scenario does not fall back to p-name');
});

run('N4', (errs) => {
  KEYS.forEach((k) => {
    const c = seeded(k);
    const root = dom(c);
    const input = all(root, (n) => n.tag === 'input' && n.attrs.id === 'newchat-input')[0];
    const send = all(root, (n) => n.tag === 'button' && n.attrs.type === 'submit')[0];
    const note = all(root, (n) => n.attrs.id === 'composer-note')[0];
    if (!input || !send) { errs.push(k + ' lacks the composer controls'); return; }
    if (k === 'p-ready') {
      if (input.node.attrs['aria-disabled'] !== undefined || send.node.attrs['aria-disabled'] !== undefined) errs.push(k + ' composer holds aria-disabled');
      if (note) errs.push(k + ' shows the composer note');
    } else {
      if (input.node.attrs['aria-disabled'] !== 'true' || input.node.attrs.readonly === undefined || send.node.attrs['aria-disabled'] !== 'true') errs.push(k + ' composer is not off');
      if (!note || text(note.node) !== 'The chat opens at Create. Answer each step in its card.') errs.push(k + ' note ' + (note && text(note.node)));
      if (input.node.attrs['aria-describedby'] !== 'composer-note') errs.push(k + ' input lacks aria-describedby');
    }
  });
  if (SETUP_KEYS.length !== 12) errs.push(SETUP_KEYS.length + ' setup scenarios');
});

const walkToReview = (c) => {
  click(c, 'Continue');
  click(c, 'Continue');
  clickOption(c, 'acme-github-ssh');
  clickOption(c, 'Pull request');
  click(c, 'Continue');
  clickOption(c, 'Coder and reviewer');
};

run('N5', (errs) => {
  const c = mount(FILE, '');
  walkToReview(c);
  click(c, 'Create chat');
  const want = ['acme-payments', 'payments-api', 'acme-github-ssh', 'Pull request', '1 repository', 'Coder and reviewer', 'Chat created'];
  const got = receipts(c);
  if (got.length !== want.length) errs.push('receipts ' + JSON.stringify(got));
  want.forEach((w, i) => { const m = TIME.exec(got[i] || ''); if (!m || m[1] !== w) errs.push('receipt ' + i + ' "' + got[i] + '" wants "' + w + '"'); });
  const calls = ['project.list', 'repository.host_key.list', 'repository.credential.list', 'repository.credential.list', 'worker.instance.list', 'agent.enablement.get', 'project.create', 'project.bindingSet.write', 'workbench.chat.open'];
  if (JSON.stringify(c.calls) !== JSON.stringify(calls)) errs.push('calls ' + JSON.stringify(c.calls));
  if (crumbs(c) !== 'Acme Payments › Project chat') errs.push('crumbs ' + crumbs(c));
  if (c.renderVals().railProject !== true) errs.push('railProject is not true');
  const stillOpen = find(c, (n) => n.attrs['data-acts'] === 'card');
  if (stillOpen.length) errs.push(stillOpen.length + ' action rows after Create');
});

run('N6', (errs) => {
  const c = seeded('p-noaccess');
  const before = c.calls.length;
  click(c, 'Create chat');
  const added = c.calls.slice(before);
  if (JSON.stringify(added) !== JSON.stringify(['project.bindingSet.write', 'workbench.chat.open'])) errs.push('new calls ' + JSON.stringify(added));
  if (!receipts(c).some((r) => /^Chat created · \d\d:\d\d$/.test(r))) errs.push('no receipt Chat created');
  const d = seeded('p-noaccess');
  if (hasButton(d, 'Change the name').length) errs.push('Change the name shows after a failed write');
});

run('N7', (errs) => {
  const c = seeded('p-resume');
  click(c, 'Continue');
  clickOption(c, 'acme-github-ssh');
  clickOption(c, 'Pull request');
  click(c, 'Continue');
  clickOption(c, 'Coder and reviewer');
  if (hasButton(c, 'Change the name').length) errs.push('Change the name shows in resume');
  click(c, 'Create chat');
  if (!c.calls.includes('project.get')) errs.push('no project.get');
  if (c.calls.includes('project.create')) errs.push('project.create in resume');
  if (!c.calls.includes('project.bindingSet.write') || !c.calls.includes('workbench.chat.open')) errs.push('calls ' + JSON.stringify(c.calls));
  if (crumbs(c) !== 'acme-billing › Project chat') errs.push('crumbs ' + crumbs(c));
  if (crumbs(seeded('p-resume')) !== 'acme-billing › Project chat') errs.push('seed crumbs ' + crumbs(seeded('p-resume')));
  if (!pageText(seeded('p-resume')).includes('acme-billing has no chat yet. Finish its setup.')) errs.push('no resume card');
});

run('N8', (errs) => {
  const has = (c, s, tag) => { if (!pageText(c).includes(s)) errs.push(tag + ' lacks "' + s + '"'); };
  let c = seeded('p-taken');
  has(c, 'Another project holds the name acme-billing. It has no chat yet.', 'p-taken');
  const inv = all(dom(c), (n) => n.tag === 'input' && n.attrs.id.endsWith('-project'))[0];
  if (!inv || inv.node.attrs['aria-invalid'] !== 'true') errs.push('p-taken project input not invalid');
  const fin = hasLink(c, 'Finish setup of acme-billing')[0];
  if (!fin || fin.attrs.href !== 'NewChat.dc.html?scenario=p-resume&from=NewChat.dc.html' || fin.attrs['data-nav'] !== 'chat') errs.push('p-taken link ' + JSON.stringify(fin && fin.attrs));
  c = seeded('p-unpinned');
  has(c, 'github.com holds no pinned host key. Pin it on the credentials page, then continue.', 'p-unpinned');
  c = seeded('p-nokey');
  has(c, 'No SSH key exists. Create one on the credentials page, then continue.', 'p-nokey');
  ['p-unpinned', 'p-nokey'].forEach((k) => {
    const l = hasLink(seeded(k), 'Open the credentials page')[0];
    if (!l || l.attrs.href !== '#' || l.attrs['data-board'] !== 'none') errs.push(k + ' credentials link ' + JSON.stringify(l && l.attrs));
  });
  c = seeded('p-noaccess');
  has(c, 'GitHub refused the key acme-github-ssh for acme/payments-api. Add its public key as a deploy key of the repository, then create again.', 'p-noaccess');
  c = seeded('p-nojeremy');
  has(c, 'Jeremy is not enabled. Enable plan@1 on the agents page.', 'p-nojeremy');
  const off = hasButton(c, 'Create chat')[0];
  if (!off || off.attrs['aria-disabled'] !== 'true') errs.push('p-nojeremy Create chat is not aria-disabled');
  const before = c.calls.length;
  click(c, 'Create chat');
  if (c.calls.length !== before) errs.push('disabled Create chat ran');
  const ag = hasLink(c, 'Open the agents page')[0];
  if (!ag || ag.attrs.href !== '#' || ag.attrs['data-board'] !== 'none') errs.push('agents link ' + JSON.stringify(ag && ag.attrs));
  c = seeded('p-name');
  typeInto(c, 'project', 'acme-platform');
  click(c, 'Continue');
  has(c, 'Another project holds the name acme-platform. Pick another name.', 'holder with chat');
  if (hasLink(c, 'Finish setup of acme-billing').length) errs.push('holder with chat offers Finish setup');
  c = seeded('p-repo');
  typeInto(c, 'address', 'nope');
  click(c, 'Continue');
  has(c, 'Write an SSH address, for example git@github.com:owner/repository.git.', 'bad address');
  c = seeded('p-land');
  c.setState({ fx: { ...c.state.fx, githubKeys: [] } });
  clickOption(c, 'Pull request');
  has(c, 'Pull request needs a GitHub key. Add one on the credentials page, or pick Push.', 'no github key');
  const writes = {
    notfound: 'GitHub found no repository acme/payments-api for the key acme-github-ssh.',
    identity: 'acme/payments-api has no commit identity yet. Fill Commit name and Commit email.',
    pinned: 'acme/payments-api commits as Acme Bot <bot@acme.example> in other projects. Leave the commit fields empty, or use that identity.',
    shared: 'coder-1 works for another project. Pick other workers.',
    env: 'Pick the repository that builds the container image of coder-1.',
    conflict: 'The bindings of acme-payments changed. Check them, then create again.'
  };
  Object.keys(writes).forEach((code) => {
    const d = seeded('p-review');
    d.setState({ fx: { ...d.state.fx, writeFails: code } });
    click(d, 'Create chat');
    has(d, writes[code], code);
    if (!hasButton(d, 'Create chat').length) errs.push(code + ' dropped the acts');
  });
});

const parentOf = (c, pred) => all(dom(c), pred).map((x) => ({ node: x.node, parent: x.path[x.path.length - 1] }));
run('N9', (errs) => {
  KEYS.forEach((k) => {
    const c = seeded(k);
    const groups = parentOf(c, (n) => n.attrs['data-acts'] === 'card');
    groups.forEach(({ node, parent }) => {
      const tag = k + ' ' + text(node);
      const siblings = parent.kids.filter((x) => x.tag);
      if (siblings[siblings.length - 1] !== node) errs.push(tag + ': not the last child of the card');
      const st = node.attrs.style || '';
      if (/justify-content:(?!flex-start)/.test(st) || /margin-left:auto/.test(st) || /border-top/.test(st)) errs.push(tag + ': style ' + st);
      const acts = node.kids.filter((x) => x.tag === 'button' || x.tag === 'a');
      const primary = acts.filter((a) => /act-primary/.test(a.attrs.class || '') || /background:#1f6f5c/.test(a.attrs.style || ''));
      if (primary.length > 1 || (primary.length === 1 && acts[acts.length - 1] !== primary[0])) errs.push(tag + ': the primary act is not the last act');
    });
    const sections = find(c, (n) => n.tag === 'section' && /border-radius/.test(n.attrs.style || ''));
    sections.forEach((s) => { if (all(s, (n) => n.attrs['data-acts'] === 'card').length > 1) errs.push(k + ': a card holds two action rows'); });
    if (find(c, (n) => n.attrs['data-acts'] === 'composer').length !== 1) errs.push(k + ': composer group count');
  });
  const review = seeded('p-review');
  const labels = all(dom(review), (n) => n.attrs['data-acts'] === 'card')[0];
  const got = labels && labels.node.kids.filter((x) => x.tag === 'button' || x.tag === 'a').map((a) => text(a)).join(' · ');
  if (got !== 'Change the name · Change repositories · Change workers · Create chat') errs.push('confirm acts: ' + got);
});

const deepStrings = (v, out) => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => deepStrings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => deepStrings(x, out));
  return out;
};
run('N10', (errs) => {
  const STYLE = /(?:^|;)\s*(?:color|background|border)[a-z-]*\s*:/;
  KEYS.forEach((k) => {
    const c = seeded(k);
    if (nav.html(c).includes('id=""')) errs.push(k + ' renders id=""');
    const ids = find(c, (n) => n.attrs.id !== undefined).map((n) => n.attrs.id);
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    if (dup.length) errs.push(k + ' duplicate ids ' + [...new Set(dup)].join(','));
    deepStrings(c.renderVals(), []).filter((s) => STYLE.test(s)).forEach((s) => errs.push(k + ' style string ' + s));
  });
});

run('N11', (errs) => {
  KEYS.forEach((k) => {
    const c = seeded(k);
    const root = dom(c);
    const entries = all(root, (n) => /^nc-entry-/.test(n.attrs.id || ''));
    entries.forEach(({ node }) => {
      const strongs = all(node, (n) => n.tag === 'strong').map((x) => text(x.node));
      if (strongs.length !== 1 || strongs[0] !== 'Jeremy') errs.push(k + ' sender ' + JSON.stringify(strongs));
      if (!/From KanthorD state at \d\d:\d\d/.test(text(node))) errs.push(k + ' entry lacks the state footer');
    });
    const all_ = all(root, (n) => n.tag === 'strong').map((x) => text(x.node));
    if (all_.some((s) => s === 'Yumi' || s === 'KanthorD')) errs.push(k + ' wrong sender');
    const t = text(root);
    if (/mission/i.test(t) || /\bclaim/i.test(t)) errs.push(k + ' holds mission or claim');
    const op = t.match(/project\.create|bindingSet|chat\.open|credential\.list|host_key|instance\.list|enablement/);
    if (op) errs.push(k + ' shows the operation name ' + op[0]);
    if (entries.length < 1) errs.push(k + ' has no entry');
  });
});

run('N12 flow variants', (errs) => {
  let c = seeded('p-repo');
  typeInto(c, 'address', 'git@gitlab.com:acme/payments-api.git');
  click(c, 'Continue');
  clickOption(c, 'acme-github-ssh');
  const opts = all(dom(c), (n) => n.tag === 'button' && n.kids.some((k) => k.tag === 'span')).map((x) => text(x.node.kids.find((k) => k.tag === 'span')));
  if (JSON.stringify(opts) !== JSON.stringify(['Push'])) errs.push('gitlab landing options ' + JSON.stringify(opts));
  c = seeded('p-land');
  c.setState({ fx: { ...c.state.fx, githubKeys: ['acme-github-api', 'acme-bot-api'] } });
  clickOption(c, 'Pull request');
  if (!pageText(c).includes('Which GitHub key opens the pull request?')) errs.push('no step 4b');
  clickOption(c, 'acme-bot-api');
  if (!pageText(c).includes('Repositories for Create: payments-api.')) errs.push('no repositories card after 4b');
  c = seeded('p-land');
  c.setState({ fx: { ...c.state.fx, workerOptions: [{ label: 'Container worker', desc: 'coder@1 on coder-2', facts: 'coder on coder-2', container: true }] } });
  clickOption(c, 'Push');
  click(c, 'Add another repository');
  typeInto(c, 'address', 'git@github.com:acme/payments-web.git');
  typeInto(c, 'branch', 'main');
  typeInto(c, 'name', 'payments-api');
  click(c, 'Continue');
  if (!pageText(c).includes('Another repository of this setup holds the name payments-api.')) errs.push('no duplicate binding name refusal');
  typeInto(c, 'name', 'payments-web');
  click(c, 'Continue');
  clickOption(c, 'acme-github-ssh');
  clickOption(c, 'Push');
  click(c, 'Continue');
  clickOption(c, 'Container worker');
  if (!pageText(c).includes('Which repository builds the container image?')) errs.push('no step 6b');
  clickOption(c, 'payments-api');
  if (!pageText(c).includes('Create the chat of Acme Payments?')) errs.push('no confirm after 6b');
  c = seeded('p-review');
  click(c, 'Change workers');
  clickOption(c, 'Coder only');
  const crs = receipts(c);
  if (!crs.some((r) => /^Changed · /.test(r)) || !pageText(c).includes('Workers coder on coder-1')) errs.push('change workers ' + JSON.stringify(crs));
  const confirmCards = find(c, (n) => n.tag === 'section' && n.attrs['aria-label'] === 'Confirm');
  if (confirmCards.length !== 2) errs.push(confirmCards.length + ' confirm cards after a change');
  c = seeded('p-review');
  click(c, 'Change the name');
  typeInto(c, 'project', 'acme-pay');
  click(c, 'Continue');
  if (!pageText(c).includes('project acme-pay')) errs.push('change the name did not update the confirm card');
  c = seeded('p-review');
  click(c, 'Change repositories');
  click(c, 'Skip for now');
  if (!pageText(c).includes('No repository. Apply waits for one.')) errs.push('skip repository fact');
  c = seeded('p-workers');
  click(c, 'Skip for now');
  if (!pageText(c).includes('No worker. Apply waits for one.')) errs.push('skip worker fact');
  c = seeded('p-ready');
  c.setState({ draft: '<b>hi</b>' });
  c.renderVals().onSend({ preventDefault() {} });
  const bubble = find(c, (n) => n.attrs['data-bubble'] === 'human')[0];
  if (!bubble || text(bubble) !== '<b>hi</b>') errs.push('human bubble ' + (bubble && text(bubble)));
});

run('N13 key retry, refusal slot, rail, focus, facts', (errs) => {
  let c = seeded('p-nokey');
  const before = c.calls.length;
  click(c, 'Continue');
  if (c.calls.length !== before + 1 || c.calls[before] !== 'repository.credential.list') errs.push('retry did not read the credentials');
  if (!pageText(c).includes('No SSH key exists.')) errs.push('refusal left while no key exists');
  c.setState({ fx: { ...c.state.fx, sshKeys: ['acme-github-ssh'] } });
  click(c, 'Continue');
  if (pageText(c).includes('No SSH key exists.')) errs.push('refusal stays after a key exists');
  clickOption(c, 'acme-github-ssh');
  if (!pageText(c).includes('How does a finished node land on main?')) errs.push('no landing after the retry');
  c = seeded('p-nokey');
  const q = find(c, (n) => n.attrs.role === 'alert' && text(n).startsWith('No SSH key exists.'))[0];
  if (!q) errs.push('no role=alert refusal outside the question text');
  const qt = find(c, (n) => n.tag === 'div' && n.kids.length > 0 && n.kids.every((k) => k.text !== undefined) && text(n).startsWith('Which SSH key reads'))[0];
  if (!qt || /No SSH key/.test(text(qt))) errs.push('refusal joined to the question');
  const r = seeded('p-resume').renderVals();
  if (r.railProject || !r.railSetup) errs.push('resume rail flags');
  c = seeded('p-resume');
  click(c, 'Continue');
  clickOption(c, 'acme-github-ssh');
  clickOption(c, 'Pull request');
  click(c, 'Continue');
  clickOption(c, 'Coder and reviewer');
  click(c, 'Create chat');
  const rv = c.renderVals();
  if (rv.railProject || !rv.railSetup) errs.push('resume end rail flags');
  c = seeded('p-ready');
  if (!pageText(c).includes('Repository payments-api') || !pageText(c).includes('Chat created')) errs.push('facts hidden after Create');
  c = seeded('p-noaccess');
  if (pageText(c).includes('Create makes the project')) errs.push('standard note shows after a failed write');
  if (!pageText(c).includes('The project acme-payments exists.')) errs.push('no exists note');
  c = seeded('p-name');
  click(c, 'Continue');
  if (c.state.focus !== 'nc-entry-2') errs.push('focus ' + c.state.focus);
  const addr = find(c, (n) => n.tag === 'input' && n.attrs.id === 'nc-2-address');
  if (addr.length !== 1) errs.push('no input nc-2-address');
  c = seeded('p-review');
  click(c, 'Create chat');
  if (c.state.focus !== 'nc-' + c.state.cards[c.state.cards.length - 1].id + '-receipt') errs.push('focus after Create ' + c.state.focus);
});

const failed = results.filter((r) => r.errs.length);
console.log(failed.length ? failed.length + ' of ' + results.length + ' checks fail' : 'all ' + results.length + ' checks pass');
process.exit(failed.length ? 1 : 0);
