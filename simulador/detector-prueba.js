// Prueba del detector de patrones con jugadores que tienen hábitos sembrados (se sabe la respuesta) y con uno sin hábitos (control).
// Uso: node detector-prueba.js [partidasPorJugador=30]
'use strict';
const { jugarPartida } = require('./partida.js');
const { legalCaptures } = require('../motor/reglas.js');
const A = require('./arquetipos.js');
const D = require('../motor/detector.js');
const semilla = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function jugadas(v) { const out = []; for (const c of v.hands[1]) { const o = legalCaptures(c, v.table); if (o.length) o.forEach(x => out.push({ c, o: x })); else out.push({ c, o: [] }); } return out; }
const elige = (js, rnd) => js[Math.floor(rnd() * js.length)];
const HABITOS = {
  control: (v, rnd) => elige(jugadas(v), rnd),
  // Cuando abre la sección juega el 3 si lo tiene; el resto al azar.
  abreConTres: (v, rnd) => { const js = jugadas(v); if (!v.lastPlayed) { const t = js.filter(j => j.c.value === 3); if (t.length) return elige(t, rnd); } return elige(js, rnd); },
  // Siempre levanta lo máximo.
  codicioso: (v, rnd) => A.ESTILOS.codicioso(v, rnd),
  // Al abrir suelta Q o J si tiene; nunca el As salvo que no tenga otra.
  abreConQ: (v, rnd) => { let js = jugadas(v); const sinAs = js.filter(j => j.c.value !== 1); if (sinAs.length) js = sinAs; if (!v.lastPlayed) { const q = js.filter(j => j.c.value === 9 || j.c.value === 8); if (q.length) return elige(q, rnd); } return elige(js, rnd); },
};

function correr(nombre, partidas, sem) {
  const est = D.nuevo(), rnd = semilla(sem);
  const humano = {
    elegir: v => {
      const p = HABITOS[nombre](v, rnd);
      const ctx = D.contexto({ abre: !v.lastPlayed, mesaN: v.table.length, sec: v.section, ult: v.lastPlayed && v.lastPlayed.player === 0 ? v.lastPlayed.card.value : 0, dif: v.score[1] - v.score[0], jug: v.played[1].length });
      D.aprender(est, ctx, { v: p.c.value, c: p.o.length ? 1 : 0 });
      return p;
    },
    reclamaRonda: () => true,
  };
  const rival = A.crear('aleatorio', semilla(sem + 1));
  for (let i = 0; i < partidas; i++) jugarPartida(i % 2 ? [rival, humano] : [humano, rival], { first: i % 2, rnd: semilla(sem * 1000 + i) });
  return { est, inf: D.informe(est, 6) };
}
// El «humano» ocupa el asiento 1 en las partidas impares y el 0 en las pares: se usa siempre la vista del asiento que le toca (índice 1).
const N = Number(process.argv[2] || 30);
for (const h of ['abreConTres', 'codicioso', 'abreConQ']) {
  const r = correr(h, N, 11);
  console.log(`\n== ${h} (${N} partidas, ${r.est.n} jugadas) → ${r.inf.length} hipótesis`);
  r.inf.forEach(x => console.log(`  ${x.texto}  [${x.aciertos}/${x.predicciones}, z=${x.z}]`));
}
let falsos = 0, corridas = Number(process.argv[3] || 12);
for (let s = 0; s < corridas; s++) { const r = correr('control', N, 100 + s); falsos += r.inf.length; if (r.inf.length) console.log('  control semilla', 100 + s, '→', r.inf.map(x => x.texto + ` (${x.aciertos}/${x.predicciones}, z=${x.z})`).join(' | ')); }
console.log(`\nControl sin hábitos: ${falsos} hipótesis en ${corridas} corridas de ${N} partidas (se espera ~0).`);
