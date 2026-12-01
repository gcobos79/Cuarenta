// CUARENTA · Don Barajón — DETECTOR DE PATRONES (modo sombra).
//
// Observa al jugador humano, inventa hipótesis por su cuenta y mide si aciertan. NO decide jugadas: Don Barajón no lo usa para jugar.
// Funciona igual en el juego (navegador) y en el simulador (Node).
//
// Qué usa: SOLO datos públicos en el momento de la jugada (quién abre, cartas en mesa, valores ya jugados, marcador, sección).
// Nunca mira la mano del jugador. Se predice ANTES de contar la jugada real y se aprende DESPUÉS (evaluación prospectiva, sin trampa).
//
// Hipótesis: cada una es «mirando estas 0, 1 o 2 pistas del contexto, el jugador hace lo que hizo casi siempre en ese contexto».
// Se genera cada combinación de pistas (no las escribe una persona) y para dos objetivos: el VALOR de la carta y si LEVANTA o suelta.
// Una hipótesis solo cuenta si acierta más que la base (la jugada más habitual del jugador sin mirar ninguna pista) en las mismas
// ocasiones, y con evidencia suficiente para no confundir el azar con un patrón (prueba de signos con umbral alto, porque se prueban muchas).
(function (root) {
  'use strict';

  const PISTAS = ['abre', 'mesa', 'sec', 'ult', 'marc', 'jug'];
  const MIN_CLAVE = 3;     // veces vistas un contexto antes de que la hipótesis se atreva a predecir
  const MIN_PRED = 15;     // predicciones mínimas de un contexto antes de poder informarlo
  const Z_MIN = 4.5;        // evidencia mínima (se prueban muchas hipótesis a la vez)
  const VALOR = { 1: 'As', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: 'J', 9: 'Q', 10: 'K' };

  // Contexto público de una jugada (todo discreto).
  //   abre: 1 si abre la sección (nadie ha jugado) · mesaN: cartas en mesa · sec: 1-4 · ult: valor de la última carta del rival (0 si no hay)
  //   dif: marcador propio − rival · jug: cuántas cartas suyas ya jugó en la sección
  function contexto(d) {
    return {
      abre: d.abre ? 1 : 0,
      mesa: d.mesaN === 0 ? 0 : d.mesaN <= 2 ? 1 : 2,
      sec: d.sec,
      ult: d.ult || 0,
      marc: d.dif < -4 ? -1 : d.dif > 4 ? 1 : 0,
      jug: d.jug,
    };
  }

  // Todas las combinaciones de 0, 1 y 2 pistas.
  const COMBOS = [[]];
  for (let i = 0; i < PISTAS.length; i++) COMBOS.push([PISTAS[i]]);
  for (let i = 0; i < PISTAS.length; i++) for (let j = i + 1; j < PISTAS.length; j++) COMBOS.push([PISTAS[i], PISTAS[j]]);

  const claveDe = (combo, ctx) => combo.map(p => ctx[p]).join('|');
  const argmax = cuentas => {
    let m = 0, k = null, empate = false;
    for (const x in cuentas) { if (cuentas[x] > m) { m = cuentas[x]; k = x; empate = false; } else if (cuentas[x] === m) empate = true; }
    return empate ? null : k;
  };
  const total = cuentas => { let t = 0; for (const x in cuentas) t += cuentas[x]; return t; };

  function nuevo() { return { n: 0, h: {} }; } // h[objetivo][combo] = { [clave]: {c:{val:veces}, p, a, d1, d2} }

  function predice(reg, ctx, combo) {
    const r = reg && reg[claveDe(combo, ctx)];
    if (!r || total(r.c) < MIN_CLAVE) return null;
    return argmax(r.c);
  }

  // real = { v: valor de la carta jugada, c: 1 si levantó, 0 si soltó }. Predice y puntúa con lo aprendido hasta ahora, y después aprende.
  function aprender(est, ctx, real) {
    const objetivos = { v: String(real.v), c: String(real.c) };
    for (const ob of ['v', 'c']) {
      const H = est.h[ob] = est.h[ob] || {};
      const baseReg = (H['base'] = H['base'] || {})[''];
      const basePred = predice(H['base'], ctx, []);
      const preds = [];
      for (const combo of COMBOS) {
        const id = combo.join('+') || 'base', reg = H[id] = H[id] || {};
        preds.push([combo, id, reg, predice(reg, ctx, combo)]);
      }
      for (const [combo, id, reg, pred] of preds) {
        const k = claveDe(combo, ctx), r = reg[k] = reg[k] || { c: {}, p: 0, a: 0, d1: 0, d2: 0 };
        if (pred !== null && combo.length && basePred !== null) {
          const acierta = pred === objetivos[ob], baseAcierta = basePred === objetivos[ob];
          r.p++; if (acierta) r.a++;
          if (acierta && !baseAcierta) r.d1++; else if (!acierta && baseAcierta) r.d2++;
        }
        r.c[objetivos[ob]] = (r.c[objetivos[ob]] || 0) + 1;
      }
    }
    est.n++;
  }

  const NOMBRE_PISTA = {
    abre: v => v ? 'cuando abres la sección' : 'cuando respondes',
    mesa: v => v === 0 ? 'con la mesa vacía' : v === 1 ? 'con 1 o 2 cartas en mesa' : 'con 3 o más cartas en mesa',
    sec: v => 'en la sección ' + v,
    ult: v => v ? 'después de que Don juega el ' + VALOR[v] : 'sin carta previa del rival',
    marc: v => v < 0 ? 'yendo perdiendo' : v > 0 ? 'yendo ganando' : 'con el marcador parejo',
    jug: v => 'en tu jugada ' + (Number(v) + 1) + ' de la sección',
  };

  // Hipótesis que cumplen la evidencia, de más a menos fuerte. Cada una: { texto, aciertos, predicciones, base, z }
  function informe(est, maxItems = 5) {
    const out = [];
    if (!est) return out;
    for (const ob of ['v', 'c']) {
      const H = est.h[ob] || {};
      for (const id in H) {
        if (id === 'base') continue;
        const combo = id.split('+');
        for (const k in H[id]) {
          const r = H[id][k];
          if (r.p < MIN_PRED || r.d1 <= r.d2) continue;
          const z = (r.d1 - r.d2) / Math.sqrt(r.d1 + r.d2);
          if (z < Z_MIN || (r.d1 - r.d2) / r.p < 0.15) continue; // mejora clara sobre la base
          const vals = k.split('|'), pred = argmax(r.c);
          const ctxTxt = combo.map((p, i) => NOMBRE_PISTA[p](Number(vals[i]))).join(', ');
          const que = ob === 'v' ? 'juegas el ' + VALOR[pred] : (pred === '1' ? 'levantas' : 'sueltas');
          out.push({ ob, texto: (ctxTxt ? ctxTxt.charAt(0).toUpperCase() + ctxTxt.slice(1) + ': ' : '') + que, aciertos: r.a, predicciones: r.p, z: +z.toFixed(1), d1: r.d1, d2: r.d2 });
        }
      }
    }
    // Si varias hipótesis dan exactamente los mismos aciertos (describen lo mismo con más pistas), deja la más corta; luego ordena.
    const mejor = new Map();
    out.forEach(x => { const k = x.ob + '|' + x.aciertos + '|' + x.predicciones + '|' + x.z; const o = mejor.get(k); if (!o || x.texto.length < o.texto.length) mejor.set(k, x); });
    const unicos = [...mejor.values()].sort((a, b) => b.z - a.z);
    return unicos.slice(0, maxItems);
  }

  // Probabilidad estimada de que el jugador juegue cada valor (1..10) en un contexto, mezclando las pistas con más datos.
  // Es el «modelo del jugador»: sirve para razonar qué cartas pudo tener, nunca para ver su mano. Devuelve un arreglo de 11 posiciones (0 sin uso).
  function distribucion(est, ctx, alfa = 3) {
    const Hv = (est && est.h && est.h.v) || {};
    const base = ((Hv.base || {})[''] || { c: {} }).c, tb = total(base) || 1;
    const pb = v => ((base[v] || 0) + 0.5) / (tb + 5);
    const num = new Array(11).fill(0); let den = 0;
    for (const combo of COMBOS) {
      if (!combo.length) continue;
      const r = (Hv[combo.join('+')] || {})[claveDe(combo, ctx)];
      if (!r) continue;
      const t = total(r.c); if (!t) continue;
      for (let v = 1; v <= 10; v++) num[v] += t * ((r.c[v] || 0) + alfa * pb(v)) / (t + alfa);
      den += t;
    }
    const out = new Array(11).fill(0); let sum = 0;
    for (let v = 1; v <= 10; v++) { out[v] = den ? (num[v] + 2 * pb(v)) / (den + 2) : pb(v); sum += out[v]; }
    for (let v = 1; v <= 10; v++) out[v] = Math.max(0.02, out[v] / sum);
    return out;
  }

  // Estado compacto para guardar en el dispositivo: solo contextos con al menos 2 observaciones.
  function compactar(est) {
    const o = { n: est.n, h: {} };
    for (const ob in est.h) {
      o.h[ob] = {};
      for (const id in est.h[ob]) {
        const m = {};
        for (const k in est.h[ob][id]) { const r = est.h[ob][id][k]; if (total(r.c) >= 2) m[k] = r; }
        if (Object.keys(m).length) o.h[ob][id] = m;
      }
    }
    return o;
  }

  const api = { PISTAS, VALOR, contexto, nuevo, aprender, informe, compactar, distribucion, constantes: { MIN_CLAVE, MIN_PRED, Z_MIN } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DonDetector = api;
})(typeof self !== 'undefined' ? self : this);
