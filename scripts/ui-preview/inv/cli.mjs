const { Command } = await import(process.env.KD_COMMANDER || new URL('../../../engine/node_modules/commander/index.js', import.meta.url).href);
const valid = (v) => typeof v === 'string' && !!v.trim() && v.length <= 64;
export function parse(argv) {
  const p = new Command('kanthord'); p.exitOverride(); p.configureOutput({ writeErr: () => {}, writeOut: () => {} });
  let out;
  const auth = p.command('auth'); const jwt = auth.command('jwt');
  jwt.command('generate').argument('[username]', '', (v) => { if (!valid(v)) throw new Error('invalid_username'); return v; })
    .option('--name <display>', '', (v) => { if (!valid(v)) throw new Error('invalid_name'); return v; })
    .option('--binding <b>').option('--project <p>').option('--output [path]').option('--endpoint <u>').option('--config <path>')
    .action((u, o) => { out = { u, name: o.name }; });
  try { p.parse(argv, { from: 'user' }); return out; } catch (e) { return { err: e.code || e.message }; }
}
