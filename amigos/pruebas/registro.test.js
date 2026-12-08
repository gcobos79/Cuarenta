// Pruebas del registro de la última partida de Amigos. Se ejecutan con:  node --test amigos/pruebas/
const test = require('node:test');
const assert = require('node:assert/strict');
const Reglas = require('../reglas.js');
const Registro = require('../registro.js');
const { nueva, jugar, reclamarRonda, puedeRonda, opciones, semilla, crearBaraja } = Reglas;

const NOMBRES = ['Ana', 'Beto'];
const clonar = o => JSON.parse(JSON.stringify(o));
function almacenFalso() { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; }
function reloj(inicio) { let t = inicio || 1700000000000; const f = () => t; f.avanza = ms => { t += ms; }; return f; }
const ctx = yo => ({ yo, codigo: 'ABC', nombres: NOMBRES });
const texto = L => L.recs.map(r => r.text || '').join('\n');
const jugadas = L => L.recs.filter(r => r.kind === 'move' && r.c);

// Una snapshot como la que recibe la mesa, pero con trampas: si el registro toca la mano oculta del otro, la baraja o las cartas ya levantadas, se anota.
function snapConTrampas(E, yo, tocadas) {
  const s = clonar(E); delete s.eventosIniciales;
  const veneno = nombre => ({ get() { tocadas.push(nombre); return [{ id: 'X.9', rank: 'X', suit: '?', value: 0 }]; }, enumerable: true, configurable: true });
  Object.defineProperty(s.hands, 1 - yo, veneno('mano del otro'));
  Object.defineProperty(s, 'deck', veneno('baraja'));
  Object.defineProperty(s, 'captured', veneno('levantadas'));
  return s;
}

// Juega una partida completa con el motor, como lo hace la mesa: cada jugada o ronda es una tanda de avisos con su snapshot.
function partida(op, semillaN, alCambio, maxPasos) {
  const rnd = semilla(semillaN), E = nueva(Object.assign({ rnd }, op));
  const ini = E.eventosIniciales; delete E.eventosIniciales; alCambio(ini, E, 'inicio');
  for (let pasos = 0; E.estado === 'jugando' && pasos < (maxPasos || 3000); pasos++) {
    const p = E.turn;
    if (puedeRonda(E, p) && rnd() < 0.7) { const r = reclamarRonda(E, p); alCambio(r.eventos, E, 'ronda'); if (E.estado !== 'jugando') break; }
    const mano = E.hands[p], carta = mano[Math.floor(rnd() * mano.length)], opts = opciones(E, p, carta.id);
    const r = jugar(E, p, carta.id, opts.length > 1 ? Math.floor(rnd() * opts.length) : undefined, rnd);
    assert.ok(r.ok, 'la jugada del motor debe ser válida');
    alCambio(r.eventos, E, 'jugada');
  }
  return E;
}
const COMBOS = [{}, { rule38: true }, { falta4: true }, { rule38: true, falta4: true }];

test('una partida completa con el motor queda registrada sin avisos, con todas las jugadas y el resultado, para los dos asientos', () => {
  const cont = { ronda: 0, bono: 0, conteo: 0, llega38: 0, bloqueo38: 0, falta4: 0, rebaraja: 0, cincuenta: 0, paso: 0, fin: 0 };
  let n = 0;
  COMBOS.forEach(op => {
    for (let sem = 1; sem <= 6; sem++) { // V2.58: 6 semillas (la regla 50-50 cambia el azar y con 4 no salía ninguna ronda)
      const regs = [0, 1].map(() => Registro.crear({ almacen: almacenFalso(), reloj: reloj() }));
      let nJugadas = 0, ultima = null;
      const E = partida(op, 100 * sem + (op.rule38 ? 7 : 0) + (op.falta4 ? 13 : 0), (ev, E, que) => {
        ev.forEach(e => { if (cont[e.tipo] !== undefined) cont[e.tipo]++; if (e.tipo === 'jugada') nJugadas++; });
        [0, 1].forEach(yo => { ultima = regs[yo].anotar(ev, clonar(E), ctx(yo)); });
      });
      assert.equal(E.estado, 'fin'); n++;
      [0, 1].forEach(yo => {
        const L = regs[yo].leer();
        assert.equal(L.recs.filter(r => r.kind === 'aviso').length, 0, 'sin avisos de jugadas faltantes: ' + JSON.stringify(op) + ' semilla ' + sem + ' asiento ' + yo);
        assert.equal(L.incompleto, false); assert.equal(L.parcial, false);
        assert.equal(L.estado, 'fin'); assert.equal(L.ganador, E.ganador); assert.equal(L.motivo, E.motivo);
        assert.deepEqual(L.marc, E.score);
        assert.equal(jugadas(L).length, nJugadas, 'una línea por cada jugada');
        assert.equal(L.recs.filter(r => r.kind === 'baraja').length, E.barajados.length + (E.cincuenta || []).length + (E.pasados || []).length, 'una línea por cada baraja descartada, cada sorteo 50-50 y cada evento que se dejó pasar');
        assert.equal(L.recs.filter(r => r.kind === 'result').length, 1);
        assert.equal(L.recs[0].kind, 'header');
        const turnos = jugadas(L).map(r => Number(/TURNO (\d+)/.exec(r.text)[1]));
        assert.deepEqual(turnos, turnos.map((_, i) => i + 1), 'los turnos van en orden');
        // el marcador de cada línea es el real
        jugadas(L).forEach(r => assert.ok(r.sc[0] >= 0 && r.sc[1] >= 0 && r.sc[0] <= 44 && r.sc[1] <= 44));
        const manos = L.recs.filter(r => r.kind === 'mano' && /MANO DE/.test(r.text));
        assert.equal(manos.length, L.recs.filter(r => r.kind === 'section').length, 'cada sección anota la mano de quien guarda');
        manos.forEach(r => assert.match(r.text, new RegExp('MANO DE ' + NOMBRES[yo].toUpperCase())));
      });
    }
  });
  assert.ok(n >= 16); console.log('recorrido por la prueba:', JSON.stringify(cont), 'partidas:', n);
  assert.ok(cont.ronda > 0 && cont.conteo > 0 && cont.fin >= 16 && cont.rebaraja > 0, 'la prueba recorrió rondas, conteos y barajas descartadas: ' + JSON.stringify(cont));
  assert.ok(cont.llega38 > 0, 'la prueba recorrió «llega a 38»: ' + JSON.stringify(cont));
});

// Semillas fijas (buscadas con el motor) donde ocurren los casos raros: así la prueba los recorre siempre.
test('casos raros del motor: caída sobre la ronda, 38 que no juegan (limpia, conteo, bono y 4 de falta), 4 de falta y caída estando en 38', () => {
  const casos = [
    { op: COMBOS[0], sem: 188, debe: [/CAÍDA SOBRE LA RONDA de (Ana|Beto): (Ana|Beto) gana el bono de \+4 puntos/] },
    { op: COMBOS[1], sem: 2, debe: [/38 QUE NO JUEGAN\n\w+ llegó a 38: ahora solo una caída le da la victoria\./, /\w+ tiene 38: la limpia no suma \d+ puntos\. Necesita una caída para ganar\./, /\w+ tiene 38: el conteo de cartas no suma \d+ puntos\./, /MOTIVO: con una caída estando en 38/] },
    { op: COMBOS[1], sem: 2218, debe: [/\w+ tiene 38: el bono de la ronda no suma 4 puntos\./] },
    { op: COMBOS[2], sem: 2, debe: [/4 DE FALTA\n\w+ cobra 4 puntos porque \w+ no levantó ninguna carta en la primera mano\./] },
    { op: COMBOS[3], sem: 9, debe: [/\w+ tiene 38: los 4 de falta no suman 4 puntos\./] }];
  casos.forEach(c => [0, 1].forEach(yo => {
    const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
    const E = partida(c.op, c.sem, (ev, E) => reg.anotar(ev, clonar(E), ctx(yo)));
    const L = reg.leer(), t = texto(L);
    assert.equal(E.estado, 'fin'); assert.equal(L.estado, 'fin'); assert.deepEqual(L.marc, E.score);
    assert.equal(L.recs.filter(r => r.kind === 'aviso').length, 0, 'sin avisos: ' + JSON.stringify(c.op) + ' semilla ' + c.sem);
    c.debe.forEach(re => assert.match(t, re, JSON.stringify(c.op) + ' semilla ' + c.sem));
  }));
});

test('fin por cuatro cartas iguales en el reparto: se anota el motivo sin leer la mano del otro', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() }), tocadas = [];
  const E = nueva({ rnd: semilla(9), dealer: 0 }); delete E.eventosIniciales;
  const ev = [{ tipo: 'reparto', seccion: 1, ciclo: 1, repartidor: 0, comienza: 1 }, { tipo: 'fin', ganador: 1, motivo: 'cuatro', puntos: [0, 0] }];
  const L = reg.anotar(ev, snapConTrampas(E, 0, tocadas), ctx(0));
  assert.deepEqual(tocadas, []);
  assert.match(L.recs.find(r => r.kind === 'result').text, /GANADOR: Beto\nMARCADOR FINAL: 0 – 0\nMOTIVO: por cuatro cartas iguales\n/);
});

test('las jugadas se anotan con el texto de siempre: carta, capturas, caída, limpia, puntos, marcador y mesa', () => {
  const B = Object.fromEntries(crearBaraja().map(c => [c.id, c]));
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const E = nueva({ rnd: semilla(5), dealer: 0 }); const ini = E.eventosIniciales; delete E.eventosIniciales;
  reg.anotar(ini, clonar(E), ctx(0));
  // una jugada inventada, pero con la forma exacta del motor: Ana (0) levanta el 5♠ de la mesa con otro 5 y hace caída y limpia
  E.table = [B['5.0']]; E.score = [10, 3];
  const ev = [{ tipo: 'jugada', jugador: 0, carta: B['5.1'], captura: [B['5.0']], caida: true, limpia: true, puntos: 4 }];
  E.score = [14, 3]; E.table = [];
  const L = reg.anotar(ev, clonar(E), ctx(0));
  // el registro no sabía de la mesa inventada: avisa y se corrige con lo que se ve
  assert.ok(L.recs.some(r => r.kind === 'aviso'));
  const m = jugadas(L).pop();
  assert.match(m.text, /JUGADOR: Ana\nCARTA JUGADA: 5♥\nCARTAS CAPTURADAS: 5♠\nCANTIDAD LEVANTADA: 2\nCAÍDA: SÍ \(\+2\) · LIMPIA: SÍ \(\+2\)\nPUNTOS DE LA JUGADA: 4\nMARCADOR ANTES: 0–0 · MARCADOR DESPUÉS: 4–0\nLa mesa queda vacía\./);
});

test('privacidad: nunca se leen la mano oculta del otro, la baraja ni las cartas levantadas; lo oculto no aparece en el registro', () => {
  [0, 1].forEach(yo => {
    COMBOS.slice(0, 2).forEach((op, k) => {
      const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() }), tocadas = [], dadasDelOtro = new Set(), publicas = new Set(), mias = new Set();
      partida(op, 40 + k + 3 * yo, (ev, E) => {
        ev.forEach(e => { if (e.tipo === 'jugada') { publicas.add(e.carta.id); e.captura.forEach(c => publicas.add(c.id)); } });
        E.hands[1 - yo].forEach(c => dadasDelOtro.add(c.id)); E.hands[yo].forEach(c => mias.add(c.id));
        reg.anotar(ev, snapConTrampas(E, yo, tocadas), ctx(yo));
      });
      assert.deepEqual(tocadas, [], 'el registro no debe tocar lo oculto: ' + tocadas.join(', '));
      const L = reg.leer(), todo = JSON.stringify(L), t = texto(L);
      assert.ok(!todo.includes('X.9') && !todo.includes('X?'), 'no se coló ninguna carta de las trampas');
      const base = Object.fromEntries(crearBaraja().map(c => [c.id, c]));
      let ocultas = 0;
      dadasDelOtro.forEach(id => {
        if (publicas.has(id) || mias.has(id)) return; // si la jugó alguien, ya era pública; si es mía, es mía
        ocultas++;
        assert.ok(!t.includes(base[id].rank + base[id].suit) && !todo.includes('"' + id + '"'), 'la carta oculta ' + id + ' no debe estar en el registro');
      });
      assert.ok(ocultas > 0 || dadasDelOtro.size > 0);
      // la mano que sí se guarda es la propia
      L.recs.filter(r => r.kind === 'mano').forEach(r => { const m = /MANO DE [^:]+: (.+)$/m.exec(r.text); if (m) m[1].split(' ').forEach(c => assert.ok([...mias].some(id => base[id].rank + base[id].suit === c), 'la mano anotada es la propia: ' + c)); });
    });
  });
});

test('una partida nueva reemplaza a la anterior: solo queda la última', () => {
  const t = reloj(), almacen = almacenFalso(), reg = Registro.crear({ almacen, reloj: t });
  partida({}, 11, (ev, E) => reg.anotar(ev, clonar(E), ctx(0)));
  const a = reg.leer(); assert.equal(a.estado, 'fin'); t.avanza(60000); // un minuto después empieza la otra
  let b = null;
  partida({ rule38: true }, 12, (ev, E, que) => { b = reg.anotar(ev, clonar(E), ctx(0)) || b; if (que === 'inicio') { assert.equal(reg.leer().estado, 'jugando'); assert.equal(reg.leer().recs.length > 0, true); assert.notEqual(reg.leer().id, a.id); assert.equal(reg.leer().opts.rule38, true); } });
  const L = reg.leer(); assert.notEqual(L.id, a.id); assert.equal(L.estado, 'fin'); assert.equal(L.opts.rule38, true);
  assert.equal(almacen.m.size, 1, 'una sola entrada guardada');
});

test('tras terminar la partida, los avisos sueltos no cambian el registro', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const E = partida({}, 21, (ev, E) => reg.anotar(ev, clonar(E), ctx(1)));
  const antes = JSON.stringify(reg.leer());
  assert.equal(reg.anotar([], clonar(E), ctx(1)), null);
  assert.equal(JSON.stringify(reg.leer()), antes);
});

test('si se pierden avisos, el registro lo dice y se corrige con lo que se veía; no repite el aviso', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  let k = 0, perdida = false;
  partida({}, 31, (ev, E) => {
    k++;
    if (k === 8 && !perdida) { perdida = true; return; } // se pierde esta tanda
    reg.anotar(ev, clonar(E), ctx(0));
  }, 60);
  const L = reg.leer(), av = L.recs.filter(r => r.kind === 'aviso');
  assert.equal(av.length, 1, 'un solo aviso');
  assert.match(av[0].text, /faltan jugadas/);
  assert.equal(L.incompleto, true); assert.equal(L.parcial, false);
});

test('sin registro previo, se empieza a registrar a mitad de la partida y queda dicho', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  let k = 0;
  const E = partida({}, 41, (ev, E) => { k++; if (k >= 9) reg.anotar(ev, clonar(E), ctx(1)); }, 40);
  const L = reg.leer();
  assert.equal(L.parcial, true); assert.equal(L.incompleto, true);
  assert.match(L.recs[0].text, /^REGISTRO PARCIAL · AMIGOS/);
  assert.ok(L.recs.some(r => r.kind === 'aviso' && /empezó a registrar a mitad de la partida/.test(r.text)));
  assert.ok(jugadas(L).length >= 1, 'las siguientes jugadas sí quedan');
  assert.equal(L.recs.filter(r => r.kind === 'aviso' && /faltan jugadas/.test(r.text)).length, 0, 'tras empezar a mitad, lo siguiente cuadra');
  assert.ok(E.turn === 0 || E.turn === 1);
});

test('si salir de la partida es lo primero que se anota, el registro es parcial y no inventa marcador ni ciclo', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const L = reg.anotar([{ tipo: 'fin', ganador: 0, motivo: 'abandono', puntos: [12, 8] }], null, ctx(1));
  assert.equal(L.parcial, true); assert.equal(L.estado, 'fin'); assert.deepEqual(L.marc, [12, 8]);
  const av = L.recs.find(r => r.kind === 'aviso');
  assert.equal(av.text, 'AVISO: este dispositivo empezó a registrar a mitad de la partida: lo anterior no está en este registro.');
  assert.match(L.recs.find(r => r.kind === 'result').text, /GANADOR: Ana\nMARCADOR FINAL: 12 – 8\nMOTIVO: porque Beto salió de la partida/);
});

test('un registro abierto de hace más de 12 horas no se continúa con una partida que llega a mitad', () => {
  const t = reloj(), almacen = almacenFalso(), reg = Registro.crear({ almacen, reloj: t });
  let k = 0, id = null;
  partida({}, 51, (ev, E) => { k++; if (k <= 5) { const L = reg.anotar(ev, clonar(E), ctx(0)); id = L.id; } }, 20);
  t.avanza(13 * 3600 * 1000);
  const rnd = semilla(52), E = nueva({ rnd }); const ini = E.eventosIniciales; delete E.eventosIniciales;
  const r = jugar(E, E.turn, E.hands[E.turn][0].id, undefined, rnd);
  const L = reg.anotar(r.eventos, clonar(E), ctx(0));
  assert.notEqual(L.id, id); assert.equal(L.parcial, true);
});

test('salir de la partida: la salida se anota como abandono y gana el otro', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  let ultimo = null;
  partida({}, 61, (ev, E) => { ultimo = E; reg.anotar(ev, clonar(E), ctx(0)); }, 12);
  assert.equal(reg.leer().estado, 'jugando');
  const L = reg.anotar([{ tipo: 'fin', ganador: 1, motivo: 'abandono', puntos: ultimo.score.slice() }], null, ctx(0));
  assert.equal(L.estado, 'fin'); assert.equal(L.ganador, 1); assert.equal(L.motivo, 'abandono');
  const r = L.recs.find(x => x.kind === 'result');
  assert.match(r.text, /GANADOR: Beto\nMARCADOR FINAL: \d+ – \d+\nMOTIVO: porque Ana salió de la partida\nFecha y hora de finalización: /);
});

test('barajas descartadas: cada línea dice qué se encontró y que la bandera estaba en 0', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const E = nueva({ rnd: semilla(7), dealer: 0 }); const ini = E.eventosIniciales.filter(e => e.tipo === 'reparto'); delete E.eventosIniciales;
  const rebarajas = [
    { tipo: 'rebaraja', ciclo: 1, ronda: [true, false], cuatro: false, coincidencias: false },
    { tipo: 'rebaraja', ciclo: 1, ronda: [false, true], cuatro: true, coincidencias: false },
    { tipo: 'rebaraja', ciclo: 1, ronda: [true, true], cuatro: true, coincidencias: true },
    { tipo: 'rebaraja', ciclo: 1, ronda: [false, false], cuatro: false, coincidencias: true }];
  const L = reg.anotar(rebarajas.concat(ini), clonar(E), ctx(0));
  const bj = L.recs.filter(r => r.kind === 'baraja').map(r => r.text);
  assert.deepEqual(bj, [
    'BARAJADO: hubo ronda de Ana (3 cartas del mismo valor en una mano de 5). Su bandera estaba en 0 (no había hecho barajar en esta tanda), así que se descartó esa baraja y se barajó de nuevo. La bandera pasa a 1: si vuelve a salir en esta tanda, se deja pasar.',
    'BARAJADO: hubo ronda de Beto (3 cartas del mismo valor en una mano de 5) y cuatro iguales en una mano (4 cartas del mismo valor en una mano; quien las recibe gana la partida). Sus banderas estaban en 0 (no habían hecho barajar en esta tanda), así que se descartó esa baraja y se barajó de nuevo. Esas banderas pasan a 1: si vuelven a salir en esta tanda, se dejan pasar.',
    'BARAJADO: hubo ronda de Ana (3 cartas del mismo valor en una mano de 5), ronda de Beto (3 cartas del mismo valor en una mano de 5), cuatro iguales en una mano (4 cartas del mismo valor en una mano; quien las recibe gana la partida) y coincidencias entre los dos jugadores (4 o 5 cartas de una mano tienen el mismo valor que cartas de la mano del rival, en la misma sección). Sus banderas estaban en 0 (no habían hecho barajar en esta tanda), así que se descartó esa baraja y se barajó de nuevo. Esas banderas pasan a 1: si vuelven a salir en esta tanda, se dejan pasar.',
    'BARAJADO: hubo coincidencias entre los dos jugadores (4 o 5 cartas de una mano tienen el mismo valor que cartas de la mano del rival, en la misma sección). Su bandera estaba en 0 (no había hecho barajar en esta tanda), así que se descartó esa baraja y se barajó de nuevo. La bandera pasa a 1: si vuelve a salir en esta tanda, se deja pasar.']);
  const orden = L.recs.map(r => r.kind);
  assert.deepEqual(orden.slice(0, 8), ['header', 'cycle-marker', 'baraja', 'baraja', 'baraja', 'baraja', 'section', 'mano'], 'el ciclo, las barajas y la sección van en el mismo orden que en Solo');
});

test('si los dos jugadores se llaman igual, se distinguen por su lugar', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  partida({}, 71, (ev, E) => reg.anotar(ev, clonar(E), { yo: 0, codigo: 'XYZ', nombres: ['Pepe', 'Pepe'] }), 6);
  const L = reg.leer(); assert.deepEqual(L.nombres, ['Pepe (1)', 'Pepe (2)']);
  assert.match(texto(L), /Jugadores: Pepe \(1\) y Pepe \(2\)/);
});

test('el registro nunca rompe el juego: sin almacenamiento, con el almacenamiento lleno o con avisos raros', () => {
  const lleno = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => { } };
  [null, lleno].forEach(almacen => {
    const reg = Registro.crear({ almacen, reloj: reloj() });
    assert.doesNotThrow(() => partida({}, 81, (ev, E) => reg.anotar(ev, clonar(E), ctx(0)), 10));
    assert.equal(reg.leer(), null);
  });
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  assert.equal(reg.anotar(undefined, null, ctx(0)), null);
  assert.equal(reg.anotar([], null, { yo: 5 }), null);
  assert.equal(reg.anotar([], null, null), null);
});

test('un registro guardado con otra forma se ignora', () => {
  const almacen = almacenFalso(); almacen.setItem(Registro.CLAVE, '{"v":9}');
  assert.equal(Registro.crear({ almacen }).leer(), null);
  almacen.setItem(Registro.CLAVE, 'no es json'); assert.equal(Registro.crear({ almacen }).leer(), null);
});
test('V2.59: registro de una partida de 4 jugadores (marcador por pareja, solo la mano propia)', () => {
  const Reglas = require('../reglas.js'), Registro = require('../registro.js');
  const mem = {}; const almacen = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const R = Registro.crear({ almacen, reloj: () => 1700000000000 });
  const E = Reglas.nueva({ rnd: Reglas.semilla(21), jugadores: 4, dealer: 0 }), elige = Reglas.semilla(4);
  const ctx = { yo: 1, codigo: 'ABC', n: 4, nombres: ['Ana', 'Beto', 'Carla', 'Dani'] };
  let L = R.anotar(E.eventosIniciales, JSON.parse(JSON.stringify(E)), ctx);
  const propia = E.hands[1].map(c => c.rank + c.suit).join(' ');
  while (E.estado === 'jugando') {
    const p = E.turn, c = E.hands[p][0], n = Reglas.opciones(E, p, c.id).length;
    const r = Reglas.jugar(E, p, c.id, n > 1 ? 0 : undefined, elige);
    L = R.anotar(r.eventos, JSON.parse(JSON.stringify(E)), ctx);
  }
  assert.equal(L.n, 4); assert.equal(L.estado, 'fin'); assert.equal(L.incompleto, false);
  assert.deepEqual(L.marc, E.score);
  assert.match(L.recs[0].text, /Parejas: Ana y Carla contra Beto y Dani/);
  const mano = L.recs.find(x => x.kind === 'mano'); assert.match(mano.text, /MANO DE BETO/);
  assert.equal(mano.text.split('MANO DE BETO: ')[1], propia); // solo la mano propia, nunca la de los demás
  assert.match(L.recs.at(-1).text, /GANADORES: (Ana y Carla|Beto y Dani)/);
});

test('V2.69: lo que se dejó pasar con la bandera en 1 se anota al cerrar la tanda, en esa tanda, explicado', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const E = nueva({ rnd: semilla(7), dealer: 0 }); const ini = E.eventosIniciales.filter(e => e.tipo === 'reparto'); delete E.eventosIniciales;
  const L = reg.anotar(ini.concat([{ tipo: 'paso', ciclo: 1, ronda: [false, true], cuatro: false, coincidencias: false }]), clonar(E), ctx(0));
  const bj = L.recs.filter(r => r.kind === 'baraja');
  assert.equal(bj.length, 1); assert.equal(bj[0].cycle, 1);
  assert.equal(bj[0].text, 'SE DEJÓ PASAR: las cartas servidas en esta tanda traían ronda de Beto (3 cartas del mismo valor en una mano de 5). Su bandera estaba en 1 (ya había hecho barajar una vez en esta tanda), así que esta vez no se barajó de nuevo y la bandera vuelve a 0.');
});

test('V2.69: la línea 50-50 explica la regla y el resultado', () => {
  const reg = Registro.crear({ almacen: almacenFalso(), reloj: reloj() });
  const E = nueva({ rnd: semilla(7), dealer: 0 }); const ini = E.eventosIniciales.filter(e => e.tipo === 'reparto'); delete E.eventosIniciales;
  const L = reg.anotar([{ tipo: 'cincuenta', ciclo: 1, si: true, cambio: true }].concat(ini), clonar(E), ctx(0));
  const t = L.recs.find(r => r.kind === 'baraja').text;
  assert.match(t, /^50-50: en la sección 1 \(las primeras 5 cartas de cada uno\) las dos manos compartían 3 valores\. Cuando pasa eso, se sortea al 50 % /);
  assert.match(t, /El sorteo dijo sí: se cambió una carta .* de las secciones 2 a 4; ahora comparten 2 valores/);
});
