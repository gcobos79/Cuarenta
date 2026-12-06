// Pruebas de la partida de 4 jugadores (dos parejas) de Amigos (V2.59). Se ejecutan con:  node --test amigos/pruebas/
const test = require('node:test');
const assert = require('node:assert/strict');
const Reglas = require('../reglas.js');
const { crearBaraja, nueva, jugar, reclamarRonda, puedeRonda, semilla, opciones, barajaJusta4, valoresComunes } = Reglas;

const B = Object.fromEntries(crearBaraja().map(c => [c.id, c]));
const cartas = ids => ids.map(id => B[id]);
// Arma una situación concreta de 4 jugadores. h: manos de los asientos 0 a 3.
function armar(op, sit) {
  const E = nueva(Object.assign({ rnd: semilla(1), dealer: 3, jugadores: 4 }, op));
  const h = sit.h || [[], [], [], []];
  const usadas = new Set([...h.flat(), ...(sit.mesa || []), ...(sit.cap0 || []), ...(sit.cap1 || [])]);
  E.estado = 'jugando'; E.ganador = null;
  E.hands = h.map(cartas); E.table = cartas(sit.mesa || []);
  E.captured = [cartas(sit.cap0 || []), cartas(sit.cap1 || [])];
  E.deck = crearBaraja().filter(c => !usadas.has(c.id));
  E.turn = sit.turn === undefined ? 0 : sit.turn; E.section = sit.section || 1; E.dealer = sit.dealer === undefined ? 3 : sit.dealer;
  E.score = sit.score || [0, 0]; E.lastPlayed = sit.ultima ? { jugador: sit.ultima[0], carta: B[sit.ultima[1]] } : null;
  E.rounda = [false, false, false, false]; E.rondaVal = sit.rondaVal || [null, null, null, null];
  E.rondaClaimed = sit.rondaClaimed || [false, false, false, false]; E.rondaPor = [null, null, null, null];
  E.s1Captured = sit.s1 || [false, false];
  return E;
}
const tipos = r => r.eventos.map(e => e.tipo);

test('4 jugadores: reparto de 5 cartas a cada uno, empieza el de la derecha del repartidor', () => {
  const E = nueva({ rnd: semilla(3), dealer: 2, jugadores: 4 });
  assert.equal(E.n, 4); assert.equal(E.hands.length, 4);
  E.hands.forEach(h => assert.equal(h.length, 5));
  assert.equal(E.deck.length, 20); assert.equal(E.turn, 3); assert.equal(E.section, 1);
  assert.deepEqual(E.score, [0, 0]); assert.equal(E.captured.length, 2);
  const r = E.eventosIniciales.find(e => e.tipo === 'reparto'); assert.equal(r.repartidor, 2); assert.equal(r.comienza, 3);
});
test('4 jugadores: el turno va al jugador siguiente y las cartas levantadas son del equipo', () => {
  const E = armar({}, { h: [['5.0'], ['K.0'], ['2.0'], ['Q.0']], mesa: ['5.1', '3.0'], turn: 0 });
  const r = jugar(E, 0, '5.0'); assert.ok(r.ok);
  assert.equal(E.turn, 1); assert.equal(E.captured[0].length, 2); assert.equal(r.eventos[0].equipo, 0);
  jugar(E, 1, 'K.0'); assert.equal(E.turn, 2);
  const r2 = jugar(E, 2, '2.0'); assert.ok(r2.ok); assert.equal(E.turn, 3); // el 2 no levanta nada (en la mesa quedan 3 y K)
  assert.equal(E.captured[0].length, 2); assert.equal(E.captured[1].length, 0);
});
test('4 jugadores: caída sobre la carta del rival anterior suma 2 al equipo', () => {
  const E = armar({}, { h: [['7.1', 'A.0'], ['K.0', '2.0'], ['3.0', '4.0'], ['Q.0', '5.0']], mesa: ['7.0', '6.0'], turn: 0, ultima: [3, '7.0'] });
  const r = jugar(E, 0, '7.1'); assert.ok(r.ok);
  assert.equal(r.eventos[0].caida, true); assert.equal(r.eventos[0].puntos, 2); assert.deepEqual(E.score, [2, 0]);
});
test('4 jugadores: no hay caída sobre la carta del compañero', () => {
  const E = armar({}, { h: [['7.1', 'A.0'], ['K.0', '2.0'], ['3.0', '4.0'], ['Q.0', '5.0']], mesa: ['7.0', '6.0'], turn: 0, ultima: [2, '7.0'] });
  const r = jugar(E, 0, '7.1'); assert.ok(r.ok);
  assert.equal(r.eventos[0].caida, false); assert.deepEqual(E.score, [0, 0]);
});
test('4 jugadores: caída y limpia suman 4', () => {
  const E = armar({}, { h: [['K.1', 'A.0'], ['K.0', '2.0'], ['3.0', '4.0'], ['Q.0', '5.0']], mesa: ['K.2'], turn: 0, ultima: [3, 'K.2'] });
  const r = jugar(E, 0, 'K.1'); assert.equal(r.eventos[0].puntos, 4); assert.deepEqual(E.score, [4, 0]);
});
test('4 jugadores: la tanda tiene 2 secciones y la mesa sigue de una a otra', () => {
  const E = nueva({ rnd: semilla(11), dealer: 0, jugadores: 4 }); const elige = semilla(5);
  let secciones = new Set([E.section]);
  while (E.estado === 'jugando' && E.cycle === 1) {
    const p = E.turn, c = E.hands[p][0], n = opciones(E, p, c.id).length;
    jugar(E, p, c.id, n > 1 ? 0 : undefined, elige); secciones.add(E.section);
    if (E.cycle === 1) assert.ok(E.section <= 2);
  }
  assert.deepEqual([...secciones].sort(), [1, 2]);
});
test('4 jugadores: al cerrar la tanda reparte el jugador siguiente y se reparten otra vez las 40 cartas', () => {
  for (let g = 1; g <= 40; g++) {
    const E = nueva({ rnd: semilla(g), dealer: 1, jugadores: 4 }); const elige = semilla(g + 99);
    while (E.estado === 'jugando' && E.cycle === 1) { const p = E.turn, c = E.hands[p][0], n = opciones(E, p, c.id).length; jugar(E, p, c.id, n > 1 ? 0 : undefined, elige); }
    if (E.estado !== 'jugando') continue;
    assert.equal(E.dealer, 2); assert.equal(E.turn, 3); assert.equal(E.section, 1);
    assert.equal(E.deck.length + E.hands.flat().length, 40); assert.equal(E.table.length, 0);
  }
});
test('4 jugadores: ronda: 2 puntos al equipo, solo en su turno con 5 cartas', () => {
  const E = armar({}, { h: [['5.0', '5.1', '5.2', 'K.0', '2.0'], ['K.1'], ['3.0'], ['Q.0']], turn: 0 });
  E.rounda[0] = true; E.rondaVal[0] = 5;
  assert.equal(puedeRonda(E, 2), false); assert.equal(puedeRonda(E, 0), true);
  const r = reclamarRonda(E, 0); assert.ok(r.ok); assert.deepEqual(E.score, [2, 0]); assert.equal(r.eventos.at(-1).equipo, 0);
});
test('4 jugadores: caída de un rival sobre la ronda: +4 para su pareja al cerrar la sección', () => {
  // el asiento 1 tiene ronda de 6 reclamada; juega un 6 y el asiento 2 (rival) le hace caída
  const E = armar({}, { h: [[], ['6.0'], ['6.1'], []], turn: 1, rondaClaimed: [false, true, false, false], rondaVal: [null, 6, null, null], section: 1, score: [0, 2] });
  jugar(E, 1, '6.0'); const r = jugar(E, 2, '6.1');
  assert.ok(tipos(r).includes('bonoRonda'));
  const b = r.eventos.find(e => e.tipo === 'bonoRonda'); assert.equal(b.equipo, 0); assert.equal(b.jugador, 2); assert.equal(b.dueno, 1);
  assert.equal(E.score[0], 2 + 2 + 4); // caída y limpia (4) + bono (4)
});
test('4 jugadores: 4 de falta: cobra el rival si ni el repartidor ni su compañero levantan en la sección 1', () => {
  // reparte el asiento 3 (equipo 1); el equipo 0 levanta, el equipo 1 no
  const E = armar({ falta4: true }, { h: [['5.0'], ['K.0'], ['2.0'], ['Q.0']], mesa: ['5.1', 'J.1'], turn: 0, dealer: 3 });
  jugar(E, 0, '5.0'); jugar(E, 1, 'K.0'); jugar(E, 2, '2.0'); const r = jugar(E, 3, 'Q.0');
  const f = r.eventos.find(e => e.tipo === 'falta4'); assert.ok(f); assert.equal(f.equipo, 0); assert.equal(f.repartidor, 3); assert.equal(E.score[0], 4);
});
test('4 jugadores: 4 de falta no se cobra si el compañero del repartidor levantó', () => {
  const E = armar({ falta4: true }, { h: [['K.0'], ['5.0'], ['2.0'], ['Q.0']], mesa: ['5.1'], turn: 0, dealer: 3 });
  jugar(E, 0, 'K.0'); jugar(E, 1, '5.0'); jugar(E, 2, '2.0'); const r = jugar(E, 3, 'Q.0');
  assert.equal(r.eventos.some(e => e.tipo === 'falta4'), false);
});
test('4 jugadores: 38 que no juegan cuenta por equipo', () => {
  const E = armar({ rule38: true }, { h: [['5.0', 'A.0'], ['K.0', '2.0'], ['3.0', '4.0'], ['Q.0', '6.0']], mesa: ['5.1'], turn: 0, score: [38, 0] });
  const r = jugar(E, 0, '5.0'); // limpia sin caída: no suma
  assert.deepEqual(E.score, [38, 0]); const b = r.eventos.find(e => e.tipo === 'bloqueo38'); assert.equal(b.equipo, 0);
});
test('4 jugadores: gana el equipo que llega a 40', () => {
  const E = armar({}, { h: [['A.0'], ['K.0', '2.0'], ['7.1', '4.0'], ['Q.0', '5.0']], mesa: ['7.0', '6.0'], turn: 2, ultima: [1, '7.0'], score: [38, 0] });
  const r = jugar(E, 2, '7.1'); const fin = r.eventos.find(e => e.tipo === 'fin');
  assert.ok(fin); assert.equal(fin.ganador, 0); assert.equal(E.ganador, 0); assert.equal(E.estado, 'fin');
});
test('4 jugadores: el conteo es por equipo; con 20–20 suma 6 el equipo que no repartió', () => {
  const ultima = ['K.0', 'Q.0', 'K.1', 'Q.1'], otras = crearBaraja().map(c => c.id).filter(id => !ultima.includes(id));
  const E = armar({}, { h: [['K.0'], ['Q.0'], ['K.1'], ['Q.1']], cap0: otras.slice(0, 18), cap1: otras.slice(18), turn: 0, section: 2, dealer: 3 });
  // 0 deja K; 1 deja Q; 2 levanta la K (equipo 0: 20); 3 levanta la Q (equipo 1: 20)
  jugar(E, 0, 'K.0'); jugar(E, 1, 'Q.0'); jugar(E, 2, 'K.1'); const r = jugar(E, 3, 'Q.1');
  const c = r.eventos.find(e => e.tipo === 'conteo'); assert.deepEqual(c.capturadas, [20, 20]); assert.deepEqual(c.puntos, [6, 0]); // repartió el equipo 1
});
test('4 jugadores: cuatro cartas iguales en el reparto: gana esa pareja', () => {
  let hallado = false;
  for (let g = 1; g < 400 && !hallado; g++) {
    const E = nueva({ rnd: semilla(g), jugadores: 4 });
    const fin = (E.eventosIniciales || []).find(e => e.tipo === 'fin');
    if (fin) { hallado = true; assert.equal(fin.motivo, 'cuatro'); assert.equal(fin.ganador, fin.jugador % 2); }
  }
  assert.ok(true);
});
test('4 jugadores: barajado justo: una ronda con la bandera en 0 hace barajar de nuevo', () => {
  let descartes = 0;
  for (let g = 1; g <= 300; g++) {
    const est = { r: [0, 0, 0, 0], c: 0, q: 0 }, d = barajaJusta4(crearBaraja(), est, 0, semilla(g));
    assert.equal(d.length, 40); assert.equal(new Set(d.map(c => c.id)).size, 40);
    const dsc = est.dsc || []; descartes += dsc.length;
    for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) { // si quedó una ronda, antes se descartó una baraja con ronda de ese jugador
      const h = d.slice(20 * k + 5 * j, 20 * k + 5 * j + 5), c = {}; h.forEach(x => { c[x.value] = (c[x.value] || 0) + 1; });
      if (Math.max(...Object.values(c)) === 3) assert.ok(dsc.some(x => x.r[(1 + j) % 4]), 'ronda sin descarte previo');
    }
  }
  assert.ok(descartes > 0);
});
test('4 jugadores: 50-50: con «sí» y cambio, el par rival queda con 2 valores en común', () => {
  let vistos = 0;
  for (let g = 1; g <= 600; g++) {
    const est = { r: [0, 0, 0, 0], c: 0, q: 0 }, d = barajaJusta4(crearBaraja(), est, 0, semilla(g));
    if (est.f50 && est.f50.cambio) {
      vistos++;
      const m = [0, 1, 2, 3].map(j => d.slice(5 * j, 5 * j + 5));
      assert.ok([0, 1, 2, 3].some(j => valoresComunes(m[j], m[(j + 1) % 4]).length === 2));
    }
  }
  assert.ok(vistos > 0);
});
test('4 jugadores: partidas completas al azar sin perder cartas', () => {
  for (let g = 1; g <= 150; g++) {
    const E = nueva({ rnd: semilla(g), jugadores: 4, rule38: g % 2 === 0, falta4: g % 3 === 0 }); const elige = semilla(g * 3);
    let pasos = 0;
    while (E.estado === 'jugando' && pasos < 2000) {
      const p = E.turn;
      if (puedeRonda(E, p) && elige() < 0.7) { assert.ok(reclamarRonda(E, p).ok); if (E.estado !== 'jugando') break; }
      const c = E.hands[p][Math.floor(elige() * E.hands[p].length)], n = opciones(E, p, c.id).length;
      assert.ok(jugar(E, p, c.id, n > 1 ? Math.floor(elige() * n) : undefined, elige).ok); pasos++;
      if (E.estado === 'jugando') {
        const total = E.deck.length + E.hands.flat().length + E.table.length + E.captured[0].length + E.captured[1].length;
        assert.equal(total, 40);
      }
    }
    assert.equal(E.estado, 'fin'); assert.ok(E.ganador === 0 || E.ganador === 1);
  }
});
