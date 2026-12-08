/* CUARENTA · Amigos — reglas del juego (V2.02).
   Copia de la mecánica y del puntaje del juego Solo, sin pantalla: capturas por igualdad, suma y escalera, caída, limpia,
   ronda con su bono, «38 que no juegan», «4 de falta» y conteo de cartas. Todo el estado es JSON (se podrá guardar y enviar).
   Los jugadores son 0 y 1. Cada función recibe el estado E y devuelve la lista de eventos que ocurrieron. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Reglas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const R = ['A', '2', '3', '4', '5', '6', '7', 'J', 'Q', 'K'], SU = ['♠', '♥', '♦', '♣'];
  const V = {}; R.forEach((r, i) => { V[r] = i + 1; });

  function crearBaraja() {
    const out = [];
    SU.forEach((s, i) => R.forEach(r => out.push({ id: r + '.' + i, rank: r, suit: s, value: V[r], color: (i === 1 || i === 2) ? 'red' : 'black' })));
    return out;
  }
  // V2.33: el azar sale del generador criptográfico del navegador (53 bits por número); solo las pruebas pasan su propio generador repetible
  function azarSeguro() {
    const c = (typeof crypto !== 'undefined') ? crypto : (typeof self !== 'undefined' ? self.crypto : null);
    if (!c || !c.getRandomValues) return Math.random();
    const b = new Uint32Array(2); c.getRandomValues(b);
    return ((b[0] >>> 5) * 67108864 + (b[1] >>> 6)) / 9007199254740992;
  }
  function mezclar(a, rnd) {
    rnd = rnd || azarSeguro; a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // V2.50 (Solo V1.03.130) — BARAJADO JUSTO («una sí, una no»). Antes de repartir, cada vez que se baraja, se revisan las 4 repartidas de 5 cartas.
  // Una bandera por jugador para la RONDA (3 iguales en una mano) y una sola para las COINCIDENCIAS (4 o 5 cartas de una mano con el mismo valor
  // que las de la otra, en una misma repartida). Bandera 0: si el evento sale, se baraja de nuevo y la bandera pasa a 1. Bandera 1: el evento se
  // deja pasar y la bandera vuelve a 0. Una bandera solo pasa a 1 si su evento provocó la nueva barajada. Cuatro iguales en una mano no tiene
  // regla. V2.52 (Solo V1.03.151): cuatro iguales en una mano tiene su propia bandera (una sola, de cualquiera de los dos), con la misma regla. V2.53 (Solo V1.03.152): las banderas empiezan en 0 en CADA CICLO (y en cada partida y revancha). E.justa = { r: [0, 0], c: 0, q: 0 }.
  function coincidencias(a, b) { const m = {}; a.forEach(x => { m[x.value] = (m[x.value] || 0) + 1; }); let n = 0; b.forEach(x => { if (m[x.value] > 0) { m[x.value]--; n++; } }); return n; }
  function banderasNuevas() { return { r: [0, 0], c: 0, q: 0 }; }
  function barajaJusta(cartas, est, dealer, rnd) {
    if (!est || !Array.isArray(est.r)) est = banderasNuevas();
    const first = 1 - dealer; let d = null;
    for (let t = 0; t < 3000; t++) {
      d = mezclar(cartas, rnd); const ronda = [false, false]; let coin = false, cuatro = false;
      for (let k = 0; k < 4; k++) {
        const b = d.slice(10 * k, 10 * k + 10), manos = [b.slice(0, 5), b.slice(5)], dueno = [first, dealer];
        manos.forEach((h, q) => { const m = {}; h.forEach(x => { m[x.value] = (m[x.value] || 0) + 1; }); const mx = Math.max(...Object.values(m)); if (mx === 3) ronda[dueno[q]] = true; if (mx >= 4) cuatro = true; });
        if (coincidencias(manos[0], manos[1]) >= 4) coin = true;
      }
      const q = est.q | 0, rehacer = [0, 1].some(p => ronda[p] && est.r[p] === 0) || (coin && est.c === 0) || (cuatro && q === 0);
      if (rehacer) { const dis = { r: [0, 1].map(p => ronda[p] && est.r[p] === 0), c: coin && est.c === 0, q: cuatro && q === 0 }; [0, 1].forEach(p => { if (ronda[p] && est.r[p] === 0) est.r[p] = 1; }); if (coin && est.c === 0) est.c = 1; if (cuatro && q === 0) est.q = 1; (est.dsc = est.dsc || []).push(dis); continue; }
      est.pas = (ronda[0] || ronda[1] || coin || cuatro) ? { r: ronda.slice(), c: coin, q: cuatro } : null; // V2.69: lo que se dejó pasar con la bandera en 1 (se anota al cerrar la tanda)
      [0, 1].forEach(p => { if (ronda[p]) est.r[p] = 0; }); if (coin) est.c = 0; if (cuatro) est.q = 0; break;
    }
    rnd = rnd || azarSeguro;
    return regla5050(d, est, n => Math.floor(rnd() * n));
  }
  // V2.58 (Solo V1.03.169) — REGLA 50-50 (copia de la de index.html). Ya pasado el barajado justo y antes de repartir, solo en la SECCIÓN 1 de la tanda:
  // si las dos manos comparten exactamente 3 valores (cada valor cuenta una vez), se sortea sí/no al 50 %. No: no se cambia nada. Sí: se elige al azar
  // uno de esos valores en una de las dos manos (donde no esté repetido) y esa carta se cambia por una carta al azar de las secciones 2 a 4 que deje
  // exactamente 2 valores en común, sin crear rondas, cuatro iguales ni coincidencias de 4 que no estuvieran. Queda en est.f50 (sin cartas).
  function valoresComunes(a, b) { const s = new Set(b.map(x => x.value)); return [...new Set(a.map(x => x.value))].filter(v => s.has(v)); }
  function eventosSeccion(d, k) {
    const b = d.slice(10 * k, 10 * k + 10), m = [b.slice(0, 5), b.slice(5)];
    return m.map(h => { const c = {}; h.forEach(x => { c[x.value] = (c[x.value] || 0) + 1; }); const mx = Math.max(...Object.values(c)); return (mx === 3 ? 1 : 0) | (mx >= 4 ? 2 : 0); }).concat(coincidencias(m[0], m[1]) >= 4 ? 4 : 0);
  }
  function regla5050(d, est, azar) {
    if (est) est.f50 = null;
    const com = valoresComunes(d.slice(0, 5), d.slice(5, 10));
    if (com.length !== 3) return d;
    if (azar(2) === 0) { if (est) est.f50 = { si: false, cambio: false }; return d; }
    const nuevos = (d2, k) => { const a = eventosSeccion(d, k), b = eventosSeccion(d2, k); return b.some((x, i) => x & ~a[i]); };
    const ops = [];
    com.forEach(v => [0, 1].forEach(l => {
      const h = d.slice(5 * l, 5 * l + 5); if (h.filter(x => x.value === v).length !== 1) return;
      const pos = 5 * l + h.findIndex(x => x.value === v), cands = [];
      for (let j = 10; j < d.length; j++) {
        const d2 = d.slice(); [d2[pos], d2[j]] = [d2[j], d2[pos]];
        if (valoresComunes(d2.slice(0, 5), d2.slice(5, 10)).length !== 2) continue;
        if (nuevos(d2, 0) || nuevos(d2, Math.floor(j / 10))) continue;
        cands.push(d2);
      }
      if (cands.length) ops.push(cands);
    }));
    if (!ops.length) { if (est) est.f50 = { si: true, cambio: false }; return d; }
    const cands = ops[azar(ops.length)];
    if (est) est.f50 = { si: true, cambio: true };
    return cands[azar(cands.length)];
  }
  // V2.59 — BARAJADO JUSTO Y 50-50 PARA 4 JUGADORES (dos parejas). La misma lógica que con 2, adaptada a 4 manos: la tanda tiene 2 secciones
  // de 20 cartas (5 por jugador, en el orden en que se reparten: primero quien está a la derecha del repartidor y al final el repartidor).
  // Una bandera de RONDA por jugador (r: [0, 0, 0, 0]), una sola de COINCIDENCIAS (4 o 5 cartas con el mismo valor entre dos manos RIVALES
  // vecinas de la misma sección) y una sola de CUATRO IGUALES. La 50-50 mira, en la sección 1, cada par de manos rivales vecinas.
  // Las funciones de 2 jugadores (barajaJusta, regla5050) no cambian.
  function banderasNuevas4() { return { r: [0, 0, 0, 0], c: 0, q: 0 }; }
  const manos4 = (d, k) => { const b = d.slice(20 * k, 20 * k + 20); return [0, 1, 2, 3].map(j => b.slice(5 * j, 5 * j + 5)); }; // j = orden de reparto
  function barajaJusta4(cartas, est, dealer, rnd) {
    if (!est || !Array.isArray(est.r) || est.r.length !== 4) est = banderasNuevas4();
    const first = (dealer + 1) % 4; let d = null;
    for (let t = 0; t < 3000; t++) {
      d = mezclar(cartas, rnd); const ronda = [false, false, false, false]; let coin = false, cuatro = false;
      for (let k = 0; k < 2; k++) {
        const m = manos4(d, k);
        m.forEach((h, j) => { const c = {}; h.forEach(x => { c[x.value] = (c[x.value] || 0) + 1; }); const mx = Math.max(...Object.values(c)); if (mx === 3) ronda[(first + j) % 4] = true; if (mx >= 4) cuatro = true; });
        for (let j = 0; j < 4; j++) if (coincidencias(m[j], m[(j + 1) % 4]) >= 4) coin = true;
      }
      const q = est.q | 0, rehacer = ronda.some((x, p) => x && est.r[p] === 0) || (coin && est.c === 0) || (cuatro && q === 0);
      if (rehacer) { const dis = { r: ronda.map((x, p) => x && est.r[p] === 0), c: coin && est.c === 0, q: cuatro && q === 0 }; ronda.forEach((x, p) => { if (x && est.r[p] === 0) est.r[p] = 1; }); if (coin && est.c === 0) est.c = 1; if (cuatro && q === 0) est.q = 1; (est.dsc = est.dsc || []).push(dis); continue; }
      est.pas = (ronda.some(Boolean) || coin || cuatro) ? { r: ronda.slice(), c: coin, q: cuatro } : null; // V2.69
      ronda.forEach((x, p) => { if (x) est.r[p] = 0; }); if (coin) est.c = 0; if (cuatro) est.q = 0; break;
    }
    rnd = rnd || azarSeguro;
    return regla5050_4(d, est, n => Math.floor(rnd() * n));
  }
  function eventosSeccion4(d, k) { // banderas por mano (1 ronda, 2 cuatro iguales) y por par de rivales vecinos (4 coincidencias)
    const m = manos4(d, k);
    return m.map(h => { const c = {}; h.forEach(x => { c[x.value] = (c[x.value] || 0) + 1; }); const mx = Math.max(...Object.values(c)); return (mx === 3 ? 1 : 0) | (mx >= 4 ? 2 : 0); })
      .concat([0, 1, 2, 3].map(j => (coincidencias(m[j], m[(j + 1) % 4]) >= 4 ? 4 : 0)));
  }
  function regla5050_4(d, est, azar) {
    if (est) est.f50 = null;
    const comunes = dd => { const m = manos4(dd, 0); return [0, 1, 2, 3].map(j => valoresComunes(m[j], m[(j + 1) % 4]).length); };
    const antes = comunes(d), pares = [0, 1, 2, 3].filter(j => antes[j] === 3);
    if (!pares.length) return d;
    if (azar(2) === 0) { if (est) est.f50 = { si: false, cambio: false }; return d; }
    const nuevos = (d2, k) => { const a = eventosSeccion4(d, k), b = eventosSeccion4(d2, k); return b.some((x, i) => x & ~a[i]); };
    const ops = [];
    pares.forEach(j => {
      const m = manos4(d, 0), par = [j, (j + 1) % 4];
      valoresComunes(m[par[0]], m[par[1]]).forEach(v => par.forEach(l => {
        if (m[l].filter(x => x.value === v).length !== 1) return;
        const pos = 5 * l + m[l].findIndex(x => x.value === v), cands = [];
        for (let i = 20; i < d.length; i++) {
          const d2 = d.slice(); [d2[pos], d2[i]] = [d2[i], d2[pos]];
          const despues = comunes(d2);
          if (despues[j] !== 2) continue; // ese par queda con exactamente 2 valores en común
          if (despues.some((n, x) => n >= 3 && antes[x] < 3)) continue; // ningún otro par llega a 3
          if (nuevos(d2, 0) || nuevos(d2, 1)) continue;
          cands.push(d2);
        }
        if (cands.length) ops.push(cands);
      }));
    });
    if (!ops.length) { if (est) est.f50 = { si: true, cambio: false }; return d; }
    const cands = ops[azar(ops.length)];
    if (est) est.f50 = { si: true, cambio: true };
    return cands[azar(cands.length)];
  }
  // V2.53 (Solo V1.03.152) — HISTÓRICO DEL BARAJADO: cada baraja descartada se anota (ronda de quién, cuatro iguales en una mano o coincidencias), sin cartas.
  function anotarBarajados(E, ciclo, ev) {
    const a = (E.justa && E.justa.dsc) || []; if (E.justa) E.justa.dsc = [];
    E.barajados = E.barajados || [];
    a.forEach(x => { const r = { ciclo, ronda: x.r.map(Boolean), cuatro: !!x.q, coincidencias: !!x.c }; E.barajados.push(r); if (ev) ev.push(Object.assign({ tipo: 'rebaraja' }, r)); });
    // V2.58: resultado de la regla 50-50 de esta tanda (solo si la sección 1 traía 3 valores en común), sin cartas
    const f = E.justa && E.justa.f50;
    if (f) { const r = { ciclo, si: !!f.si, cambio: !!f.cambio }; (E.cincuenta = E.cincuenta || []).push(r); if (ev) ev.push(Object.assign({ tipo: 'cincuenta' }, r)); }
  }
  // V2.69: lo que la baraja servida traía y se dejó pasar (bandera en 1). Se anota al cerrar la tanda o al terminar la partida, cuando esas cartas ya se jugaron.
  function anotarPaso(E, ev) {
    const x = E.justa && E.justa.pas; if (!x) return; E.justa.pas = null;
    const r = { ciclo: E.cycle, ronda: x.r.map(Boolean), cuatro: !!x.q, coincidencias: !!x.c };
    (E.pasados = E.pasados || []).push(r); if (ev) ev.push(Object.assign({ tipo: 'paso' }, r));
  }
  function semilla(n) { // generador repetible para las pruebas
    return function () { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const ordenar = h => h.sort((a, b) => a.value - b.value || SU.indexOf(a.suit) - SU.indexOf(b.suit));

  // ---- capturas (idénticas a Solo) ----
  function combinaciones(a, k, start, cur, out) {
    start = start || 0; cur = cur || []; out = out || [];
    if (cur.length === k) { out.push(cur.slice()); return out; }
    for (let i = start; i <= a.length - (k - cur.length); i++) { cur.push(a[i]); combinaciones(a, k, i + 1, cur, out); cur.pop(); }
    return out;
  }
  function expandirCaptura(base, c, mesa) {
    const ids = new Set(base.map(x => x.id));
    // La escalera continúa con una carta de cada valor siguiente y nunca pasa de K (10).
    for (let value = c.value + 1; value <= 10; value++) {
      const next = mesa.find(x => x.value === value && !ids.has(x.id));
      if (!next) break;
      ids.add(next.id);
    }
    return mesa.filter(x => ids.has(x.id));
  }
  function capturasLegales(c, mesa) {
    const out = [], seen = new Set();
    const add = base => {
      const found = expandirCaptura(base, c, mesa);
      const key = found.map(x => x.id).sort().join('|');
      if (!seen.has(key)) { seen.add(key); out.push(found); }
    };
    for (const x of mesa.filter(x => x.value === c.value)) add([x]); // igualdad
    if (c.value >= 2 && c.value <= 7) { // suma de dos o más cartas numéricas menores; J, Q y K nunca suman
      const numericas = mesa.filter(x => x.value >= 1 && x.value < c.value);
      for (let k = 2; k <= numericas.length; k++) {
        for (const grupo of combinaciones(numericas, k)) if (grupo.reduce((s, x) => s + x.value, 0) === c.value) add(grupo);
      }
    }
    return out;
  }

  // ---- puntajes ----
  function puntosConteo(n) { if (n <= 19) return 0; if (n === 20) return 6; const raw = n - 14; return raw % 2 === 0 ? raw : raw + 1; }
  function valorRonda(h) { const m = {}; h.forEach(c => { m[c.value] = (m[c.value] || 0) + 1; }); const v = Object.keys(m).find(k => m[k] === 3); return v === undefined ? null : Number(v); }
  const cuatroIguales = h => Object.values(h.reduce((m, c) => (m[c.value] = (m[c.value] || 0) + 1, m), {})).some(n => n === 4);
  const tiene38 = (E, p) => E.opts.rule38 && E.score[p] === 38;

  // Suma puntos respetando «38 que no juegan» (con 38 solo suma una caída). p es el equipo (con 2 jugadores, el jugador).
  // Con 4 jugadores, los avisos que son de toda la pareja llevan «equipo» en vez de «jugador».
  const quienEq = (E, t) => ((E.n || 2) === 4 ? { equipo: t } : { jugador: t });
  function sumar(E, p, pts, fuente, ev) {
    if (tiene38(E, p)) { ev.push(Object.assign({ tipo: 'bloqueo38' }, quienEq(E, p), { puntos: pts, por: fuente })); return false; }
    const antes = E.score[p]; E.score[p] += pts;
    if (E.opts.rule38 && antes < 38 && E.score[p] === 38) ev.push(Object.assign({ tipo: 'llega38' }, quienEq(E, p)));
    return true;
  }
  function terminar(E, ganador, motivo, ev, asiento) { // ganador: equipo (con 2 jugadores, el jugador); asiento: quien tenía las cuatro iguales (solo con 4)
    anotarPaso(E, ev); // V2.69
    E.estado = 'fin'; E.ganador = ganador; E.motivo = motivo;
    const e = { tipo: 'fin', ganador, motivo, puntos: E.score.slice() };
    if ((E.n || 2) === 4 && Number.isInteger(asiento)) e.jugador = asiento;
    ev.push(e);
  }

  // ---- partida ----
  // V2.59 — 2 o 4 jugadores. Con 4 (E.n = 4) juegan dos parejas: los asientos 0 y 2 son el equipo 0 y los asientos 1 y 3, el equipo 1
  // (los compañeros quedan frente a frente). Turno, mano, ronda y «última carta jugada» van por ASIENTO; marcador, cartas levantadas,
  // «4 de falta» y «38 que no juegan» van por EQUIPO. Se juega hacia la derecha: después del asiento s juega (s + 1) % 4. La tanda tiene
  // 2 secciones (5 cartas por jugador en cada una) y el repartidor pasa al jugador siguiente al cerrar la tanda.
  // Con 2 jugadores (sin E.n) asiento y equipo son lo mismo y todo funciona exactamente igual que antes.
  const NJ = E => E.n || 2;
  const equipo = (E, s) => (NJ(E) === 4 ? s % 2 : s);
  const siguiente = (E, s) => (s + 1) % NJ(E);
  const secciones = E => (NJ(E) === 4 ? 2 : 4);
  const conEquipo = (E, o, t) => (NJ(E) === 4 ? Object.assign(o, { equipo: t }) : o); // los avisos de 4 jugadores dicen de qué equipo es

  function nueva(op) {
    op = op || {}; const rnd = op.rnd || azarSeguro, n = op.jugadores === 4 ? 4 : 2;
    const dealer = Number.isInteger(op.dealer) && op.dealer >= 0 && op.dealer < n ? op.dealer : (n === 2 ? (rnd() < 0.5 ? 0 : 1) : Math.floor(rnd() * 4));
    const asientos = v => Array.from({ length: n }, () => (typeof v === 'function' ? v() : v));
    const E = {
      v: 1, opts: { rule38: !!op.rule38, falta4: !!op.falta4 },
      justa: n === 4 ? banderasNuevas4() : banderasNuevas(), deck: null, hands: asientos(() => []), table: [], captured: [[], []], score: [0, 0],
      dealer, turn: 0, section: 1, cycle: 1, lastPlayed: null,
      rounda: asientos(false), rondaVal: asientos(null), rondaClaimed: asientos(false), rondaFall: asientos(false), s1Captured: [false, false],
      estado: 'jugando', ganador: null, motivo: ''
    };
    if (n === 4) { E.n = 4; delete E.rondaFall; E.rondaPor = asientos(null); } // rondaPor[h]: asiento rival que hizo caída sobre la ronda de h
    E.deck = n === 4 ? barajaJusta4(crearBaraja(), E.justa, E.dealer, rnd) : barajaJusta(crearBaraja(), E.justa, E.dealer, rnd);
    E.dealerInicial = E.dealer; // quién repartió primero (en la revancha reparte el siguiente)
    const ev = []; anotarBarajados(E, 1, ev); repartir(E, ev); E.eventosIniciales = ev; return E;
  }
  function repartir(E, ev) {
    const n = NJ(E), first = siguiente(E, E.dealer); E.hands = Array.from({ length: n }, () => []);
    // V2.41: de 5 en 5: primero las 5 cartas seguidas del que comienza, luego las del siguiente… y al final las de quien reparte
    for (let k = 0; k < n; k++) { const s = (first + k) % n; for (let i = 0; i < 5; i++) E.hands[s].push(E.deck.shift()); }
    E.hands.forEach(ordenar);
    E.turn = first; E.lastPlayed = null; E.rondaClaimed = E.hands.map(() => false);
    if (n === 4) E.rondaPor = E.hands.map(() => null); else E.rondaFall = [false, false];
    E.rondaVal = E.hands.map(valorRonda); E.rounda = E.rondaVal.map(v => v !== null);
    if (E.section === 1) E.s1Captured = [false, false];
    ev.push({ tipo: 'reparto', seccion: E.section, ciclo: E.cycle, repartidor: E.dealer, comienza: first });
    const cuatro = E.hands.findIndex(cuatroIguales);
    if (cuatro !== -1) terminar(E, equipo(E, cuatro), 'cuatro', ev, cuatro); // cuatro cartas iguales en el reparto: gana quien las tiene (con 4, su pareja)
  }
  const opciones = (E, p, id) => { const c = E.hands[p] && E.hands[p].find(x => x.id === id); return c ? capturasLegales(c, E.table) : []; };

  function puedeRonda(E, p) {
    return E.estado === 'jugando' && E.turn === p && !!E.rounda[p] && !E.rondaClaimed[p] && E.hands[p].length === 5 && !tiene38(E, equipo(E, p));
  }
  function reclamarRonda(E, p) {
    if (!puedeRonda(E, p)) return { ok: false, error: 'ronda' };
    const ev = [], t = equipo(E, p); E.rondaClaimed[p] = true;
    sumar(E, t, 2, 'ronda', ev);
    ev.push(conEquipo(E, { tipo: 'ronda', jugador: p, valor: R[E.rondaVal[p] - 1], puntos: 2 }, t));
    if (E.score[t] >= 40) terminar(E, t, '40', ev);
    return { ok: true, eventos: ev };
  }

  function jugar(E, p, id, indice, rnd) {
    if (E.estado !== 'jugando') return { ok: false, error: 'fin' };
    if (E.turn !== p) return { ok: false, error: 'turno' };
    const c = E.hands[p].find(x => x.id === id); if (!c) return { ok: false, error: 'carta' };
    const opts = capturasLegales(c, E.table); let take;
    if (opts.length > 1) {
      if (indice === undefined || indice === null || !opts[indice]) return { ok: false, error: 'elegir', opciones: opts };
      take = opts[indice];
    } else take = opts[0] || [];
    const ev = [], previa = E.lastPlayed, t = equipo(E, p);
    const caida = !!(previa && equipo(E, previa.jugador) !== t && previa.carta.value === c.value && take.some(x => x.id === previa.carta.id));
    const limpia = take.length > 0 && E.table.filter(x => !take.some(y => y.id === x.id)).length === 0;
    E.hands[p] = E.hands[p].filter(x => x.id !== c.id);
    E.table = E.table.filter(x => !take.some(y => y.id === x.id));
    if (take.length) E.captured[t].push(...take, c); else E.table.push(c);
    let pts = (caida ? 2 : 0) + (limpia ? 2 : 0);
    const antes = E.score[t];
    if (tiene38(E, t) && pts) { if (caida) pts = 2; else { ev.push(Object.assign({ tipo: 'bloqueo38' }, quienEq(E, t), { puntos: pts, por: 'limpia' })); pts = 0; } }
    if (pts) { E.score[t] += pts; if (E.opts.rule38 && antes < 38 && E.score[t] === 38) ev.push(Object.assign({ tipo: 'llega38' }, quienEq(E, t))); }
    E.lastPlayed = { jugador: p, carta: c };
    if (take.length && E.section === 1) E.s1Captured[t] = true;
    if (caida) { // caída sobre la ronda reclamada de un rival
      if (NJ(E) === 4) E.hands.forEach((h, s) => { if (equipo(E, s) !== t && E.rondaClaimed[s] && E.rondaVal[s] === c.value && E.rondaPor[s] === null) E.rondaPor[s] = p; });
      else if (E.rondaClaimed[1 - p] && E.rondaVal[1 - p] === c.value) E.rondaFall[p] = true;
    }
    E.turn = siguiente(E, p);
    ev.push(conEquipo(E, { tipo: 'jugada', jugador: p, carta: c, captura: take, caida, limpia, puntos: pts }, t));
    if (E.score[t] >= 40) { terminar(E, t, (E.opts.rule38 && antes === 38) ? 'caida38' : '40', ev); return { ok: true, eventos: ev }; }
    if (E.hands.every(h => !h.length)) cerrarSeccion(E, ev, rnd);
    return { ok: true, eventos: ev };
  }

  function cerrarSeccion(E, ev, rnd) {
    const n = NJ(E), gano = () => E.score[0] >= 40 || E.score[1] >= 40;
    if (n === 4) {
      for (let h = 0; h < 4; h++) { // confirmación de cada ronda y bono de +4 para la pareja rival si uno de ellos hizo caída sobre ella
        if (!E.rondaClaimed[h] || E.rondaVal[h] == null) continue;
        const f = 1 - equipo(E, h), por = E.rondaPor[h];
        ev.push({ tipo: 'rondaConfirmada', jugador: h, equipo: equipo(E, h), valor: R[E.rondaVal[h] - 1], caida: por !== null, por });
        if (por !== null && sumar(E, f, 4, 'bono', ev)) ev.push({ tipo: 'bonoRonda', jugador: por, equipo: f, dueno: h, puntos: 4 });
      }
    } else {
      for (const h of [0, 1]) { // confirmación de la ronda y bono de +4 si el rival hizo caída sobre ella
        if (E.rondaClaimed[h] && E.rondaVal[h] != null) {
          const f = 1 - h, cayo = E.rondaFall[f];
          ev.push({ tipo: 'rondaConfirmada', jugador: h, valor: R[E.rondaVal[h] - 1], caida: cayo });
          if (cayo && sumar(E, f, 4, 'bono', ev)) ev.push({ tipo: 'bonoRonda', jugador: f, puntos: 4 });
        }
      }
    }
    if (gano()) { terminar(E, E.score[0] >= 40 ? 0 : 1, '40', ev); return; }
    if (E.opts.falta4 && E.section === 1) { // 4 de falta: el equipo de quien reparte no levantó nada en la primera mano y el rival sí
      const d = E.dealer, dt = equipo(E, d), r = 1 - dt;
      if (!E.s1Captured[dt] && E.s1Captured[r]) {
        if (sumar(E, r, 4, 'falta', ev)) ev.push(n === 4 ? { tipo: 'falta4', equipo: r, repartidor: d, puntos: 4 } : { tipo: 'falta4', jugador: r, repartidor: d, puntos: 4 });
        if (gano()) { terminar(E, E.score[0] >= 40 ? 0 : 1, '40', ev); return; }
      }
    }
    if (E.section < secciones(E)) { E.section++; repartir(E, ev); return; }
    // fin de la tanda: conteo de cartas (solo suma el equipo que levantó más; con 20–20 suma 6 el que no repartió)
    const a = E.captured[0].length, b = E.captured[1].length; let pa = 0, pb = 0;
    if (a === 20 && b === 20) { if (equipo(E, E.dealer) === 1) pa = 6; else pb = 6; }
    else if (a > b) pa = puntosConteo(a); else if (b > a) pb = puntosConteo(b);
    anotarPaso(E, ev); // V2.69
    ev.push({ tipo: 'conteo', capturadas: [a, b], puntos: [pa, pb] });
    if (pa > 0) sumar(E, 0, pa, 'conteo', ev);
    if (pb > 0) sumar(E, 1, pb, 'conteo', ev);
    if (gano()) { terminar(E, E.score[0] >= 40 ? 0 : 1, '40', ev); return; }
    const prox = siguiente(E, E.dealer), cartas = [...E.table, ...E.captured[0], ...E.captured[1]];
    E.justa = n === 4 ? banderasNuevas4() : banderasNuevas(); // V2.53: las banderas empiezan en 0 en cada tanda
    E.deck = n === 4 ? barajaJusta4(cartas, E.justa, prox, rnd) : barajaJusta(cartas, E.justa, prox, rnd); anotarBarajados(E, E.cycle + 1, ev);
    E.table = []; E.captured = [[], []]; E.dealer = prox; E.section = 1; E.cycle++; E.lastPlayed = null;
    ev.push({ tipo: 'ciclo', ciclo: E.cycle });
    repartir(E, ev);
  }

  return { R, SU, V, crearBaraja, mezclar, barajaJusta, regla5050, barajaJusta4, regla5050_4, equipo, siguiente, secciones, valoresComunes, semilla, capturasLegales, expandirCaptura, combinaciones, puntosConteo, valorRonda, nueva, opciones, puedeRonda, reclamarRonda, jugar };
});
