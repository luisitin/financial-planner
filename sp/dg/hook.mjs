// records the text behind each 22-character digest a test works out (only those listed in RAWNEED, when given)
import { createRequire, syncBuiltinESMExports } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const c = require('node:crypto');
const OUT = process.env.RAWOUT;
if (OUT) {
  const NEED = process.env.RAWNEED ? new Set(fs.readFileSync(process.env.RAWNEED, 'utf8').split('\n').filter(Boolean)) : null;
  const real = c.createHash;
  c.createHash = function (alg, ...a) {
    const h = real.call(this, alg, ...a); const parts = []; let ok = true;
    const u = h.update.bind(h), d = h.digest.bind(h);
    h.update = (data, ...r) => { if (typeof data === 'string') parts.push(data); else ok = false; u(data, ...r); return h; };
    h.digest = (enc) => { const out = d(enc); if (ok && enc === 'base64url') { const k = out.slice(0, 22); if (!NEED || NEED.has(k)) fs.appendFileSync(`${OUT}.${process.pid}`, JSON.stringify({ d: k, raw: parts.join('') }) + '\n'); } return out; };
    return h;
  };
  syncBuiltinESMExports();
}
