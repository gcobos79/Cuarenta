// Auditoría de decisiones del Nivel 4 «Leyenda» (solo simulador; el juego no la usa).
// Juega partidas del Nivel 4 contra otro nivel y, en cada jugada del Nivel 4 con más de una opción,
// mira las cartas reales del rival (cosa que Don nunca hace al decidir) para calcular cuánto valía
// cada opción con información completa hasta el final de la sección. Así separa:
//   - ERRORES SEGUROS: Don ya podía saber la mano del rival (todas las cartas no vistas eran suyas)
//     y aun así no eligió lo mejor. Esto es una falla del motor, no mala suerte.
//   - APUESTAS PERDIDAS: con cartas ocultas, la jugada razonable salió mal contra la mano real.
//     Es normal que existan; sirve para ver en qué tipo de jugadas pierde más.
// Uso: node auditoria.js [partidas] [rival] [config JSON del Nivel 4] [ejemplos]
// Ejemplo: node auditoria.js 400 3 '{"muestrasFijas":24}' 8
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os = require('os');

const TIPOS = {
  dejoCaptura: 'Soltó una carta pudiendo levantar',
  otraCaptura: 'Levantó, pero otra captura era mejor',
  capturoMal: 'Levantó cuando convenía soltar',
  soltoOtra: 'Soltó una carta, pero convenía soltar otra',
};
const nombre = c => c.rank + c.suit;
const jug = m => nombre(m.c) + (m.o.length ? ' levantando ' + m.o.map(nombre).join(' ') : ' (suelta)');

if (isMainThread) {
  const [n = '200', rival = '3', cfg = '{"muestrasFijas":24}', nEj = '8'] = process.argv.slice(2);
  const total = Number(n), hilos = Math.max(1, os.cpus().length);
  let offset = 0; const t0 = Date.now();
  const res = [];
  const trabajos = Array.from({ length: hilos }, (_, i) => {
    const k = Math.floor(total / hilos) + (i < total % hilos ? 1 : 0);
    const w = new Worker(__filename, { workerData: { k, offset, rival, cfg: JSON.parse(cfg) } });
    offset += k;
    return new Promise((ok, mal) => { w.on('message', m => { res.push(m); ok(); }); w.on('error', mal); });
  });
  Promise.all(trabajos).then(() => {
    const A = { rivalDec: 0, rivalOpt: 0, rivalPerdida: 0, cuarenta: 0, partidas: 0, ganadas: 0, decisiones: 0, optimas: 0, perdida: 0, seguras: 0, erroresSeguros: 0, perdidaSegura: 0, tipos: {}, tiposSeguros: {}, ejemplos: [] };
    for (const r of res) {
      for (const k of ['rivalDec', 'rivalOpt', 'rivalPerdida', 'cuarenta', 'partidas', 'ganadas', 'decisiones', 'optimas', 'perdida', 'seguras', 'erroresSeguros', 'perdidaSegura']) A[k] += r[k];
      for (const [t, v] of Object.entries(r.tipos)) { A.tipos[t] = A.tipos[t] || { veces: 0, puntos: 0 }; A.tipos[t].veces += v.veces; A.tipos[t].puntos += v.puntos; }
      for (const [t, v] of Object.entries(r.tiposSeguros)) { A.tiposSeguros[t] = A.tiposSeguros[t] || { veces: 0, puntos: 0 }; A.tiposSeguros[t].veces += v.veces; A.tiposSeguros[t].puntos += v.puntos; }
      A.ejemplos.push(...r.ejemplos);
    }
    const pct = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '—';
    const f = x => x.toFixed(2);
    const lineasTipo = T => Object.entries(T).sort((a, b) => b[1].puntos - a[1].puntos)
      .map(([t, v]) => `  - ${TIPOS[t]}: ${v.veces} veces, ${f(v.puntos)} puntos (${f(v.puntos / A.partidas)} por partida)`).join('\n') || '  (ninguno)';
    console.log(`AUDITORÍA DEL NIVEL 4 contra el Nivel ${rival} · ${A.partidas} partidas · ${((Date.now() - t0) / 1000).toFixed(0)} s · config ${cfg}
Ganó el Nivel 4: ${pct(A.ganadas, A.partidas)}
Decisiones revisadas (con más de una opción): ${A.decisiones}
Mejor jugada posible aun viendo las cartas del rival: ${A.optimas} (${pct(A.optimas, A.decisiones)})
Puntos perdidos frente a quien ve todo: ${f(A.perdida)} (${f(A.perdida / A.partidas)} por partida). Incluye la mala suerte normal de no ver las cartas.
Para comparar, el Nivel ${rival} con la misma revisión: mejor jugada ${pct(A.rivalOpt, A.rivalDec)}; pierde ${f(A.rivalPerdida / A.partidas)} puntos por partida (Leyenda: ${f(A.perdida / A.partidas)}).
Jugadas que, viendo las cartas, cambiaban quién llegaba a 40 en esa sección: ${A.cuarenta} (${f(A.cuarenta / A.partidas)} por partida).

ERRORES SEGUROS (Don ya podía saber la mano del rival): ${A.erroresSeguros} de ${A.seguras} decisiones así (${pct(A.erroresSeguros, A.seguras)}), ${f(A.perdidaSegura)} puntos.
${lineasTipo(A.tiposSeguros)}

APUESTAS PERDIDAS (con cartas ocultas), por tipo:
${lineasTipo(A.tipos)}`);
    const ej = A.ejemplos.sort((a, b) => b.perdida - a.perdida).slice(0, Number(nEj));
    if (ej.length) {
      console.log('\nEJEMPLOS DE ERRORES SEGUROS (los que más costaron):');
      for (const e of ej) console.log(`- ${e.donde} · marcador ${e.marcador} · mesa: ${e.mesa} · Don: ${e.don} · rival: ${e.rival}\n  Jugó ${e.jugo} (${f(e.vJugo)}); lo mejor era ${e.mejor} (${f(e.vMejor)}). Pierde ${f(e.perdida)}.`);
    }
  });
} else {
  const { jugarPartida } = require('./partida.js');
  const reglas = require('../motor/reglas.js');
  const L = require('./niveles-actuales.js');
  const N4 = require('../motor/nivel4.js');
  const semilla = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const { k, offset, rival, cfg } = workerData;
  const motor = N4.crear(reglas, cfg);
  const juez = N4.crear(reglas, { muestrasFijas: 1, pesoVictoria: 0 }); // puntos reales, sin el bono de llegar a 40
  const juezGana = N4.crear(reglas, { muestrasFijas: 1 }); // con el bono: dice si la jugada cambió quién llega a 40
  const reclamaRonda = v => L.shouldClaimRonda(v);
  const R = { rivalDec: 0, rivalOpt: 0, rivalPerdida: 0, cuarenta: 0, partidas: 0, ganadas: 0, decisiones: 0, optimas: 0, perdida: 0, seguras: 0, erroresSeguros: 0, perdidaSegura: 0, tipos: {}, tiposSeguros: {}, ejemplos: [] };
  const suma = (T, t, p) => { T[t] = T[t] || { veces: 0, puntos: 0 }; T[t].veces++; T[t].puntos += p; };

  const auditado = {
    reclamaRonda,
    elegir(V) {
      const pick = motor.elegir(V);
      const cands = [];
      for (const c of V.hands[1]) { const o = reglas.legalCaptures(c, V.table); (o.length ? o : [[]]).forEach(x => cands.push({ c, o: x })); }
      if (cands.length < 2 || !V.hands[0].length) return pick;
      // Solo para auditar: valor de cada opción contra la mano REAL del rival.
      const vals = cands.map(m => juez.valor(V, m, V.hands[0]));
      const iJ = cands.findIndex(m => m.c.id === pick.c.id && m.o.length === pick.o.length && m.o.every(x => pick.o.some(y => y.id === x.id)));
      let iM = 0; for (let i = 1; i < vals.length; i++) if (vals[i] > vals[iM]) iM = i;
      const perdida = Math.max(0, vals[iM] - vals[iJ]);
      const vg = cands.map(m => juezGana.valor(V, m, V.hands[0]));
      if (Math.max(...vg) - vg[iJ] >= 50) R.cuarenta++;
      // ¿Podía Don saber la mano del rival? Sí, si todas las cartas que no ha visto están en esa mano.
      const vistas = new Set([...V.hands[1], ...V.table, ...V.captured[0], ...V.captured[1]].map(c => c.id));
      const seguro = 40 - vistas.size === V.hands[0].length;
      R.decisiones++; if (seguro) R.seguras++;
      if (perdida < 1e-9) { R.optimas++; return pick; }
      R.perdida += perdida;
      const j = cands[iJ], m = cands[iM];
      const tipo = !j.o.length ? (m.o.length ? 'dejoCaptura' : 'soltoOtra') : (m.o.length ? 'otraCaptura' : 'capturoMal');
      if (seguro) {
        R.erroresSeguros++; R.perdidaSegura += perdida; suma(R.tiposSeguros, tipo, perdida);
        R.ejemplos.push({ perdida, vJugo: vals[iJ], vMejor: vals[iM], jugo: jug(j), mejor: jug(m),
          donde: `tanda ${V.cycleNo} sección ${V.section}`, marcador: `Don ${V.score[1]} – rival ${V.score[0]}`,
          mesa: V.table.map(nombre).join(' ') || 'vacía', don: V.hands[1].map(nombre).join(' '), rival: V.hands[0].map(nombre).join(' ') });
        if (R.ejemplos.length > 40) { R.ejemplos.sort((a, b) => b.perdida - a.perdida); R.ejemplos.length = 20; }
      } else suma(R.tipos, tipo, perdida);
      return pick;
    },
  };
  // El rival se revisa igual (solo la cuenta), para tener con qué comparar.
  const otro = { reclamaRonda, elegir(V) {
    const pick = L.choose(V, Number(rival));
    const cands = [];
    for (const c of V.hands[1]) { const o = reglas.legalCaptures(c, V.table); (o.length ? o : [[]]).forEach(x => cands.push({ c, o: x })); }
    if (cands.length < 2 || !V.hands[0].length) return pick;
    const vals = cands.map(m => juez.valor(V, m, V.hands[0]));
    const iJ = cands.findIndex(m => m.c.id === pick.c.id && m.o.length === pick.o.length && m.o.every(x => pick.o.some(y => y.id === x.id)));
    const perdida = Math.max(...vals) - vals[iJ];
    R.rivalDec++; if (perdida < 1e-9) R.rivalOpt++; else R.rivalPerdida += perdida;
    return pick;
  } };
  for (let i = 0; i < k; i++) {
    const g = offset + i, sw = g % 2, first = (g >> 1) % 2;
    const r = jugarPartida(sw ? [otro, auditado] : [auditado, otro], { first, rnd: semilla(1000003 * (g >> 1) + 7) });
    R.partidas++; if (r.winner === (sw ? 1 : 0)) R.ganadas++;
  }
  parentPort.postMessage(R);
}
