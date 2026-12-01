// ¿Ayuda el perfil a Leyenda? Leyenda con y sin el modelo del jugador, contra jugadores defensivos con un hábito sembrado.
// Mismos repartos y mismos asientos en las dos versiones. El detector aprende primero con 40 partidas del jugador (contra el azar) y se congela.
// Uso: node etapa3-prueba.js <partidas> [muestras=24]
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');
const HABITOS = ['sinHabito', 'abreConTres', 'guardaAs', 'abreConTresYGuardaAs'];
const semilla = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

if (isMainThread) {
  const total = Number(process.argv[2] || 200), muestras = Number(process.argv[3] || 24), hilos = os.cpus().length;
  (async () => {
    for (const hab of HABITOS) {
      const r = { con: { g: 0, d: 0 }, sin: { g: 0, d: 0 }, n: 0 }; let off = 0;
      await Promise.all(Array.from({ length: hilos }, (_, i) => {
        const k = Math.floor(total / hilos) + (i < total % hilos ? 1 : 0), o = off; off += k;
        return new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { hab, k, o, muestras } }); w.on('message', m => { for (const x of ['con', 'sin']) { r[x].g += m[x].g; r[x].d += m[x].d; } r.n += m.k; res(); }); w.on('error', rej); });
      }));
      const f = x => { const p = r[x].g / r.n, se = Math.sqrt(p * (1 - p) / r.n); return `${(100 * p).toFixed(1)} % [${(100 * (p - 1.96 * se)).toFixed(1)}–${(100 * (p + 1.96 * se)).toFixed(1)}] · dif. media de puntos ${(r[x].d / r.n).toFixed(2)}`; };
      console.log(`${hab.padEnd(22)} n=${r.n}\n   Leyenda SIN perfil: ${f('sin')}\n   Leyenda CON perfil: ${f('con')}`);
    }
  })();
} else {
  const { jugarPartida } = require('./partida.js');
  const { legalCaptures } = require('../motor/reglas.js');
  const L = require('./niveles-actuales.js'), A = require('./arquetipos.js'), D = require('../motor/detector.js');
  const { hab, k, o, muestras } = workerData;
  const jug = v => { const out = []; for (const c of v.hands[1]) { const x = legalCaptures(c, v.table); if (x.length) x.forEach(q => out.push({ c, o: q })); else out.push({ c, o: [] }); } return out; };
  // Jugador defensivo con un hábito: abre con 3 si lo tiene · guarda el As hasta el final.
  const humano = (rnd, est) => ({
    elegir: v => {
      const abre3 = (hab === 'abreConTres' || hab === 'abreConTresYGuardaAs') && !v.lastPlayed && v.hands[1].some(c => c.value === 3);
      const sinAs = (hab === 'guardaAs' || hab === 'abreConTresYGuardaAs') && v.hands[1].length > 1;
      const filtro = x => (!abre3 || x.c.value === 3) && (!sinAs || x.c.value !== 1);
      const p = A.ESTILOS.defensivo({ ...v, filtroJugadas: filtro }, rnd);
      if (est) { const ctx = D.contexto({ abre: !v.lastPlayed, mesaN: v.table.length, sec: v.section, ult: v.lastPlayed && v.lastPlayed.player === 0 ? v.lastPlayed.card.value : 0, dif: v.score[1] - v.score[0], jug: v.played[1].length }); D.aprender(est, ctx, { v: p.c.value, c: p.o.length ? 1 : 0 }); }
      return p;
    }, reclamaRonda: () => true,
  });
  // 1) El detector aprende al jugador contra el azar.
  const est = D.nuevo(), hAprende = humano(semilla(7), est), rAz = A.crear('aleatorio', semilla(8));
  for (let i = 0; i < 40; i++) jugarPartida(i % 2 ? [rAz, hAprende] : [hAprende, rAz], { first: i % 2, rnd: semilla(5000 + i) });
  // 2) Modelo del jugador, a partir de lo aprendido (solo datos públicos de la sección).
  const modelo = V => {
    const all = V.historial || [], out = [];
    all.forEach((h, i) => {
      if (h.p !== 0) return;
      const ctx = D.contexto({ abre: i === 0, mesaN: h.mesaAntes.length, sec: V.section, ult: i > 0 && all[i - 1].p === 1 ? all[i - 1].c.value : 0, dif: V.score[0] - V.score[1], jug: all.slice(0, i).filter(x => x.p === 0).length });
      out.push(D.distribucion(est, ctx));
    });
    return out;
  };
  const mk = (con, s) => { const e = require('../motor/nivel4.js').crear(require('../motor/reglas.js'), { muestrasFijas: muestras, random: semilla(s), modeloRival: con ? modelo : null }); return { elegir: v => e.elegir(v), reclamaRonda: v => L.shouldClaimRonda(v) }; };
  const res = { con: { g: 0, d: 0 }, sin: { g: 0, d: 0 }, k };
  for (let i = 0; i < k; i++) {
    const n = o + i, sw = n % 2, first = (n >> 1) % 2;
    for (const x of ['sin', 'con']) {
      const don = mk(x === 'con', 31 * n + 1), h = humano(semilla(77 * n + 3), null);
      const r = jugarPartida(sw ? [h, don] : [don, h], { first, rnd: semilla(1000003 * (n >> 1) + 7) });
      const s = sw ? 1 : 0; if (r.winner === s) res[x].g++;
      res[x].d += Math.min(40, r.score[s]) - Math.min(40, r.score[1 - s]);
    }
  }
  parentPort.postMessage(res);
}
