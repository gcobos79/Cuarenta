// CUARENTA · Don Barajón — motor del NIVEL 5 «ILUMINADO» (Oppressor-3, V2.71; base: el motor de Leyenda).
// Único cambio al copiarlo al juego: en el navegador se publica como DonIluminadoMotor (antes DonNivel4, que choca con Leyenda).
//
//
// Idea: Don no ve tus cartas. Inventa muchas manos posibles para ti (solo con cartas que
// todavía no se han visto y que encajan con lo que ya pasó), y con cada una calcula la
// mano completa hasta el final de la sección, suponiendo que los dos juegan lo mejor posible.
// Elige la jugada que en promedio le deja más puntos reales: caídas, limpias, ronda,
// «4 de falta», conteo de cartas y la posibilidad de llegar a 40.
//
// Funciona igual en el juego (navegador) y en el simulador (Node). No usa la mano real del rival:
// la vista que recibe solo se lee en `hands[1]` (Don) y en el TAMAÑO de `hands[0]`.
(function (root) {
  'use strict';

  const DEFAULTS = {
    pesoCarta: 0.5,      // valor de cada carta de ventaja en el conteo cuando el ciclo aún no termina
    pesoVictoria: 100,   // valor de llegar a 40 dentro de la mano calculada
    minMuestras: 24,     // manos posibles mínimas antes de poder parar
    maxMuestras: 400,    // tope de manos posibles
    tiempoMs: 1200,      // tiempo máximo para pensar (solo si se usa el modo con tiempo)
    muestrasFijas: 0,    // >0: usa exactamente estas muestras, sin reloj (para el torneo)
    conteoEsperado: false,// true: estima el conteo final con una binomial (en el torneo no rindió mejor)
    sobranMesa: 2,       // cartas que suelen quedar en la mesa al cerrar el ciclo
    modeloRival: null,   // opcional: función (V) → para cada jugada del rival en la sección, un arreglo p[valor] con la probabilidad de que la juegue (perfil del jugador). El juego no lo usa todavía
    creerSoltar: 0.25,   // probabilidad de aceptar una mano en la que el rival soltó carta pudiendo levantar
    desempate: true,     // V2.71: si dos jugadas valen lo mismo, gana la que da puntos ya (caída/limpia) y luego la que levanta más cartas
  };

  const continuationNetwork = {
    skip: [0.30491,1.12092,0.45612,0.0797,0.07295,0.15289,0.64666,0,0,0,0,0,0,-0.29741,-0.13898,0.01536,0.05472,0.26915,0,0.15135,0,0,0,0,0,0,0,0,0,0],
    hidden: [
      [0.0000667,-0.0000305,0.0000557,0.0000537,-0.0000028,-7e-7,-4e-7,-0.0000286,-0.0000082,-0.0000112,0,0,-0.0000506,-0.0005264,0,0,-0.0000635,-0.0001823,0,-0.0000513,-0.0000117,-0.0000362,-0.0000504,-0.0000148,-0.0001789,0.0002088,0.0000095,0.0000971,-0.0000435,-0.000169],
      [0.0165353,-0.1493648,-0.0147886,0.0607464,-0.0421049,-0.1175019,-0.0871074,0.4074654,0.381319,-0.0501274,-0.0354166,0.4282236,-0.0222082,-0.1418965,-0.0222747,-0.0006454,-0.0164113,-0.0915621,0,-0.0068416,-0.0735536,-0.0600586,-0.0037436,-0.0561427,-0.0321289,-0.001217,-0.0819631,0.009879,-0.0191755,-0.0129951],
      [-0.2462672,-0.0235758,-0.0553311,-0.0112443,0.0246959,-0.0106488,-0.1001162,0.0535025,0.1200494,0.0766941,-0.0569922,0.2718338,0.1498282,-0.0446712,-0.0631755,0.0977562,-0.0901854,-0.0625382,0,0.1441137,-0.024414,-0.102411,-0.0945442,0.0275802,0.0489082,0.0019655,0.0559962,-0.2125616,-0.1512036,0.0529513],
      [0.0018784,0.0013306,0.0036765,0.0013481,-0.0000675,0.0007816,0.0001514,-0.0000358,-0.0005731,-0.0017292,0.0000037,-0.0000017,-0.0039301,-0.0067746,-0.000003,-0.0003706,-0.0017973,-0.0036379,0,-0.0039297,0.0024735,-0.0012213,0.0001122,0.0009086,-0.0010598,-0.0019044,-0.0010063,-0.0040179,0.0001258,-0.0030696],
      [0.0011385,0.0002323,-0.0007295,0.0004065,0.000434,0.0000187,-0.0000163,-0.0010531,-0.0007147,-0.0009645,-0.0000358,-3e-7,-0.0002571,-0.0029349,-4e-7,-0.0000345,-0.0015342,-0.0013736,0,-0.0002572,0.000148,-0.002033,-0.0012056,-0.0029251,0.0013792,-0.0028843,0.0029956,0.0001031,-0.0018118,-0.002256],
      [0.0465424,0.0626625,0.0144389,0.1053908,-0.0070169,-0.0747211,-0.0328329,0.244607,0.2418823,-0.0420204,-0.3342265,0.2866817,-0.0791938,-0.0423355,-0.1090503,-0.1005469,-0.056133,-0.0385798,0,-0.0648729,-0.1842326,0.1211465,-0.0889559,-0.0250728,0.0962631,0.0576183,0.0428466,-0.1161947,0.137329,-0.1104091],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0.1019293,0.072665,-0.0125451,-0.0455684,-0.0187979,0.0310676,0.0351647,0.0412915,0.0198473,0.0458124,0.1790065,-0.0546235,0.0547225,0.0408566,0.0431826,0.0010075,-0.0458354,-0.0592326,1e-7,0.05004,0.1047213,0.0042047,0.0439124,0.079032,-0.0226827,-0.1006335,-0.0789887,-0.1308253,-0.024211,-0.1717112],
      [-0.1386796,-0.1951566,0.2167155,0.0511668,-0.0801693,0.0425267,0.1454553,0.1374395,0.1611152,-0.0382142,-0.002303,-0.395547,-0.0533787,-0.0598123,-0.0522891,0.1043626,0.1831728,0.0364944,0,-0.0280848,0.0636534,0.1206904,-0.0738233,0.0466161,0.0147494,0.0661998,0.071151,0.0102662,-0.109357,-0.0689069],
      [-0.0561003,0.035018,-0.0477313,0.0518948,0.0790278,0.0097118,-0.0828094,-0.0318788,-0.0091253,0.0505915,-0.1560465,0.1520917,0.074813,-0.0049628,-0.0825701,0.0862871,0.0171538,-0.0117343,0,0.0550984,0.1048742,-0.221693,0.0247552,-0.0993166,-0.0030284,0.0998192,0.0858961,0.1428298,0.0998816,-0.0700161],
      [0.1478326,0.0512307,-0.0768872,-0.0562026,-0.0561564,-0.062333,0.0442873,-0.018312,-0.0625707,0.0405141,0.143675,0.0015913,0.0440134,0.040754,0.0573153,-0.0266699,-0.0516805,-0.075978,0,0.0454085,0.0194893,0.0049028,0.0345045,0.0498683,0.0000158,-0.0791067,-0.1094674,-0.0948785,-0.0674376,-0.1398487],
      [0.104244,-0.0523536,-0.061591,-0.0559287,-0.1462082,-0.1353045,-0.0363506,-0.069452,-0.0914387,0.0120501,0.1670598,0.0655295,0.0020898,0.0518161,0.0116852,0.059351,0.0230324,-0.0206215,0,-0.0068043,-0.1379326,0.0571351,-0.015983,0.0396683,-0.0069952,-0.0093205,0.0120443,0.0768034,-0.1285504,-0.0248715]
    ],
    bias: [-0.0004834,-0.1351054,-0.0368014,-0.0067746,-0.002935,0.0222856,0,0.0377192,-0.0864876,0.0144619,0.0405194,0.0519928],
    output: [-0.0025888,-0.6808756,-0.4341241,0.0214728,-0.0043666,-0.4842557,0,0.2350392,0.452931,-0.2701285,0.2247939,0.2231318]
  };

  // The leader plays first in the next section. Features are oriented to that seat.
  function scoreFeatures(lead, other, leadCards, otherCards, late) {
    const ds=(lead-other)/10, pressure=Math.max(lead,other)/40;
    const dc=(leadCards-otherCards)/10;
    const edge=Math.tanh((leadCards-otherCards)/(2+Math.sqrt(Math.max(0,38-leadCards-otherCards))));
    return [ds,ds*pressure,dc,edge,edge*late,dc*late,edge*pressure,
      lead/40,other/40,(leadCards+otherCards)/40,Number(lead>=36),Number(other>=36),late];
  }
  function tableFeatures(mask, size, late) {
    let longest=0, run=0, distinct=0;
    const present=[];
    for(let rank=0;rank<10;rank++){
      const has=(mask>>rank)&1;
      present.push(has);
      distinct+=has;
      run=has?run+1:0;
      longest=Math.max(longest,run);
    }
    return [1,Number(!size),Number(size===1),longest/4,distinct/5,(size-distinct)/3,late,...present];
  }
  function dot(a,b,offset=0){
    let sum=0;
    for(let i=0;i<a.length;i++) sum+=a[i]*b[offset+i];
    return sum;
  }
  function createEvaluator(params, section, dealer) {
    const lead=1-dealer, late=(section-1)/2;
    const scoreCache=new Map(),tableCache=new Map();
    function project(features,offset) {
      return [dot(features,params.skip,offset),...params.hidden.map(row=>dot(features,row,offset))];
    }
    return function value(sc,cap,table){
      const s=sc[lead],o=sc[dealer],a=cap[lead],b=cap[dealer];
      const key=((s*41+o)*41+a)*41+b;
      let score=scoreCache.get(key);
      if(!score){
        score=project(scoreFeatures(s,o,a,b,late),0);
        scoreCache.set(key,score);
      }
      let mask=0;
      for(const c of table) mask|=1<<(c.value-1);
      const tableKey=table.length*1024+mask;
      let layout=tableCache.get(tableKey);
      if(!layout){
        layout=project(tableFeatures(mask,table.length,late),13);
        tableCache.set(tableKey,layout);
      }
      let z=score[0]+layout[0];
      for(let i=0;i<params.output.length;i++){
        z+=params.output[i]*Math.max(0,score[i+1]+layout[i+1]+params.bias[i]);
      }
      return (lead===1?100:-100)*Math.tanh(z/2);
    };
  }

  function crear(reglas, cfg = {}) {
    const P = Object.assign({}, DEFAULTS, cfg);
    const { makeDeck, legalCaptures, conteo } = reglas;
    const FULL = makeDeck();
    const rnd = P.random || Math.random;

    // Within a decision, table order and physical card IDs determine every capture.
    const timeout = Symbol('search deadline');
    let stopAt = Infinity;
    function checkTime() {
      if (performance.now() >= stopAt) throw timeout;
    }
    const captureCache = new Map();
    function options(c, table) {
        checkTime();
      if (!P.reto) return legalCaptures(c, table);
      const key = c.value + ':' + table.map(x => x.id).join(',');
      if (!captureCache.has(key)) captureCache.set(key, legalCaptures(c, table));
      return captureCache.get(key);
    }

    function jugadas(hand, table) {
      const out = [];
      const ranks = P.reto ? new Set() : null;
      for (const c of hand) {
        if (P.reto && ranks.has(c.value)) continue;
        if (P.reto) ranks.add(c.value);
        const opts = options(c, table);
        if (opts.length) for (const o of opts) out.push({ c, o }); else out.push({ c, o: [] });
      }
      return out;
    }

    function cartasNoVistas(V) {
      const seen = new Set([...V.hands[1], ...V.table, ...V.captured[0], ...V.captured[1]].map(c => c.id));
      return FULL.filter(c => !seen.has(c.id));
    }
    const cuenta = cards => { const m = {}; for (const c of cards) m[c.value] = (m[c.value] || 0) + 1; return m; };

    function combinations(n, k) {
      if (k < 0 || k > n) return 0;
      let count = 1;
      for (let i = 1; i <= k; i++) count = count * (n - i + 1) / i;
      return count;
    }

    function draw(cards, size) {
      const a = cards.slice();
      for (let i = 0; i < size; i++) {
        const j = i + Math.floor(rnd() * (a.length - i));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.slice(0, size);
    }

    // A claimed trio can be very rare in unconditional draws. Weight each
    // possible trio rank by the number of physical hands consistent with it.
    function trioSampler(V, pool, size) {
      if (!P.reto || !V.rondaClaimed[0]) return null;
      const played = cuenta(V.played[0]);
      const ranks = [];
      let total = 0;
      for (let r = 1; r <= 10; r++) {
        if (V.rondaVal[0] != null && r !== V.rondaVal[0]) continue;
        const need = 3 - (played[r] || 0);
        const same = pool.filter(c => c.value === r);
        const other = pool.filter(c => c.value !== r);
        const ways = combinations(same.length, need) * combinations(other.length, size - need);
        if (!ways) continue;
        total += ways;
        ranks.push({need, same, other, total});
      }
      if (!total) return null;
      return () => {
        const x = rnd() * total;
        const {need, same, other} = ranks.find(row => x < row.total);
        return draw(same, need).concat(draw(other, size - need));
      };
    }

    // Rank choice model fitted on Leyenda self-play. Each column has two
    // weights depending on whether that rank is held once or more than once.
    const policy = [0.5497, 0.5973, 2.6374, 1.8236, 1.1229, -0.6299, -1.0123, -0.1531, 0.4579];
    function rankOdds(table, last, r, opts) {
      const n = Math.max(0, ...opts.map(o => o.length));
      const fall = last && last.value === r && opts.some(o => o.some(x => x.id === last.id));
      const score = policy[0] * (n > 0) + policy[1] * Math.min(5,n) +
        policy[2] * Number(Boolean(fall)) + policy[3] * (n > 0 && n === table.length) +
        policy[5] * (r <= 7) + policy[6] * r / 10 +
        policy[7] * (!n && table.some(c => c.value === r + 1));
      return [Math.exp(score), Math.exp(score + policy[4] + policy[8] * !table.length)];
    }

    function observedChoices(V) {
      if (!P.reto) return [];
      const history = V.historial || [];
      return history.flatMap((move,i) => {
        if (move.p !== 0) return [];
        const weights = [null];
        for (let rank = 1; rank <= 10; rank++) {
          weights.push(rankOdds(move.mesaAntes, i ? history[i-1].c : null,
            rank, options(FULL[rank-1], move.mesaAntes)));
        }
        return [{rank:move.c.value, weights}];
      });
    }

    function evidenceWeight(hand, observed) {
      const counts = new Uint8Array(11);
      for (const c of hand) counts[c.value]++;
      let weight = 1;
      for (let i = observed.length - 1; i >= 0; i--) {
        const {rank, weights} = observed[i];
        counts[rank]++;
        let sum = 0, size = 0;
        for (let r = 1; r <= 10; r++) {
          if (!counts[r]) continue;
          sum += weights[r][Number(counts[r] > 1)];
          size++;
        }
        const rankProbability = 0.2 / size + 0.8 * weights[rank][Number(counts[rank] > 1)] / sum;
        // The public move identifies a physical card. Its rank probability is
        // shared among the interchangeable copies held before that move.
        weight *= rankProbability / counts[rank];
      }
      return weight;
    }

    // Mano posible del rival, coherente con lo observado: su mano original de esta sección
    // (la que tiene + las que ya jugó) no tenía cuatro iguales, y si reclamó ronda, tenía un trío.
    // Además, si el rival soltó una carta sin levantar nada teniendo otra que sí levantaba, esa mano
    // es poco creíble (casi nadie lo hace): se acepta solo a veces (P.creerSoltar).
    // A random partition covers every unseen card once before the next shuffle.
    // Each five-card proposal is marginally uniform; illegal deals are redrawn.
    function openingSampler(V, pool, n) {
      if (!P.reto || V.section !== 1 || V.table.length || V.hands[1].length !== 5 ||
          n !== 5 || pool.length !== 35 || V.rondaClaimed[0] || P.modeloRival) return null;
      let batch = [], offset = 0;
      return () => {
        if (offset === batch.length) {
          batch = draw(pool, pool.length);
          offset = 0;
        }
        const hand = batch.slice(offset, offset + n);
        offset += n;
        return hand;
      };
    }

    function muestraRival(pool, n, V, drawTrio) {
      const played = (V.played && V.played[0]) || [];
      const needTrio = !!(V.rondaClaimed && V.rondaClaimed[0]);
      const hist = (V.historial || []).filter(x => x.p === 0);
      let hand = null;
      for (let t = 0; t < 300; t++) {
        checkTime();
        hand = drawTrio ? drawTrio() : draw(pool, n);
        const m = Object.values(cuenta([...hand, ...played]));
        if (m.some(k => k >= 4)) continue;
        if (needTrio && !m.some(k => k === 3)) continue;
        if (!P.reto && P.creerSoltar < 1 && t < 200 && hist.length) {
          let raro = false;
          for (let j = 0; j < hist.length && !raro; j++) {
            const h = hist[j];
            if (h.capturo) continue;
            // Mano que tenía en ese momento: la actual + lo que jugó después.
            const despues = hist.slice(j + 1).map(x => x.c);
            for (const c of [...hand, ...despues]) if (legalCaptures(c, h.mesaAntes).length) { raro = true; break; }
          }
          if (raro && rnd() > P.creerSoltar) continue;
        }
        if (P.modeloRival && hist.length && t < 250) {
          // Con el perfil del rival: una mano es más creíble si explica sus jugadas de esta sección mejor que el azar (elige entre las cartas que tenía).
          const qs = P.modeloRival(V); let razon = 1;
          for (let j = 0; j < hist.length && j < qs.length; j++) {
            const q = qs[j]; if (!q) continue;
            const tenia = [...hand, ...hist.slice(j + 1).map(x => x.c)];
            let den = 0; for (const c of tenia) den += q[c.value];
            razon *= den > 0 ? q[hist[j].c.value] * tenia.length / den : 1;
          }
          if (rnd() > Math.min(1, razon / 2)) continue;
        }
        return hand;
      }
      return hand;
    }

    // ----- Cálculo completo hasta el final de la sección (Don = asiento 1, maximiza) -----
    function crearBuscador(V) {
      const at38 = (sc, p) => V.rule38 && sc[p] === 38;
      const s0 = V.score[0], s1 = V.score[1];
      const ultimaSeccion = V.section === 4;
      const W = P.pesoCarta, WIN = P.pesoVictoria;
      let nodos = 0;

      // Match equity at a section boundary. Captures arrive in groups, so the
      // outstanding count is substantially more variable than single coin tosses.
      const equityCache = new Map();
      function equity(sc, st) {
        const key = [sc[0], sc[1], st.cap[0], st.cap[1]].join('/');
        let value = equityCache.get(key);
        if (value === undefined) {
          const [a, b] = st.cap;
          const left = Math.max(0, 38 - a - b);
          const share = 1 / (1 + Math.exp((a - b) / (1 + 0.85 * Math.sqrt(left))));
          const count = conteo(a, b, V.dealer);
          const gain = (p, probability) => {
            if (at38(sc,p)) return 0;
            if (ultimaSeccion) return count[p];
            return probability * (6 + Math.max(0, st.cap[p] + left / 2 - 20));
          };
          const projected = [sc[0] + gain(0, 1 - share), sc[1] + gain(1, share)];
          if (ultimaSeccion && Math.max(...projected) >= 40) {
            value = projected[0] >= 40 ? -100 : 100;
          } else {
            const spread = 3 + Math.sqrt(Math.max(0, 40 - Math.max(...projected)));
            value = 100 * Math.tanh((projected[1] - projected[0]) / (2 * spread));
          }
          equityCache.set(key, value);
        }
        return value;
      }

      const sectionValue = P.reto && P.equity && !ultimaSeccion && !V.rule38 && !V.falta4
        ? createEvaluator(continuationNetwork, V.section, V.dealer) : null;

      function hoja(st) {
        const sc = st.sc.slice();
        // Bono de ronda: caída sobre una carta de la ronda reclamada.
        for (const h of [0, 1]) {
          if (V.rondaClaimed[h] && V.rondaVal[h] != null) { const f = 1 - h; if (st.rf[f] && !at38(sc, f)) sc[f] += 4; }
        }
        if (sc[1] >= 40 && sc[1] >= sc[0]) return P.equity ? 100 : WIN + (sc[1] - s1) - (sc[0] - s0);
        if (sc[0] >= 40) return P.equity ? -100 : -WIN + (sc[1] - s1) - (sc[0] - s0);
        if (V.falta4 && V.section === 1) {
          const d = V.dealer, r = 1 - d;
          if (!st.s1[d] && st.s1[r] && !at38(sc, r)) { sc[r] += 4; if (sc[r] >= 40) return P.equity ? (r === 1 ? 100 : -100) : (r === 1 ? WIN : -WIN) + (sc[1] - s1) - (sc[0] - s0); }
        }
        if (P.equity) {
          const v = equity(sc, st);
          if (ultimaSeccion || Math.abs(v) === 100) return v;
          // The next lead can collect a consecutive run from the inherited table.
          const ranks = new Set(st.t.map(c => c.value));
          let longest = 0, run = 0;
          for (let r = 1; r <= 10; r++) {
            run = ranks.has(r) ? run + 1 : 0;
            longest = Math.max(run, longest);
          }
          const swing = longest ? longest * 2.5 : -4;
          const original = v + (V.dealer === 0 ? swing : -swing) * (1 - Math.abs(v) / 100);
          return sectionValue ? (original + sectionValue(sc, st.cap, st.t)) / 2 : original;
        }
        let v = (sc[1] - s1) - (sc[0] - s0);
        if (ultimaSeccion) {
          let [pa, pb] = conteo(st.cap[0], st.cap[1], V.dealer);
          if (at38(sc, 0)) pa = 0; if (at38(sc, 1)) pb = 0;
          const f0 = sc[0] + pa, f1 = sc[1] + pb;
          v += pb - pa;
          if (f0 >= 40 || f1 >= 40) v += (f0 >= 40 ? -WIN : WIN);
        } else if (P.conteoEsperado) {
          v += conteoEsperado(st.cap[0], st.cap[1]);
        } else {
          v += W * (st.cap[1] - st.cap[0]);
        }
        if (P.reto && !ultimaSeccion) {
          // Next lead has first choice of the table inherited by the next deal.
          const ranks = new Set(st.t.map(c => c.value));
          let longest = 0, run = 0;
          for (let rank = 1; rank <= 10; rank++) {
            run = ranks.has(rank) ? run + 1 : 0;
            longest = Math.max(longest, run);
          }
          v += (V.dealer === 0 ? 1 : -1) * (longest ? 0.6 * longest : -0.8);
        }
        return v;
      }
      // Valor esperado del conteo al cierre del ciclo: las cartas que faltan se reparten al azar
      // entre los dos (distribución binomial). Así una carta vale más cuando acerca a las 20.
      const memo = new Map();
      function conteoEsperado(a, b) {
        const key = a * 64 + b; let r = memo.get(key); if (r !== undefined) return r;
        const rem = Math.max(0, 40 - a - b - P.sobranMesa);
        let e = 0, comb = 1; const half = Math.pow(0.5, rem);
        for (let k = 0; k <= rem; k++) {
          const [pa, pb] = conteo(a + k, b + rem - k, V.dealer);
          e += comb * half * (pb - pa);
          comb = comb * (rem - k) / (k + 1);
        }
        memo.set(key, e); return e;
      }

      // st: { h:[mano0,mano1], t:mesa, last:{p,c}|null, turn, sc:[..], cap:[..], rf:[..], s1:[..] }
      function aplicar(st, p, c, o) {
        const last = st.last;
        const caida = !!(last && last.p !== p && last.c.value === c.value && o.some(x => x.id === last.c.id));
        const mesa = o.length ? st.t.filter(x => !o.some(y => y.id === x.id)) : st.t.concat([c]);
        const limpia = o.length > 0 && mesa.length === 0;
        let pts = (caida ? 2 : 0) + (limpia ? 2 : 0);
        if (at38(st.sc, p) && pts) pts = caida ? 2 : 0;
        const h = [st.h[0], st.h[1]]; h[p] = h[p].filter(x => x !== c);
        const sc = [st.sc[0], st.sc[1]]; sc[p] += pts;
        const cap = [st.cap[0], st.cap[1]]; if (o.length) cap[p] += o.length + 1;
        let rf = st.rf;
        if (caida && V.rondaClaimed[1 - p] && V.rondaVal[1 - p] === c.value) { rf = [rf[0], rf[1]]; rf[p] = true; }
        let s1x = st.s1;
        if (o.length && V.section === 1 && !s1x[p]) { s1x = [s1x[0], s1x[1]]; s1x[p] = true; }
        return { h, t: mesa, last: { p, c }, turn: 1 - p, sc, cap, rf, s1: s1x, caida, pts };
      }

      function buscar(st, alpha, beta) {
        checkTime();
        nodos++;
        // Llegar a 40 termina la partida en el acto.
        if (st.sc[1] >= 40) return P.equity ? 100 : WIN + (st.sc[1] - s1) - (st.sc[0] - s0);
        if (st.sc[0] >= 40) return P.equity ? -100 : -WIN + (st.sc[1] - s1) - (st.sc[0] - s0);
        const p = st.turn;
        if (!st.h[0].length && !st.h[1].length) return hoja(st);
        if (!st.h[p].length) return buscar({ ...st, turn: 1 - p }, alpha, beta);
        const movs = jugadas(st.h[p], st.t);
        // Orden: primero lo que más levanta (mejor poda).
        movs.sort((a, b) => b.o.length - a.o.length);
        if (p === 1) {
          let best = -Infinity;
          for (const m of movs) {
            const v = buscar(aplicar(st, 1, m.c, m.o), alpha, beta);
            if (v > best) best = v; if (best > alpha) alpha = best; if (alpha >= beta) break;
          }
          return best;
        } else {
          let best = Infinity;
          for (const m of movs) {
            const v = buscar(aplicar(st, 0, m.c, m.o), alpha, beta);
            if (v < best) best = v; if (best < beta) beta = best; if (alpha >= beta) break;
          }
          return best;
        }
      }

      function evaluar(cand, manoRival) {
        const st0 = {
          h: [manoRival, V.hands[1].slice()], t: V.table.slice(),
          last: V.lastPlayed ? { p: V.lastPlayed.player, c: V.lastPlayed.card } : null,
          turn: 1, sc: [s0, s1], cap: [V.captured[0].length, V.captured[1].length],
          rf: [!!V.rondaFall[0], !!V.rondaFall[1]], s1: [!!(V.s1Captured && V.s1Captured[0]), !!(V.s1Captured && V.s1Captured[1])],
        };
        const c = st0.h[1].find(x => x.id === cand.c.id);
        const next = aplicar(st0, 1, c, cand.o);
        if (!P.reto || !P.equity || ultimaSeccion || next.sc[1] >= 40 || manoRival.length < 2) {
          return buscar(next, -Infinity, Infinity);
        }
        // Forecast the next reply using both best defense and observed play.
        const counts = cuenta(manoRival);
        let worst = Infinity, total = 0, weighted = 0;
        for (const rank of Object.keys(counts)) {
          const r = Number(rank);
          const card = manoRival.find(x => x.value === r);
          const opts = options(card, next.t);
          const odds = rankOdds(next.t, c, r, opts)[Number(counts[r] > 1)];
          let reply = Infinity;
          for (const take of opts.length ? opts : [[]]) {
            const st = aplicar(next, 0, card, take);
            if (st.sc[0] >= 40) return -100;
            reply = Math.min(reply, buscar(st, -Infinity, reply));
          }
          total += odds;
          weighted += odds * reply;
          worst = Math.min(worst, reply);
        }
        return 0.55 * worst + 0.45 * weighted / total;
      }
      return { evaluar, nodos: () => nodos };
    }

    function preparar(V) {
      captureCache.clear();
      const cands = jugadas(V.hands[1], V.table);
      const pool = cartasNoVistas(V);
      const n = Math.min(V.hands[0].length, pool.length);
      // V2.71: lo que cada jugada da en el acto, para desempatar (caída + limpia, y cartas levantadas).
      const lp = V.lastPlayed;
      const ya = cands.map(m => {
        const caida = !!(m.o.length && lp && lp.player === 0 && lp.card.value === m.c.value && m.o.some(x => x.id === lp.card.id));
        const limpia = m.o.length > 0 && m.o.length === V.table.length;
        return { pts: (caida ? 2 : 0) + (limpia ? 2 : 0), cartas: m.o.length ? m.o.length + 1 : 0 };
      });
      return { cands, ya, pool, n, observed: observedChoices(V), drawTrio: trioSampler(V, pool, n) || openingSampler(V, pool, n), B: crearBuscador(V), sum: new Float64Array(cands.length), sq: new Float64Array(cands.length), k: 0, worlds: P.reto ? new Map() : null };
    }
    function paso(V, ctx) {
      let mano = muestraRival(ctx.pool, ctx.n, V, ctx.drawTrio);
      if (ctx.observed.length && ctx.n && ctx.n < ctx.pool.length) {
        let total = evidenceWeight(mano, ctx.observed);
        for (let i = 1; i < 8; i++) {
          const alternative = muestraRival(ctx.pool, ctx.n, V, ctx.drawTrio);
          const w = evidenceWeight(alternative, ctx.observed);
          total += w;
          if (rnd() * total < w) mano = alternative;
        }
      }
      const key = P.reto && mano.map(c => c.value).sort().join(',');
      let values = P.reto && ctx.worlds.get(key);
      if (!values) {
        let search = ctx.B;
        if (P.reto && V.rondaClaimed[0]) {
          const original = cuenta([...mano, ...V.played[0]]);
          const trio = Number(Object.keys(original).find(rank => original[rank] === 3));
          // The bonus for hitting the opponent's trio is revealed at section end.
          // Reconstruct a hit from the public table changes under this sampled trio.
          const history = V.historial || [];
          const hit = history.some((move, i) => {
            const previous = history[i - 1];
            if (move.p !== 1 || !move.capturo || move.c.value !== trio ||
                !previous || previous.capturo || previous.c.value !== trio) return false;
            const after = i + 1 < history.length ? history[i + 1].mesaAntes : V.table;
            return !after.some(card => card.id === previous.c.id);
          });
          search = crearBuscador({...V, rondaVal: [trio, V.rondaVal[1]],
            rondaFall: [V.rondaFall[0], hit]});
        }
        values = ctx.cands.map(cand => search.evaluar(cand, mano));
        if (P.reto) ctx.worlds.set(key, values);
      }
      for (let i = 0; i < values.length; i++) {
        ctx.sum[i] += values[i];
        ctx.sq[i] += values[i] * values[i];
      }
      ctx.k++;
    }
    function resultado(ctx) {
      let bi = 0;
      const eps = 1e-9 * Math.max(1, ctx.k);
      for (let i = 1; i < ctx.cands.length; i++) {
        if (ctx.sum[i] > ctx.sum[bi] + eps) bi = i;
        else if (P.desempate && Math.abs(ctx.sum[i] - ctx.sum[bi]) <= eps) {
          // Empate: mejor los puntos seguros ahora que esperar a que el rival juegue perfecto.
          const a = ctx.ya[i], b = ctx.ya[bi];
          if (a.pts > b.pts || (a.pts === b.pts && a.cartas > b.cartas)) bi = i;
        }
      }
      const ch = ctx.cands[bi];
      return { c: ch.c, o: ch.o, muestras: ctx.k, valor: ctx.k ? ctx.sum[bi] / ctx.k : 0, nodos: ctx.B.nodos(), opciones: ctx.cands.length };
    }
    // ¿Ya está clara la mejor jugada? (ventaja grande frente a la segunda, con margen estadístico)
    function decidida(ctx) {
      if (ctx.k < P.minMuestras) return false;
      const k = ctx.k, m = [], se = [];
      for (let i = 0; i < ctx.cands.length; i++) { const mu = ctx.sum[i] / k; m.push(mu); se.push(Math.sqrt(Math.max(0, ctx.sq[i] / k - mu * mu) / k)); }
      const idx = m.map((_, i) => i).sort((a, b) => m[b] - m[a]);
      const a = idx[0], b = idx[1];
      return m[a] - m[b] > 2.5 * Math.hypot(se[a], se[b]) + 0.05;
    }

    // Synchronous referee entry. Only completed samples contribute to a move.
    function choose(V, deadline, fallback) {
      stopAt = deadline;
      let ctx;
      try {
        checkTime();
        ctx = preparar(V);
        if (ctx.cands.length === 1) return ctx.cands[0];
        do {
          checkTime();
          paso(V, ctx);
          if (!ctx.n || ctx.n === ctx.pool.length) break;
        } while (ctx.k < P.maxMuestras && !decidida(ctx));
      } catch (err) {
        if (err !== timeout) throw err;
      } finally {
        stopAt = Infinity;
      }
      if (!ctx || !ctx.k) return fallback;
      const {c, o} = resultado(ctx);
      return {c, o};
    }
    return {choose};
  }

  const api = { crear, DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DonIluminadoMotor = api;
})(typeof self !== 'undefined' ? self : this);
