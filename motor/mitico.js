// CUARENTA · motor del NIVEL 6 «MÍTICO» (Destroyer v5, 11-12-2026).
// Únicos cambios al copiarlo al juego: en el navegador se publica como DonMitico (antes DonNivel5) y busca DonMiticoRed / DonMiticoPol
// (antes DonNivel5Red / DonNivel5Pol); en Node lee mitico-red.json, mitico-pol.json y mitico-rasgos.js.
//
// Misma base que Leyenda (no mira cartas ocultas: arma manos posibles del rival con las cartas no vistas y
// calcula la sección completa con minimax), con tres mejoras:
//  1. Valor aprendido: al final de cada sección no cuenta «puntos + 0,5 por carta»; usa una red neuronal pequeña
//     entrenada con miles de partidas simuladas que estima la PROBABILIDAD DE GANAR LA PARTIDA según el marcador,
//     las cartas levantadas, la sección, quién reparte y lo que queda en la mesa.
//  2. Deducción: si el rival tenía ronda y no la reclamó (Leyenda siempre la reclama), su mano no tenía trío.
//  3. Ronda pensada: decide si reclamar su ronda comparando el cálculo con y sin reclamar.
// Funciona en el navegador y en Node. No usa la mano real del rival: solo su tamaño.
(function (root) {
  'use strict';

  const DEFAULTS = {
    muestrasFijas: 0,     // >0: exactamente estas manos posibles por jugada (sin reloj)
    minMuestras: 32, maxMuestras: 600, tiempoMs: 1500,
    eval: 'red',          // 'red' (valor aprendido) o 'l4' (como Leyenda: puntos + pesoCarta por carta)
    pesoCarta: 0.5, pesoVictoria: 100,
    red: null,            // pesos de la red (si no, se busca DonNivel5Red / ./red.json)
    deduccionRonda: true, // el rival que reparte con trío lo reclama siempre (Leyenda)
    creerSoltar: 0.25,
    rondaPensada: true,
    desempate: true,
    mezcla: 3,            // suma esto x (diferencia de puntos y cartas, como Leyenda) al valor de la red: sigue sumando puntos aunque ya vaya ganando
    memoHoja: true,
    unaPorValor: true,    // no repite jugadas con cartas del mismo valor (mismo resultado, más rápido)
    memoMundos: true,     // si sale otra vez una mano posible con los mismos valores, reusa su cálculo
    respuesta: 0.45,      // a la primera respuesta del rival le da este peso a lo que suele jugar (y el resto a su mejor defensa)
    lectura: true,        // leer las jugadas del rival: pesa cada mano posible según qué tan probable era que jugara lo que jugó
    pesoLectura: 0.5,     // exponente de esa probabilidad (0 = no leer)
    manosLectura: 300,    // manos posibles que se pesan por jugada
    pol: null,            // pesos del modelo de cómo juega el rival (si no, DonNivel5Pol / ./pol.json)
    aprender: true,       // adapta ese modelo a cada rival: al cerrar cada sección ya se conocen las 5 cartas que tuvo
    tasaAprender: 0.1, anclaPrior: 0.0003,
  };

  // ---------- Red de valor: P(ganar la partida) al cerrar una sección ----------
  function crearRed(W) {
    if (!W) return null;
    const { L1w, L1b, L2w, L2b, L3w, L3b } = W;
    const H1 = L1b.length, H2 = L2b.length, NI = L1w.length / H1;
    const h1 = new Float64Array(H1), h2 = new Float64Array(H2);
    return function (x) {
      for (let j = 0; j < H1; j++) { let s = L1b[j]; for (let i = 0; i < NI; i++) s += x[i] * L1w[i * H1 + j]; h1[j] = s > 0 ? s : 0; }
      for (let j = 0; j < H2; j++) { let s = L2b[j]; for (let i = 0; i < H1; i++) s += h1[i] * L2w[i * H2 + j]; h2[j] = s > 0 ? s : 0; }
      let s = L3b[0]; for (let i = 0; i < H2; i++) s += h2[i] * L3w[i];
      return 1 / (1 + Math.exp(-s));
    };
  }
  // Rasgos desde el punto de vista de «yo» (asiento 1). sec = sección que acaba de cerrar (1..3) o 0 = inicio de tanda.
  function rasgos(sMe, sOp, cMe, cOp, sec, yoReparto, mesa, out) {
    const x = out || new Float64Array(24);
    x.fill(0);
    x[0] = sMe / 40; x[1] = sOp / 40; x[2] = (sMe - sOp) / 20;
    x[3] = Math.max(0, 40 - sMe) <= 6 ? 1 : 0; x[4] = Math.max(0, 40 - sOp) <= 6 ? 1 : 0;
    x[5] = (cMe - cOp) / 10; x[6] = (cMe + cOp) / 40;
    x[7] = cMe >= 20 ? 1 : 0; x[8] = cOp >= 20 ? 1 : 0;
    x[9] = sec === 0 ? 1 : 0; x[10] = sec === 1 ? 1 : 0; x[11] = sec === 2 ? 1 : 0; x[12] = sec === 3 ? 1 : 0;
    x[13] = yoReparto ? 1 : 0;
    const n = mesa ? mesa.length : 0;
    x[14] = n / 5; x[15] = n === 0 ? 1 : 0; x[16] = n === 1 ? 1 : 0;
    let low = 0, fig = 0; if (mesa) for (const v of mesa) { if (v <= 7) low++; else fig++; }
    x[17] = low / 5; x[18] = fig / 5;
    x[19] = (40 - sMe) / 40 * x[5]; x[20] = (40 - sOp) / 40 * x[5];
    x[21] = Math.min(sMe, 39) >= 30 ? 1 : 0; x[22] = Math.min(sOp, 39) >= 30 ? 1 : 0;
    x[23] = x[5] * (sec === 3 ? 1 : sec === 2 ? 0.66 : sec === 1 ? 0.33 : 0);
    return x;
  }

  function crear(reglas, cfg = {}) {
    const P = Object.assign({}, DEFAULTS, cfg);
    const { makeDeck, legalCaptures, conteo } = reglas;
    const FULL = makeDeck();
    const rnd = P.random || Math.random;
    let pesos = P.red;
    if (!pesos && P.eval === 'red') {
      if (typeof root !== 'undefined' && root && root.DonMiticoRed) pesos = root.DonMiticoRed;
      else if (typeof require === 'function') { try { pesos = require('./mitico-red.json'); } catch (e) { pesos = null; } }
    }
    const red = P.eval === 'red' ? crearRed(pesos) : null;
    let PR = null, politica = null, w0 = null, wAct = null;
    function probsPol(X) {
      const sc = X.map(f => { let z = 0; for (let i = 0; i < f.length; i++) z += f[i] * wAct[i]; return z; });
      const mx = Math.max(...sc); const e = sc.map(z => Math.exp(z - mx)); const t = e.reduce((a, b) => a + b, 0);
      return e.map(x => x / t);
    }
    // Lo aprendido de ESTE rival (dura toda la sesión / el torneo).
    const rival = { decisiones: 0, trios: 0, reclamos: 0 };
    let memoria = null;
    const tasaReclamo = () => (rival.reclamos + 9) / (rival.trios + 10);
    if (P.lectura) {
      let pw = P.pol;
      if (!pw && typeof root !== 'undefined' && root && root.DonMiticoPol) pw = root.DonMiticoPol;
      if (!pw && typeof require === 'function') { try { pw = require('./mitico-pol.json'); } catch (e) { pw = null; } }
      try { PR = (typeof root !== 'undefined' && root && root.CuarentaPolRasgos) || require('./mitico-rasgos.js'); } catch (e) { PR = null; }
      if (pw && PR) { w0 = pw.w.slice(); wAct = pw.w.slice(); politica = probsPol; }
    }
    const usarRed = !!red;
    const XB = new Float64Array(24);
    // Probabilidad de ganar desde el inicio de una tanda (memo), y a mitad de tanda.
    const memo0 = new Map();
    function pInicio(sMe, sOp, yoReparto) {
      const k = (sMe * 64 + sOp) * 2 + (yoReparto ? 1 : 0);
      let v = memo0.get(k); if (v !== undefined) return v;
      v = red(rasgos(sMe, sOp, 0, 0, 0, yoReparto, null, XB)); memo0.set(k, v); return v;
    }

    function jugadas(hand, table) {
      const out = [];
      const vistos = P.unaPorValor ? new Set() : null; // dos cartas del mismo valor juegan igual (el palo no cuenta)
      for (const c of hand) {
        if (vistos) { if (vistos.has(c.value)) continue; vistos.add(c.value); }
        const opts = legalCaptures(c, table);
        if (opts.length) for (const o of opts) out.push({ c, o }); else out.push({ c, o: [] });
      }
      return out;
    }
    function cartasNoVistas(V) {
      const seen = new Set([...V.hands[1], ...V.table, ...V.captured[0], ...V.captured[1]].map(c => c.id));
      return FULL.filter(c => !seen.has(c.id));
    }
    const cuenta = cards => { const m = {}; for (const c of cards) m[c.value] = (m[c.value] || 0) + 1; return m; };

    function muestraRival(pool, n, V, sinSoltar) {
      const played = (V.played && V.played[0]) || [];
      const claimed = !!(V.rondaClaimed && V.rondaClaimed[0]);
      // El rival con trío lo reclama: Leyenda siempre (al repartir); un jugador que pasó su primer turno sin reclamar, tampoco lo tenía.
      const hist = (V.historial || []).filter(x => x.p === 0);
      const yaPudo = !!(V.rondaNoReclamada && V.rondaNoReclamada[0]) || hist.length > 0 || P.rivalReclamaAlRepartir;
      const sinTrio = !claimed && P.deduccionRonda && yaPudo;
      const tr = tasaReclamo();
      let hand = null;
      for (let t = 0; t < 400; t++) {
        const a = pool.slice();
        for (let i = 0; i < n; i++) { const j = i + Math.floor(rnd() * (a.length - i)); const x = a[i]; a[i] = a[j]; a[j] = x; }
        hand = a.slice(0, n);
        const m = Object.values(cuenta([...hand, ...played]));
        if (m.some(k => k >= 4)) continue;
        if (claimed && !m.some(k => k === 3)) continue;
        if (sinTrio && t < 300 && m.some(k => k === 3) && rnd() < tr) continue;
        if (!sinSoltar && P.creerSoltar < 1 && t < 200 && hist.length) {
          let raro = false;
          for (let j = 0; j < hist.length && !raro; j++) {
            const h = hist[j];
            if (h.capturo) continue;
            const despues = hist.slice(j + 1).map(x => x.c);
            for (const c of [...hand, ...despues]) if (legalCaptures(c, h.mesaAntes).length) { raro = true; break; }
          }
          if (raro && rnd() > P.creerSoltar) continue;
        }
        return hand;
      }
      return hand;
    }

    // ---- Aprender de este rival ----
    // Guarda lo que vio en cada llamada; cuando empieza una sección nueva, repasa la anterior con la mano completa del rival.
    function observar(V) {
      const hist = V.historial || [];
      const clave = (V.cycleNo || 0) * 10 + V.section;
      if (memoria && memoria.clave !== clave) { try { aprenderDe(memoria, V); } catch (e) { /* nunca debe trabar el juego */ } memoria = null; }
      const enSeccion = new Set(); for (const h of hist) { enSeccion.add(h.c.id); for (const id of (h.t || [])) enSeccion.add(id); }
      memoria = {
        clave, ciclo: V.cycleNo || 0, hist: hist.map(h => ({ p: h.p, c: h.c, t: (h.t || []).slice(), mesaAntes: h.mesaAntes.slice() })),
        antes: [...V.captured[0], ...V.captured[1]].filter(c => !enSeccion.has(c.id)).map(c => c.id),
        visibles: new Set([...V.table, ...V.captured[0], ...V.captured[1]].map(c => c.id)),
        mias: new Set([...V.hands[1], ...((V.played && V.played[1]) || [])].map(c => c.id)),
        reclamo: !!(V.rondaClaimed && V.rondaClaimed[0]),
      };
    }
    function aprenderDe(m, V) {
      const jug = m.hist.filter(h => h.p === 0).map(h => h.c);
      let falta = [];
      if (jug.length < 5) {
        if ((V.cycleNo || 0) !== m.ciclo) return; // cambió la tanda: no se puede saber su última carta
        const ahora = new Set([...V.table, ...V.captured[0], ...V.captured[1]].map(c => c.id));
        for (const id of m.visibles) if (!ahora.has(id)) return; // partida nueva: no mezclar
        const conocidas = new Set([...m.visibles, ...m.mias, ...m.hist.map(h => h.c.id)]);
        falta = [...V.table, ...V.captured[0], ...V.captured[1]].filter(c => !conocidas.has(c.id) && !m.mias.has(c.id));
        if (jug.length + falta.length !== 5) return;
      }
      const mano = jug.concat(falta);
      // Ronda: ¿tenía trío y lo reclamó?
      const cnt = {}; for (const c of mano) cnt[c.value] = (cnt[c.value] || 0) + 1;
      if (Object.values(cnt).some(k => k === 3)) { rival.trios++; if (m.reclamo) rival.reclamos++; }
      if (!politica) return;
      const hist = m.hist;
      hist.forEach((h, i) => {
        if (h.p !== 0) return;
        const H = [h.c]; for (let j = i + 1; j < hist.length; j++) if (hist[j].p === 0) H.push(hist[j].c);
        for (const c of falta) H.push(c);
        if (H.length < 2) return;
        const visto = new Set(m.antes);
        for (const c of H) visto.add(c.id); for (const c of h.mesaAntes) visto.add(c.id);
        for (let j = 0; j < i; j++) { visto.add(hist[j].c.id); for (const id of hist[j].t) visto.add(id); }
        const prev = i > 0 ? hist[i - 1] : null;
        const lp = prev ? { mine: prev.p === 0, card: prev.c } : null;
        const { cands, X } = PR.rasgosJugadas(H, h.mesaAntes, lp, visto, legalCaptures);
        if (cands.length < 2) return;
        const tset = new Set(h.t);
        const k = cands.findIndex(mm => mm.c.id === h.c.id && mm.o.length === tset.size && mm.o.every(x => tset.has(x.id)));
        if (k < 0) return;
        const pr = politica(X), lr = P.tasaAprender;
        for (let f = 0; f < wAct.length; f++) {
          let g = X[k][f]; for (let a = 0; a < X.length; a++) g -= pr[a] * X[a][f];
          wAct[f] += lr * g - lr * P.anclaPrior * (wAct[f] - w0[f]) * 50;
        }
        rival.decisiones++;
      });
    }

    // Lectura de jugadas: arma muchas manos posibles del rival y pesa cada una por la probabilidad de que,
    // con esa mano, hubiera jugado exactamente lo que jugó en esta sección (modelo aprendido de cómo juega).
    function poolLeido(pool, n, V) {
      const hist = V.historial || [];
      const idxRival = []; hist.forEach((h, i) => { if (h.p === 0) idxRival.push(i); });
      if (!politica || !idxRival.length || P.pesoLectura <= 0) return null;
      // Lo capturado antes de esta sección (visible para ambos).
      const enSeccion = new Set(); for (const h of hist) { enSeccion.add(h.c.id); for (const id of (h.t || [])) enSeccion.add(id); }
      const antes = [...V.captured[0], ...V.captured[1]].filter(c => !enSeccion.has(c.id)).map(c => c.id);
      const M = P.manosLectura, manos = [], logw = [];
      for (let m = 0; m < M; m++) {
        const hand = muestraRival(pool, n, V, true);
        let lw = 0;
        for (const i of idxRival) {
          const h = hist[i];
          const despues = []; for (let j = i; j < hist.length; j++) if (hist[j].p === 0) despues.push(hist[j].c);
          const H = hand.concat(despues);
          const visto = new Set(antes);
          for (const c of H) visto.add(c.id); for (const c of h.mesaAntes) visto.add(c.id);
          for (let j = 0; j < i; j++) { visto.add(hist[j].c.id); for (const id of (hist[j].t || [])) visto.add(id); }
          const prev = i > 0 ? hist[i - 1] : null;
          const lp = prev ? { mine: prev.p === 0, card: prev.c } : null;
          const { cands, X } = PR.rasgosJugadas(H, h.mesaAntes, lp, visto, legalCaptures);
          if (cands.length < 2) continue;
          const pr = politica(X);
          const tset = new Set(h.t || []);
          let k = cands.findIndex(mm => mm.c.id === h.c.id && mm.o.length === tset.size && mm.o.every(x => tset.has(x.id)));
          lw += P.pesoLectura * Math.log(k >= 0 ? Math.max(pr[k], 1e-6) : 1e-6);
        }
        manos.push(hand); logw.push(lw);
      }
      const mx = Math.max(...logw); const w = logw.map(x => Math.exp(x - mx)); const tot = w.reduce((a, b) => a + b, 0);
      const acc = []; let a = 0; for (const x of w) { a += x / tot; acc.push(a); }
      return { manos, acc };
    }
    function sacarDe(pl) { const u = rnd(); let lo = 0, hi = pl.acc.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (pl.acc[mid] < u) lo = mid + 1; else hi = mid; } return pl.manos[lo]; }

    function crearBuscador(V, extra) {
      const s0 = V.score[0], s1 = V.score[1];
      const sec = V.section;
      const W = P.pesoCarta, WIN = P.pesoVictoria;
      const yoReparto = V.dealer === 1;
      const rondaClaimed = extra && extra.rondaClaimed ? extra.rondaClaimed : V.rondaClaimed;
      const rondaVal = extra && extra.rondaVal ? extra.rondaVal : V.rondaVal;
      let nodos = 0;
      const ganar = WIN, perder = -WIN;

      const memoHoja = new Map();
      function hoja(st) {
        if (P.memoHoja) {
          const k = st.sc[0] + ',' + st.sc[1] + ',' + st.cap[0] + ',' + st.cap[1] + ',' + (st.rf[0] ? 1 : 0) + (st.rf[1] ? 1 : 0) + ',' + st.t.map(c => c.value).sort((a, b) => a - b).join('.');
          let v = memoHoja.get(k);
          if (v === undefined) { v = hoja0(st); if (memoHoja.size < 200000) memoHoja.set(k, v); }
          return v;
        }
        return hoja0(st);
      }
      function hoja0(st) {
        const sc = st.sc.slice();
        for (const h of [0, 1]) {
          if (rondaClaimed[h] && rondaVal[h] != null) { const f = 1 - h; if (st.rf[f]) sc[f] += 4; }
        }
        if (sc[1] >= 40 && sc[1] >= sc[0]) return usarRed ? ganar : WIN + (sc[1] - s1) - (sc[0] - s0);
        if (sc[0] >= 40) return usarRed ? perder : -WIN + (sc[1] - s1) - (sc[0] - s0);
        if (usarRed) {
          const mz = P.mezcla ? P.mezcla * ((sc[1] - s1) - (sc[0] - s0) + (P.mezclaCartas != null ? P.mezclaCartas : 1) * W * (st.cap[1] - st.cap[0])) : 0;
          if (sec === 4) {
            const [pa, pb] = conteo(st.cap[0], st.cap[1], V.dealer);
            const f0 = sc[0] + pa, f1 = sc[1] + pb;
            if (f1 >= 40) return ganar; if (f0 >= 40) return perder;
            return WIN * (2 * pInicio(f1, f0, !yoReparto) - 1) + mz;
          }
          return WIN * (2 * red(rasgos(sc[1], sc[0], st.cap[1], st.cap[0], sec, yoReparto, st.t.map(c => c.value), XB)) - 1) + mz;
        }
        let v = (sc[1] - s1) - (sc[0] - s0);
        if (sec === 4) {
          const [pa, pb] = conteo(st.cap[0], st.cap[1], V.dealer);
          const f0 = sc[0] + pa, f1 = sc[1] + pb;
          v += pb - pa;
          if (f0 >= 40 || f1 >= 40) v += (f0 >= 40 ? -WIN : WIN);
        } else v += W * (st.cap[1] - st.cap[0]);
        return v;
      }
      function aplicar(st, p, c, o) {
        const last = st.last;
        const caida = !!(last && last.p !== p && last.c.value === c.value && o.some(x => x.id === last.c.id));
        const mesa = o.length ? st.t.filter(x => !o.some(y => y.id === x.id)) : st.t.concat([c]);
        const limpia = o.length > 0 && mesa.length === 0;
        const pts = (caida ? 2 : 0) + (limpia ? 2 : 0);
        const h = [st.h[0], st.h[1]]; h[p] = h[p].filter(x => x !== c);
        const sc = [st.sc[0], st.sc[1]]; sc[p] += pts;
        const cap = [st.cap[0], st.cap[1]]; if (o.length) cap[p] += o.length + 1;
        let rf = st.rf;
        if (caida && rondaClaimed[1 - p] && rondaVal[1 - p] === c.value) { rf = [rf[0], rf[1]]; rf[p] = true; }
        return { h, t: mesa, last: { p, c }, turn: 1 - p, sc, cap, rf };
      }
      function buscar(st, alpha, beta) {
        nodos++;
        if (st.sc[1] >= 40) return usarRed ? ganar : WIN + (st.sc[1] - s1) - (st.sc[0] - s0);
        if (st.sc[0] >= 40) return usarRed ? perder : -WIN + (st.sc[1] - s1) - (st.sc[0] - s0);
        const p = st.turn;
        if (!st.h[0].length && !st.h[1].length) return hoja(st);
        if (!st.h[p].length) return buscar({ ...st, turn: 1 - p }, alpha, beta);
        const movs = jugadas(st.h[p], st.t);
        movs.sort((a, b) => b.o.length - a.o.length);
        if (p === 1) {
          let best = -Infinity;
          for (const m of movs) { const v = buscar(aplicar(st, 1, m.c, m.o), alpha, beta); if (v > best) best = v; if (best > alpha) alpha = best; if (alpha >= beta) break; }
          return best;
        } else {
          let best = Infinity;
          for (const m of movs) { const v = buscar(aplicar(st, 0, m.c, m.o), alpha, beta); if (v < best) best = v; if (best < beta) beta = best; if (alpha >= beta) break; }
          return best;
        }
      }
      function estado0(manoRival, sc) {
        return {
          h: [manoRival, V.hands[1].slice()], t: V.table.slice(),
          last: V.lastPlayed ? { p: V.lastPlayed.player, c: V.lastPlayed.card } : null,
          turn: 1, sc: sc || [s0, s1], cap: [V.captured[0].length, V.captured[1].length],
          rf: [!!V.rondaFall[0], !!V.rondaFall[1]],
        };
      }
      // Ids que el rival ya conoce (sin su mano), para leer cómo respondería.
      const vistoBase = [...V.table, ...V.captured[0], ...V.captured[1], ...((V.played && V.played[0]) || []), ...((V.played && V.played[1]) || [])].map(x => x.id);
      function evaluar(cand, manoRival) {
        const st0 = estado0(manoRival);
        const c = st0.h[1].find(x => x.id === cand.c.id);
        const next = aplicar(st0, 1, c, cand.o);
        const w = P.respuesta;
        if (!w || !politica || manoRival.length < 2 || next.sc[1] >= 40) return buscar(next, -Infinity, Infinity);
        // Respuesta del rival: mezcla su mejor defensa con lo que suele jugar (modelo aprendido de cómo juega).
        const visto = new Set(vistoBase); visto.add(c.id); for (const x of manoRival) visto.add(x.id);
        const { cands: oc, X } = PR.rasgosJugadas(manoRival, next.t, { mine: false, card: c }, visto, legalCaptures);
        const pr = politica(X);
        const porValor = new Map();
        for (let j = 0; j < oc.length; j++) { const v = oc[j].c.value; const e = porValor.get(v) || { p: 0, ms: [] }; e.p += pr[j]; e.ms.push(oc[j]); porValor.set(v, e); }
        let peor = Infinity, suma = 0, tot = 0;
        for (const e of porValor.values()) {
          let r = Infinity;
          for (const m of e.ms) { const st = aplicar(next, 0, m.c, m.o); r = Math.min(r, buscar(st, -Infinity, r)); }
          peor = Math.min(peor, r); suma += e.p * r; tot += e.p;
        }
        return (1 - w) * peor + w * (tot > 0 ? suma / tot : peor);
      }
      // Valor de la posición (mi turno), sin fijar jugada.
      function valorPos(manoRival, sc) { return buscar(estado0(manoRival, sc), -Infinity, Infinity); }
      return { evaluar, valorPos, nodos: () => nodos };
    }

    function preparar(V) {
      const cands = jugadas(V.hands[1], V.table);
      const pool = cartasNoVistas(V);
      const n = Math.min(V.hands[0].length, pool.length);
      const lp = V.lastPlayed;
      const ya = cands.map(m => {
        const caida = !!(m.o.length && lp && lp.player === 0 && lp.card.value === m.c.value && m.o.some(x => x.id === lp.card.id));
        const limpia = m.o.length > 0 && m.o.length === V.table.length;
        return { pts: (caida ? 2 : 0) + (limpia ? 2 : 0), cartas: m.o.length ? m.o.length + 1 : 0 };
      });
      const leido = (P.lectura && cands.length > 1 && n) ? poolLeido(pool, n, V) : null;
      return { cands, ya, pool, n, leido, B: crearBuscador(V), mundos: new Map(), sum: new Float64Array(cands.length), sq: new Float64Array(cands.length), k: 0 };
    }
    function paso(V, ctx) {
      const mano = ctx.leido ? sacarDe(ctx.leido) : muestraRival(ctx.pool, ctx.n, V);
      let vals = null, key = null;
      if (P.memoMundos) { key = mano.map(c => c.value).sort((a, b) => a - b).join(','); vals = ctx.mundos.get(key); }
      if (!vals) { vals = ctx.cands.map(cd => ctx.B.evaluar(cd, mano)); if (key) ctx.mundos.set(key, vals); }
      for (let i = 0; i < ctx.cands.length; i++) { const v = vals[i]; ctx.sum[i] += v; ctx.sq[i] += v * v; }
      ctx.k++;
    }
    function resultado(ctx) {
      let bi = 0;
      const eps = 1e-9 * Math.max(1, ctx.k);
      for (let i = 1; i < ctx.cands.length; i++) {
        if (ctx.sum[i] > ctx.sum[bi] + eps) bi = i;
        else if (P.desempate && Math.abs(ctx.sum[i] - ctx.sum[bi]) <= eps) {
          const a = ctx.ya[i], b = ctx.ya[bi];
          if (a.pts > b.pts || (a.pts === b.pts && a.cartas > b.cartas)) bi = i;
        }
      }
      const ch = ctx.cands[bi];
      return { c: ch.c, o: ch.o, muestras: ctx.k, valor: ctx.k ? ctx.sum[bi] / ctx.k : 0, nodos: ctx.B.nodos(), opciones: ctx.cands.length };
    }
    function decidida(ctx) {
      if (ctx.k < P.minMuestras) return false;
      const k = ctx.k, m = [], se = [];
      for (let i = 0; i < ctx.cands.length; i++) { const mu = ctx.sum[i] / k; m.push(mu); se.push(Math.sqrt(Math.max(0, ctx.sq[i] / k - mu * mu) / k)); }
      const idx = m.map((_, i) => i).sort((a, b) => m[b] - m[a]);
      const a = idx[0], b = idx[1];
      return m[a] - m[b] > (P.decSigma || 3) * Math.hypot(se[a], se[b]) + (P.decMargen != null ? P.decMargen : 0.02);
    }
    function elegir(V) {
      if (P.aprender) observar(V);
      const ctx = preparar(V);
      if (ctx.cands.length === 1 || !ctx.n) { if (ctx.cands.length > 1) paso(V, ctx); return resultado(ctx); }
      if (P.muestrasFijas > 0) { for (let i = 0; i < P.muestrasFijas; i++) paso(V, ctx); return resultado(ctx); }
      const t0 = Date.now();
      while (ctx.k < P.maxMuestras && Date.now() - t0 < P.tiempoMs && !decidida(ctx)) paso(V, ctx);
      return resultado(ctx);
    }
    async function elegirSinTrabar(V, tiempoMs = P.tiempoMs) {
      if (P.aprender) observar(V);
      const ctx = preparar(V);
      if (ctx.cands.length === 1 || !ctx.n) { if (ctx.cands.length > 1) paso(V, ctx); return resultado(ctx); }
      const t0 = Date.now();
      while (ctx.k < P.maxMuestras && Date.now() - t0 < tiempoMs && !decidida(ctx)) {
        const tt = Date.now();
        while (Date.now() - tt < 30 && ctx.k < P.maxMuestras) paso(V, ctx);
        await new Promise(r => setTimeout(r, 0));
      }
      return resultado(ctx);
    }

    // ¿Reclamar la ronda? Se decide en mi primer turno de la sección, con 5 cartas.
    // Compara el cálculo con +2 y la ronda expuesta (caída sobre ella = +4 al rival) contra no reclamar.
    function reclamaRonda(V) {
      if (P.aprender) observar(V);
      const v = V.rondaVal && V.rondaVal[1];
      if (v == null) return false;
      if (V.score[1] + 2 >= 40) return true;
      if (!P.rondaPensada) return true;
      if ([...V.table, ...V.captured[0], ...V.captured[1]].some(x => x.value === v)) return true; // la cuarta ya salió: sin riesgo
      const pool = cartasNoVistas(V), n = Math.min(V.hands[0].length, pool.length);
      if (!n) return true;
      const Bsi = crearBuscador(V, { rondaClaimed: [V.rondaClaimed[0], true], rondaVal: [V.rondaVal[0], v] });
      const Bno = crearBuscador(V, { rondaClaimed: [V.rondaClaimed[0], false], rondaVal: [V.rondaVal[0], null] });
      const k = Math.max(16, Math.min(48, P.muestrasFijas || 32));
      let dif = 0;
      for (let i = 0; i < k; i++) {
        const mano = muestraRival(pool, n, V);
        dif += Bsi.valorPos(mano, [V.score[0], V.score[1] + 2]) - Bno.valorPos(mano);
      }
      return dif >= 0;
    }

    function valor(V, cand, manoRival) { return crearBuscador(V).evaluar(cand, manoRival); }
    return { elegir, elegirSinTrabar, reclamaRonda, valor, config: P, rasgos, rival: () => ({ ...rival, w: wAct && wAct.slice() }) };
  }

  const api = { crear, DEFAULTS, rasgos, crearRed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DonMitico = api;
})(typeof self !== 'undefined' ? self : this);
