// Etapa 0 del plan de perfiles: jugadores de prueba con estilos fijos (solo para el simulador).
// Cada uno ve únicamente su mano, la mesa y lo ya jugado. No hay cambios en el juego.
'use strict';
const { legalCaptures } = require('../motor/reglas.js');

function jugadas(v) {
  const out = [];
  for (const c of v.hands[1]) {
    const opts = legalCaptures(c, v.table);
    if (opts.length) for (const o of opts) out.push({ c, o }); else out.push({ c, o: [] });
  }
  if (v.filtroJugadas) { const f = out.filter(v.filtroJugadas); if (f.length) return f; } // opcional: restringe las jugadas (para jugadores con hábitos)
  return out;
}
const mejor = (js, f, rnd) => { // elige el de mayor f; desempata al azar
  let b = -Infinity, bs = [];
  for (const j of js) { const s = f(j); if (s > b + 1e-9) { b = s; bs = [j]; } else if (Math.abs(s - b) <= 1e-9) bs.push(j); }
  return bs[Math.floor(rnd() * bs.length)];
};
const copiasVistas = (v, val) => [...v.table, ...v.captured[0], ...v.captured[1], ...v.hands[1]].filter(x => x.value === val).length;

const ESTILOS = {
  aleatorio: (v, rnd) => { const js = jugadas(v); return js[Math.floor(rnd() * js.length)]; },
  // Siempre levanta lo máximo posible; si no puede, suelta una carta al azar.
  codicioso: (v, rnd) => mejor(jugadas(v), j => j.o.length * 10, rnd),
  // Levanta lo mínimo (pero levanta); si no puede, suelta la más baja.
  minimo: (v, rnd) => mejor(jugadas(v), j => (j.o.length ? 100 - j.o.length * 10 : 0) - j.c.value * .01, rnd),
  cartaAlta: (v, rnd) => mejor(jugadas(v), j => j.c.value, rnd),
  cartaBaja: (v, rnd) => mejor(jugadas(v), j => -j.c.value, rnd),
  // Defensivo: evita dejar en la mesa valores cuyas copias aún pueden estar en la mano del rival; prefiere dejar la mesa corta.
  defensivo: (v, rnd) => mejor(jugadas(v), j => {
    const quedan = v.table.length - j.o.length + (j.o.length ? 0 : 1);
    const riesgo = j.o.length ? 0 : (4 - copiasVistas(v, j.c.value));
    return -riesgo * 3 - quedan * .5 + (j.o.length ? 1 : 0);
  }, rnd),
  // «Cae en cebos»: levanta siempre que puede con la carta más alta que lo permita (se queda sin cartas altas y deja la mesa expuesta);
  // si no puede, suelta la más baja.
  cebos: (v, rnd) => mejor(jugadas(v), j => j.o.length ? 100 + j.c.value + j.o.length * .1 : -j.c.value, rnd),
};
function crear(nombre, rnd = Math.random) {
  const f = ESTILOS[nombre]; if (!f) throw new Error('estilo: ' + nombre);
  return { elegir: v => f(v, rnd), reclamaRonda: () => true };
}
module.exports = { crear, ESTILOS };
