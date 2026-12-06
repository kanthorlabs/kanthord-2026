const fs = require('fs');
const nav = require('./lens/h_nav.js');
const { all, text } = nav;

const gateSource = fs.readFileSync(__dirname + '/status_gate.js', 'utf8');
const WORDS = new Function('return ' + gateSource.match(/const WORDS = (\{[\s\S]*?\n\});/)[1])();
const STATUS_WORDS = [...new Set(Object.values(WORDS).flat())];

let passes = 0, fails = 0;
const check = (id, ok, msg) => { if (ok) { passes++; console.log('PASS', id); } else { fails++; console.log('FAIL', id, '-', msg); process.exitCode = 1; } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const style = (n) => n.attrs.style || '';
const rowsOf = (root) => all(root, (n) => n.tag === 'li' && 'data-member' in n.attrs).map((x) => x.node);
const first = (root, pred) => (all(root, pred)[0] || {}).node;
const col = (li, k) => first(li, (n) => n.attrs['data-col'] === k);
const attentions = (root) => all(root, (n) => 'data-attention' in n.attrs).map((x) => x.node);
const icons = (root) => all(root, (n) => 'data-status-icon' in n.attrs).map((x) => x.node);
const links = (root) => all(root, (n) => n.tag === 'a').map((x) => x.node);
const timesOf = (n) => {
  if (n.text !== undefined) return (n.segments || []).filter((g) => g.time).map((g) => g.time);
  if (n.tag === 'time') return [n];
  return n.kids.flatMap(timesOf);
};
const plannedSpans = (root) => all(root, (n) => n.tag === 'span' && /planned\)?$/.test(text(n)) && style(n).includes('#9a5b12')).map((x) => x.node);
const withProps = (file, props) => { const c = nav.mount(file, ''); c.props = props; return c; };
const idEmpty = (c) => !/id=""/.test(nav.html(c));

const list = nav.mount('MemberList.dc.html', '');
const listRoot = nav.dom(list);
const section = first(listRoot, (n) => n.tag === 'section' && n.attrs['aria-label'] === 'Members');
const lis = rowsOf(listRoot);
const sample = list.sample();

check('M1a', !!section && all(section, (n) => n.tag === 'ul').length === 1 && lis.length === 4, 'one ul with 4 li');
check('M1b', eq(lis.map((l) => text(col(l, '1'))), ['Ulrich', 'Minh', 'Lan', 'Tien']), 'names ' + lis.map((l) => text(col(l, '1'))));
const line2 = lis.map((l) => text(first(l, (n) => n.tag === 'div' && /grid-row:2/.test(style(n)) && /grid-column:1/.test(style(n)))));
check('M1c', eq(line2, ['admin (planned)', 'teammate (planned)', 'guest (planned) · Team · capacity', 'guest (planned) · Release 2.4 sign-off']), 'line 2 ' + JSON.stringify(line2));
check('M1d', lis.every((l) => plannedSpans(l).some((s) => text(s) === '(planned)')), 'planned color');

check('M2a', lis.every((l) => style(l).includes('grid-template-columns:160px minmax(0,1fr) minmax(0,1fr)')), 'grid columns');
check('M2b', lis.every((l, i) => style(l).includes('border-bottom:1px solid #eef1ee') === (i < lis.length - 1)), 'row borders');


const ulNode = first(section, (n) => n.tag === 'ul');
const hostCell = (l) => first(l, (n) => n.tag === 'div' && /grid-row:2/.test(style(n)) && /grid-column:3/.test(style(n)));
const attWrap = all(listRoot, (n) => n.tag === 'div' && all(n, (x) => 'data-attention' in x.attrs).length > 0 && !('data-attention' in n.attrs) && /grid-row:3/.test(style(n))).map((x) => x.node)[0];
check('M1e', lis.every((l) => style(col(l, '1')).includes('font-size:13.5px;font-weight:500')), 'col 1 font');
check('M1f', lis.every((l) => style(col(l, '2')).includes('font-size:13.5px')), 'col 2 font');
check('M1g', lis.every((l) => style(hostCell(l)).includes('padding-left:22px')), 'host padding-left');
check('M2c', !!attWrap && style(attWrap).includes('grid-column:2 / span 2'), 'attention wrapper columns');
check('M2d', style(section).includes('overflow-x:auto') && style(ulNode).includes('min-width:560px'), 'section overflow and ul min-width');
check('M2e', lis.every((l) => ['1', '2', '3'].every((k) => style(col(l, k)).includes('min-width:0')) && style(hostCell(l)).includes('min-width:0')) && style(attWrap).includes('min-width:0'), 'cell min-width');
const att = attentions(listRoot);
check('M3', att.length === 1 && att[0].attrs['data-attention'] === 'qa-android' && text(att[0]) === 'qa-android in no binding' && style(att[0]).includes('color:#7a470c') && style(att[0]).includes('font-weight:500') && icons(att[0]).length === 0 && rowsOf(listRoot).indexOf(all(listRoot, (n) => n.tag === 'li' && all(n, (x) => x === att[0]).length > 0)[0].node) === 3, 'attention line');

const iconRows = icons(listRoot).map((n) => [n.attrs['data-status-icon'], (first(n, (x) => x.attrs.role === 'img') || { attrs: {} }).attrs['aria-label']]);
check('M4', eq(iconRows, [['off', 'Not connected'], ['Executing', 'Executing'], ['idle', 'Idle'], ['idle', 'Idle']]), JSON.stringify(iconRows));

const didTimes = lis.map((l) => timesOf(col(l, '2')));
check('M5a', didTimes.every((t) => t.length === 1 && t[0].attrs['data-ts'] === 'obj' && t[0].attrs.datetime) && eq(didTimes.map((t) => text(t[0])), ['08:12', '08:30', 'Wed 13:31', 'Thu 16:05']), 'did times');
check('M5b', lis.every((l) => !STATUS_WORDS.some((w) => text(col(l, '2')).startsWith(w))), 'did starts with a status word');

const anchors = links(listRoot);
check('M6a', eq(anchors.map(text), ['box-coder', 'box-mac', 'claude-lan', 'qa-android']) && anchors.every((a) => a.attrs['data-nav'] === 'chat'), 'links');
const hostOf = (l) => text(first(l, (n) => n.tag === 'div' && /grid-row:2/.test(style(n)) && /grid-column:3/.test(style(n))));
check('M6b', eq(lis.map(hostOf), ['homelab · planned', 'minh-mbp · planned', 'lan-mbp, external harness · planned', 'tien-pc · planned']), JSON.stringify(lis.map(hostOf)));
check('M6c', lis.every((l) => all(l, (n) => n.tag === 'span' && text(n) === '· planned' && style(n).includes('color:#9a5b12')).length === 1), 'planned host color');

const other = withProps('MemberList.dc.html', { sample: 'other' });
check('M7a', rowsOf(nav.dom(other)).length === 4 && attentions(nav.dom(other)).length === 0, 'sample other');
const viewerOther = withProps('MemberList.dc.html', { members: { ...sample, viewer: 'other' } });
check('M7b', attentions(nav.dom(viewerOther)).length === 0, 'viewer other');

const bare = { ...sample, rows: sample.rows.map((r) => ({ ...r })) };
bare.rows[1].doing = null;
bare.rows[0].doing = { ...bare.rows[0].doing, host: 'minh-mbp', count: '2 instances, 1 not connected' };
const edge = withProps('MemberList.dc.html', { members: bare });
const edgeRows = rowsOf(nav.dom(edge));
const noDoing = col(edgeRows[1], '3');
check('M8a', !noDoing || (!text(noDoing) && !all(noDoing, () => true).length), 'row with no doing');
check('M8b', hostOf(edgeRows[0]) === 'minh-mbp · 2 instances, 1 not connected · planned', hostOf(edgeRows[0]));
const withId = withProps('MemberList.dc.html', { members: { ...sample, domId: 'members-m41' } });
check('M8c', first(nav.dom(withId), (n) => n.tag === 'section').attrs.id === 'members-m41' && !('id' in section.attrs) && [list, other, viewerOther, edge, withId].every(idEmpty), 'section id');

const invite = nav.mount('Invite.dc.html', '');
const membersOf = (c) => first(nav.dom(c), (n) => n.attrs.id === 'members');
const name1 = (li) => text(col(li, '1'));
let m = membersOf(invite);
const inviteRows = rowsOf(m);
check('M9a', eq(inviteRows.map(name1), ['Ulrich', 'Minh', 'Lan']) && text(col(inviteRows[0], '2')) === 'Unblocked Backfill credential ids · 08:12' && attentions(m).length === 0, 'fresh invite members');
const clickCreate = (c) => { nav.click(c, 'Review'); nav.click(c, 'Copy command'); };
clickCreate(invite);
m = membersOf(invite);
const sentRows = rowsOf(m);
check('M9b', eq(sentRows.map(name1), ['Ulrich', 'Minh', 'Lan']) && all(nav.dom(invite), (n) => n.tag === 'textarea' && 'readonly' in n.attrs).map((x) => x.node.attrs.value).join() === 'kanthord auth jwt generate hoa' && text(col(sentRows[0], '2')) === 'Unblocked Backfill credential ids · 08:12', 'sent invite members');
check('M9c', links(m).length === 3 && links(m).every((a) => a.attrs.href === 'Team.dc.html?from=Invite.dc.html%23members#capacity' && a.attrs['data-nav'] === 'chat'), 'invite links');
nav.click(invite, 'Guest view (planned)');
const guestRoot = nav.dom(invite);
check('M9d', !first(guestRoot, (n) => n.attrs.id === 'members') && !first(guestRoot, (n) => n.attrs['aria-label'] === 'Members'), 'guest sees no members');
check('M9e', !/(color|background|padding|border|font-[a-z]+)\s*:/.test(JSON.stringify(invite.renderVals().memberList)), 'style in data');

const team = nav.mount('Team.dc.html', '');
const teamRoot = nav.dom(team);
check('M9f', team.renderVals().chatHeader.parts.some((p) => p.text === 'Ulrich (admin), Minh (teammate), Lan (guest)'), 'team header note');
check('M9g', !!first(teamRoot, (n) => n.attrs.id === 'capacity') && text(first(teamRoot, (n) => n.attrs['aria-label'] === 'Team capacity')).includes('Minh (teammate) · minh-mbp') && !text(teamRoot).includes('Minh (guest)'), 'team capacity');
const cap = nav.dom(nav.mount('CapacityTable.dc.html', ''));
check('M9h', text(cap).includes('Minh (teammate) · minh-mbp') && !text(cap).includes('Minh (guest)'), 'capacity sample');

console.log('passes ' + passes + ' fails ' + fails);
