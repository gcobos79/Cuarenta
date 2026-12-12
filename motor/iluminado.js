// CUARENTA · Don Barajón — NIVEL 5 «ILUMINADO» (Oppressor-3, V2.71): adaptador del motor (copia de su bot.js).
// crear(reglas, cfg) -> { elegir(V), reclamaRonda(V) }. Solo lee hands[1] (Don) y el TAMAÑO de hands[0].
// Único cambio al copiarlo: funciona también en el navegador (usa DonIluminadoMotor de iluminado-motor.js).
(function (root) {
  'use strict';
  const engine = (typeof module !== 'undefined' && module.exports) ? require('./iluminado-motor.js') : root.DonIluminadoMotor;

  function trio(cards) {
    const counts = new Uint8Array(11);
    for (const c of cards) counts[c.value]++;
    const rank = counts.indexOf(3);
    return rank < 0 ? null : rank;
  }

  function crear(reglas, cfg = {}) {
    const budget = Number.isFinite(cfg.tiempoMs) ? Math.max(0, cfg.tiempoMs) : 1200;
    const search = engine.crear(reglas, {
      reto: true, equity: true, pesoCarta: 0.85, pesoVictoria: 18, random: cfg.random,
      ...(cfg.maxMuestras ? {maxMuestras: cfg.maxMuestras} : {}) // V2.78: el juego le da más muestras cuando tiene hasta 5 s
    });
    const deckSize = reglas.makeDeck().length;

    function elegir(V) {
      const start = performance.now();
      const deadline = start + budget - Math.min(90, Math.max(10, budget * 0.15));
      const hand = V.hands[1], table = V.table;
      const c = hand[0];
      const fallback = {c, o: reglas.legalCaptures(c, table)[0] || []};
      if (budget <= 50 || performance.now() >= deadline) return fallback;

      const history = V.historial || [];
      const played = V.played || [[], []];
      const claims = V.rondaClaimed || [false, false];
      const announced = claims[0] && "rondaVal" in V ? V.rondaVal?.[0] : null;
      const rivalTrio = Number.isInteger(announced) && announced >= 1 && announced <= 10 ? announced : null;
      const ownTrio = claims[1] ? trio(hand.concat(played[1])) : null;
      const firstSectionCaptures = [false, false];
      let opponentHitTrio = false;
      for (let i = 0; i < history.length; i++) {
        const move = history[i];
        if (!move.capturo) continue;
        if (V.section === 1) firstSectionCaptures[move.p] = true;
        const prev = history[i - 1];
        if (move.p === 0 && prev && prev.p === 1 && !prev.capturo &&
            prev.c.value === ownTrio && move.c.value === ownTrio) {
          const after = i + 1 < history.length ? history[i + 1].mesaAntes : table;
          if (!after.some(x => x.id === prev.c.id)) opponentHitTrio = true;
        }
      }
      return search.choose({
        hands: [{length: V.hands[0].length}, hand], table, captured: V.captured,
        score: V.score, dealer: V.dealer, section: V.section, lastPlayed: V.lastPlayed,
        played, historial: history, rondaClaimed: claims, rondaVal: [rivalTrio, ownTrio],
        rondaFall: [opponentHitTrio, false], s1Captured: firstSectionCaptures,
        rule38: !!cfg.rule38, falta4: !!cfg.falta4
      }, deadline, fallback);
    }

    function reclamaRonda(V) {
      const start = performance.now();
      const hand = V.hands[1], rank = trio(hand);
      if (rank === null || (cfg.rule38 && V.score[1] === 38)) return false;
      if (V.score[1] + 2 >= 40) return true;
      const outside = [...V.table, ...V.captured[0], ...V.captured[1]];
      if (outside.some(c => c.value === rank)) return true;
      const unseen = deckSize - new Set(hand.concat(outside).map(c => c.id)).size;
      if (!unseen || 2 > 4 * V.hands[0].length / unseen) return true;
      if (V.dealer !== 1 || performance.now() - start >= budget - 2) return false;
      const used = new Set();
      let routes = 0;
      for (const take of reglas.legalCaptures(hand.find(c => c.value === rank), V.table)) {
        if (take.some(c => used.has(c.id))) continue;
        for (const c of take) used.add(c.id);
        if (++routes === 2) return true;
      }
      return false;
    }

    return {elegir, reclamaRonda};
  }

  const api = { crear };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DonIluminado = api;
})(typeof self !== 'undefined' ? self : this);
