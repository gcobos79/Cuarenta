// Etapa 0: Leyenda (o Nivel 3) contra cada arquetipo.  Uso: node etapa0.js <nivel> <partidas> [config JSON]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const NOMBRES = ['aleatorio', 'codicioso', 'minimo', 'cartaAlta', 'cartaBaja', 'defensivo', 'cebos'];
const semilla = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
if (isMainThread) {
  const [nivel = '4', n = '200', cfg = '{}'] = process.argv.slice(2);
  const hilos = os.cpus().length, total = Number(n);
  (async () => {
    for (const est of NOMBRES) {
      let g = 0, hechas = 0, pa = 0, pb = 0, t0 = Date.now(), off = 0;
      const ws = Array.from({ length: hilos }, (_, i) => {
        const k = Math.floor(total / hilos) + (i < total % hilos ? 1 : 0), o = off; off += k;
        return new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { nivel, est, k, o, cfg: JSON.parse(cfg) } }); w.on('message', m => { g += m.g; hechas += m.k; pa += m.pa; pb += m.pb; res(); }); w.on('error', rej); });
      });
      await Promise.all(ws);
      const p = g / hechas, se = Math.sqrt(p * (1 - p) / hechas);
      console.log(JSON.stringify({ nivel, contra: est, partidas: hechas, gana: +(100 * p).toFixed(1), ic95: [+(100 * (p - 1.96 * se)).toFixed(1), +(100 * (p + 1.96 * se)).toFixed(1)], ptsNivel: +(pa / hechas).toFixed(1), ptsArq: +(pb / hechas).toFixed(1), seg: +((Date.now() - t0) / 1000).toFixed(0) }));
    }
  })();
} else {
  const { jugarPartida } = require('./partida.js');
  const L = require('./niveles-actuales.js');
  const { nivel, est, k, o, cfg } = workerData;
  const Don = Number(nivel) === 4
    ? (e => ({ elegir: v => e.elegir(v), reclamaRonda: v => L.shouldClaimRonda(v) }))(require('../motor/nivel4.js').crear(require('../motor/reglas.js'), cfg))
    : { elegir: v => L.choose(v, Number(nivel)), reclamaRonda: v => L.shouldClaimRonda(v) };
  const A = require('./arquetipos.js').crear(est, semilla(99 + o));
  let g = 0, pa = 0, pb = 0;
  for (let i = 0; i < k; i++) {
    const n = o + i, sw = n % 2, first = (n >> 1) % 2;
    const r = jugarPartida(sw ? [A, Don] : [Don, A], { first, rule38: false, falta4: false, rnd: semilla(1000003 * (n >> 1) + 7) });
    const s = sw ? 1 : 0; if (r.winner === s) g++;
    pa += Math.min(40, r.score[s]); pb += Math.min(40, r.score[1 - s]);
  }
  parentPort.postMessage({ g, k, pa, pb });
}
