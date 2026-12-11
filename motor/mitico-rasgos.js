// Rasgos de una jugada candidata, para el modelo de cómo juega el rival (lectura de sus jugadas).
// H: mano del que juega en ese momento; T: mesa antes de jugar; lp: {mine:bool, card} última carta jugada en la sección;
// visto: Set de ids que ese jugador ya conocía (mano, mesa, jugadas y capturas anteriores).
(function (root) {
  'use strict';
  const NF = 22;
  function rasgosJugadas(H, T, lp, visto, legalCaptures) {
    const cands = [];
    for (const c of H) { const os = legalCaptures(c, T); if (os.length) for (const o of os) cands.push({ c, o }); else cands.push({ c, o: [] }); }
    const alguna = cands.some(m => m.o.length);
    const vals = H.map(x => x.value).sort((a, b) => a - b);
    const enMano = {}; for (const x of H) enMano[x.value] = (enMano[x.value] || 0) + 1;
    const vistos = {}; for (const id of visto) { const v = valorDeId(id); vistos[v] = (vistos[v] || 0) + 1; }
    const X = [];
    for (const m of cands) {
      const c = m.c, cap = m.o.length > 0, n = m.o.length;
      const caida = !!(cap && lp && !lp.mine && lp.card.value === c.value && m.o.some(x => x.id === lp.card.id));
      const limpia = cap && n === T.length;
      const pts = (caida ? 2 : 0) + (limpia ? 2 : 0);
      const v = c.value;
      const dup = (enMano[v] || 1) - 1;
      const noVist = Math.max(0, 4 - (vistos[v] || 0));
      const riesgo = cap ? 0 : noVist / 3;
      const mesaDesp = cap ? T.filter(x => !m.o.some(y => y.id === x.id)) : T.concat([c]);
      let preparo = 0; for (const x of mesaDesp) if (x.id !== c.id && (enMano[x.value] || 0) - (x.value === v ? 1 : 0) > 0) preparo++;
      const rk = vals.length > 1 ? vals.indexOf(v) / (vals.length - 1) : 0.5;
      const f = new Array(NF).fill(0);
      f[0] = cap ? 1 : 0; f[1] = n / 4; f[2] = caida ? 1 : 0; f[3] = limpia ? 1 : 0; f[4] = pts / 4;
      f[5] = v / 10; f[6] = v >= 8 ? 1 : 0; f[7] = dup / 2; f[8] = (!cap && alguna) ? 1 : 0; f[9] = riesgo;
      f[10] = mesaDesp.length / 5; f[11] = rk; f[12] = H.length / 5; f[13] = cap ? v / 10 : 0; f[14] = (!cap && v >= 8) ? 1 : 0;
      f[15] = cap ? 0 : dup / 2; f[16] = cap ? Math.max(0, n - 1) / 3 : 0; f[17] = preparo / 3; f[18] = riesgo * (v >= 8 ? 1 : 0);
      f[19] = riesgo * v / 10; f[20] = (!cap && mesaDesp.length === 1) ? 1 : 0; f[21] = cap && mesaDesp.length === 0 ? 0 : (mesaDesp.reduce((s, x) => s + (x.value <= 7 ? 1 : 0), 0) / 5);
      X.push(f);
    }
    return { cands, X };
  }
  const RV = { A: 1, J: 8, Q: 9, K: 10 };
  function valorDeId(id) { const r = String(id).split('.')[0]; return RV[r] || Number(r); }
  function crearPolitica(W) {
    const w = W.w;
    return function probs(X) {
      const s = X.map(f => { let z = 0; for (let i = 0; i < f.length; i++) z += f[i] * w[i]; return z; });
      const mx = Math.max(...s); const e = s.map(z => Math.exp(z - mx)); const t = e.reduce((a, b) => a + b, 0);
      return e.map(x => x / t);
    };
  }
  const api = { rasgosJugadas, crearPolitica, NF, valorDeId };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CuarentaPolRasgos = api;
})(typeof self !== 'undefined' ? self : this);
