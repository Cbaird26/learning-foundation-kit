// Build a generators module from the shared head, the given part files and the shared tail, and load it.
// Usage: const GEN = require('./gen_lib.js').load(['/home/claude/architecture/src/gen/part_c7.js']);
const fs = require('fs'), path = require('path');
const SRC = '/home/claude/architecture/src/gen';
function parts(argv) {
  const ps = argv.filter((a) => a.endsWith('.js'));
  if (ps.length) return ps.map((p) => path.resolve(p));
  return fs.readdirSync(SRC).filter((f) => /^part_.*\.js$/.test(f)).sort().map((f) => path.join(SRC, f));
}
function load(ps) {
  let out = fs.readFileSync(path.join(SRC, 'head.js'), 'utf8');
  for (const p of ps) out += '\n' + fs.readFileSync(p, 'utf8').replace(/\n+$/, '') + '\n';
  out += '\n' + fs.readFileSync(path.join(SRC, 'tail.js'), 'utf8');
  const file = path.join(__dirname, 'tmp', 'gen_combined_' + process.pid + '_' + Date.now() + '.js');
  fs.writeFileSync(file, out);
  try { return require(file); } finally { try { fs.unlinkSync(file); } catch (e) { /* ignore */ } }
}
module.exports = { parts, load };
