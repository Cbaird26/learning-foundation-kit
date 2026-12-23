// Build a generators module from the shared head, the given part files and the shared tail, and load it.
// Usage: const GEN = require('./gen_lib.js').load(require('./gen_lib.js').parts(process.argv.slice(2)));
// The generators look up the chemistry library and the structure engine when they run, as they do in the page.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'gen');
globalThis.ToEMol = require(path.join(ROOT, 'src', 'mol.js'));
globalThis.ToEChem = require(path.join(ROOT, 'src', 'chemlib.js'));
function parts(argv) {
  const ps = argv.filter((a) => a.endsWith('.js'));
  if (ps.length) return ps.map((p) => path.resolve(p));
  return fs.readdirSync(SRC).filter((f) => /^part_.*\.js$/.test(f)).sort().map((f) => path.join(SRC, f));
}
function load(ps) {
  let out = fs.readFileSync(path.join(SRC, 'head.js'), 'utf8');
  for (const p of ps) out += '\n' + fs.readFileSync(p, 'utf8').replace(/\n+$/, '') + '\n';
  out += '\n' + fs.readFileSync(path.join(SRC, 'tail.js'), 'utf8');
  fs.mkdirSync(path.join(__dirname, 'tmp'), { recursive: true });
  const file = path.join(__dirname, 'tmp', 'gen_combined_' + process.pid + '_' + Date.now() + '.js');
  fs.writeFileSync(file, out);
  try { return require(file); } finally { try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
}
module.exports = { parts, load, ROOT };
