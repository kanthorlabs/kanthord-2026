const fs = require('fs');
const path = require('path');

const STRICT = process.argv.includes('--strict');
const targets = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const DIR = process.env.KD_DIR || require('path').join(__dirname, '..') + '/kd-ui/project/';
const files = targets.length ? targets : fs.readdirSync(DIR).filter((f) => f.endsWith('.dc.html')).sort().map((f) => path.join(DIR, f));

const TRANSPARENT = new Set(['sc-if', 'sc-for']);
const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'wbr']);
const FLOW = /display\s*:\s*(inline-flex|flex|inline-grid|grid)\b/;
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

function templateOf(html) {
  const m = html.match(/<x-dc>([\s\S]*)<\/x-dc>/);
  return m ? m[1] : '';
}

function scan(file) {
  const tpl = templateOf(fs.readFileSync(file, 'utf8'));
  const stack = [];
  const out = { imports: 0, hits: [] };
  const real = () => [...stack].reverse().find((s) => !TRANSPARENT.has(s.tag));
  const settle = (frame) => {
    if (frame.content === 0 && frame.imports === 1) return;
    frame.cands.forEach((h) => out.hits.push(h));
  };
  const rootFrame = { tag: '(root)', attrs: '', content: 0, imports: 0, cands: [] };
  let last = 0;
  let m;
  TAG.lastIndex = 0;
  while ((m = TAG.exec(tpl))) {
    const between = tpl.slice(last, m.index);
    last = TAG.lastIndex;
    if (between.trim()) (real() || rootFrame).content++;
    if (!m[2]) continue;
    const [raw, closing, tag, attrs] = m;
    if (closing) {
      const at = stack.map((s) => s.tag).lastIndexOf(tag);
      if (at >= 0) {
        stack.slice(at).forEach((f) => { if (!TRANSPARENT.has(f.tag)) settle(f); });
        stack.length = at;
      }
      continue;
    }
    const selfClosed = /\/\s*$/.test(attrs);
    const parent = real() || rootFrame;
    if (tag === 'dc-import' && /\sname="StatusIcon"/.test(' ' + attrs)) {
      out.imports++;
      parent.imports++;
      const style = parent.attrs ? (parent.attrs.match(/(?:^|\s)style="([^"]*)"/) || [])[1] || '' : '';
      if (parent === rootFrame || !FLOW.test(style)) {
        const line = tpl.slice(0, m.index).split('\n').length;
        parent.cands.push({ line, parent: parent === rootFrame ? '(none)' : '<' + parent.tag + ' style="' + style + '">', snippet: raw.length > 110 ? raw.slice(0, 110) + '...' : raw });
      }
    } else if (!TRANSPARENT.has(tag)) parent.content++;
    if (!VOID.has(tag) && !selfClosed) stack.push({ tag, attrs, content: 0, imports: 0, cands: [] });
  }
  stack.forEach((f) => { if (!TRANSPARENT.has(f.tag)) settle(f); });
  settle(rootFrame);
  out.hits.sort((a, b) => a.line - b.line);
  return out;
}

let imports = 0;
let hits = 0;
files.forEach((f) => {
  const r = scan(f);
  imports += r.imports;
  hits += r.hits.length;
  r.hits.forEach((h) => console.log('HIT ' + path.basename(f) + ':' + h.line + ' parent ' + h.parent + ' -> ' + h.snippet));
});
console.log('[icon inline] files=' + files.length + ' checks=' + imports + ' hits=' + hits + ' mode=' + (STRICT ? 'strict' : 'report'));
process.exitCode = STRICT && hits ? 1 : 0;
