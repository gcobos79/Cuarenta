/* CUARENTA · Amigos — registro de la última partida en línea (V2.55).
   En este dispositivo se guarda solo la ÚLTIMA partida en línea (la nueva reemplaza a la anterior): jugadas en orden (carta, capturas, caída,
   limpia, puntos y marcador), rondas, «38 que no juegan», «4 de falta», conteo de cada ciclo, barajas descartadas («bandera en 0») y resultado.
   Cada jugador guarda SU mano de cada sección; las cartas del otro jugador aparecen solo cuando las juega. Nunca se lee la mano oculta del otro
   jugador ni la baraja: solo los avisos públicos de cada jugada, la mesa, el marcador y snap.hands[yo]. Nada se envía a Supabase.
   Los registros tienen la misma forma que los de Solo ({kind, cycle, section, text}); Solo los lee del mismo origen (localStorage) y los muestra en
   HISTÓRICOS → REGISTRO a quien lleva « » en el nombre (o la clave de dueño). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Registro = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const CLAVE = 'donBarajonAmigosUltimaV1', VIEJA = 12 * 3600 * 1000; // un registro abierto sin cambios en 12 horas ya no es de la partida que llega
  const FUENTE38 = { limpia: 'la limpia', ronda: 'la ronda', bono: 'el bono de la ronda', conteo: 'el conteo de cartas', falta: 'los 4 de falta' };
  const MOTIVO = { '40': 'al llegar a 40 puntos', cuatro: 'por cuatro cartas iguales', caida38: 'con una caída estando en 38' };
  const carta = c => c.rank + c.suit;
  const ordenIds = a => a.map(c => c.id).sort().join(',');
  const fechaTxt = ms => { try { return new Date(ms).toLocaleString('es-419'); } catch (e) { return String(ms); } };
  const marc = m => m[0] + '–' + m[1];

  function crear(op) {
    op = op || {};
    const almacen = op.almacen || null, reloj = op.reloj || Date.now;
    function leer() { try { const o = JSON.parse(almacen.getItem(CLAVE) || 'null'); return o && o.v === 1 && Array.isArray(o.recs) ? o : null; } catch (e) { return null; } }
    function guardar(L) { try { almacen.setItem(CLAVE, JSON.stringify(L)); return true; } catch (e) { return false; } }
    function borrar() { try { almacen.removeItem(CLAVE); } catch (e) { } }

    function nombresDe(ctx) { // sin repetir: si los dos jugadores se llaman igual, se distinguen por su lugar
      if (ctx.n === 4) { // V2.59: partida de 4 (asientos 0 y 2 contra 1 y 3)
        const v = [0, 1, 2, 3].map(i => String((ctx.nombres || [])[i] || '').trim() || 'Jugador ' + (i + 1));
        return v.map((x, i) => (v.filter(y => y === x).length > 1 ? x + ' (' + (i + 1) + ')' : x));
      }
      let a = String((ctx.nombres || [])[0] || '').trim() || 'Jugador 1', b = String((ctx.nombres || [])[1] || '').trim() || 'Jugador 2';
      if (a === b) { a += ' (1)'; b += ' (2)'; }
      return [a, b];
    }
    function nuevo(ctx, snap, ahora, parcial) {
      const nombres = nombresDe(ctx), opts = (snap && snap.opts) || {};
      const L = {
        v: 1, id: ahora.toString(36) + '-' + String(ctx.codigo || ''), codigo: ctx.codigo || '', yo: ctx.yo, nombres, opts: { rule38: !!opts.rule38, falta4: !!opts.falta4 },
        inicio: ahora, ult: ahora, fin: null, estado: 'jugando', ganador: null, motivo: '', parcial: !!parcial, incompleto: !!parcial,
        marc: [0, 0], cic: 1, sec: 1, turno: 0, mesa: [], lev: [0, 0], pend: [], recs: []
      };
      if (ctx.n === 4) L.n = 4;
      const reglas = `Reglas: «38 que no juegan»: ${L.opts.rule38 ? 'activada' : 'desactivada'} · «4 de falta»: ${L.opts.falta4 ? 'activada' : 'desactivada'}`;
      const quien = ctx.n === 4 ? `Parejas: ${nombres[0]} y ${nombres[2]} contra ${nombres[1]} y ${nombres[3]}\nRegistro de ${nombres[ctx.yo]}: sus cartas y las que juegan los demás.`
        : `Jugadores: ${nombres[0]} y ${nombres[1]}\nRegistro de ${nombres[ctx.yo]}: sus cartas y las que juega el otro jugador.`;
      L.recs.push({ kind: 'header', text: `${parcial ? 'REGISTRO PARCIAL' : 'NUEVO JUEGO'} · AMIGOS\n${quien}\n${reglas}${L.codigo ? '\nSala: ' + L.codigo : ''}\nFecha y hora de inicio: ${fechaTxt(ahora)}` });
      return L;
    }
    // el marcador, la mesa y el ciclo de lo que se ve en pantalla (todo público); se usan para detectar avisos que no llegaron
    function sincroniza(L, snap) {
      if (!snap) return;
      if (Array.isArray(snap.score)) L.marc = [snap.score[0] | 0, snap.score[1] | 0];
      if (snap.cycle) L.cic = snap.cycle;
      if (snap.section) L.sec = snap.section;
      if (Array.isArray(snap.table)) L.mesa = snap.table.map(c => ({ id: c.id, t: carta(c) }));
      L.lev = null; // las cartas levantadas de este ciclo ya no se conocen hasta el siguiente ciclo
    }
    function aviso(L, texto) { L.incompleto = true; L.recs.push({ kind: 'aviso', cycle: L.cic, section: L.sec, text: texto }); }

    function aplicar(L, eventos, snap, ctx, ahora) {
      const nom = p => L.nombres[p] || ('Jugador ' + (p + 1));
      const linea = () => `TANDA ${L.cic} · SECCIÓN ${L.sec}`;
      const sumaMarc = (p, n) => { if (p === 0 || p === 1) L.marc[p] += n | 0; };
      // V2.59: con 4, marcador y cartas levantadas van por pareja; los avisos traen «equipo»
      const cuatro = L.n === 4, eq = e => (e.equipo === 0 || e.equipo === 1 ? e.equipo : (cuatro ? e.jugador % 2 : e.jugador));
      const nomEq = t => (cuatro ? `${nom(t)} y ${nom(t + 2)}` : nom(t)), quienDe = e => (e.equipo === 0 || e.equipo === 1 ? nomEq(e.equipo) : nom(e.jugador));
      const mov = (texto, extra) => L.recs.push(Object.assign({ kind: 'move', cycle: L.cic, section: L.sec, text: texto }, extra || {}));
      const conMarcador = (antes, texto) => `${texto}\nMARCADOR ANTES: ${marc(antes)} · MARCADOR DESPUÉS: ${marc(L.marc)}`;
      let hueco = false; // un conteo que no cuadra con lo levantado: faltan jugadas
      eventos.forEach((e, i) => {
        if (!e || typeof e !== 'object') return;
        switch (e.tipo) {
          case 'rebaraja': case 'paso': { // V2.69: cada línea explica el evento y qué hizo su bandera; «paso» llega al cerrar la tanda
            const l = [];
            (e.ronda || []).forEach((x, p) => { if (x) l.push('ronda de ' + nom(p) + ' (3 cartas del mismo valor en una mano de 5)'); });
            if (e.cuatro) l.push('cuatro iguales en una mano (4 cartas del mismo valor en una mano; quien las recibe gana la partida)');
            if (e.coincidencias) l.push(cuatro ? 'coincidencias entre dos jugadores rivales (4 o 5 cartas de una mano tienen el mismo valor que cartas de la mano de un rival vecino, en la misma sección)'
              : 'coincidencias entre los dos jugadores (4 o 5 cartas de una mano tienen el mismo valor que cartas de la mano del rival, en la misma sección)');
            if (!l.length) break;
            const lista = l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0], uno = l.length === 1;
            if (e.tipo === 'rebaraja') L.pend.push('BARAJADO: hubo ' + lista + '. ' + (uno ? 'Su bandera estaba en 0 (no había hecho barajar en esta tanda), así que' : 'Sus banderas estaban en 0 (no habían hecho barajar en esta tanda), así que')
              + ' se descartó esa baraja y se barajó de nuevo. ' + (uno ? 'La bandera pasa a 1: si vuelve a salir en esta tanda, se deja pasar.' : 'Esas banderas pasan a 1: si vuelven a salir en esta tanda, se dejan pasar.'));
            else L.recs.push({ kind: 'baraja', cycle: e.ciclo || L.cic, text: 'SE DEJÓ PASAR: las cartas servidas en esta tanda traían ' + lista + '. ' + (uno ? 'Su bandera estaba en 1 (ya había hecho barajar una vez en esta tanda), así que esta vez no se barajó de nuevo y la bandera vuelve a 0.' : 'Sus banderas estaban en 1 (ya habían hecho barajar una vez en esta tanda), así que esta vez no se barajó de nuevo y vuelven a 0.') });
            break;
          }
          case 'cincuenta': { // V2.58: regla 50-50 · V2.69: explicada
            L.pend.push('50-50: en la sección 1 (las primeras 5 cartas de cada uno) ' + (cuatro ? 'dos jugadores rivales vecinos compartían' : 'las dos manos compartían') + ' 3 valores. Cuando pasa eso, se sortea al 50 % si se cambia una carta para que compartan solo 2. '
              + (e.si ? (e.cambio ? 'El sorteo dijo sí: se cambió una carta de una de las manos por otra ' + (cuatro ? 'de la sección 2' : 'de las secciones 2 a 4') + '; ahora comparten 2 valores, y el cambio no creó rondas, cuatro iguales ni coincidencias nuevas.'
                : 'El sorteo dijo sí, pero ningún cambio dejaba 2 valores sin crear rondas, cuatro iguales o coincidencias nuevas, así que no se cambió nada.') : 'El sorteo dijo no: no se cambió nada y siguen compartiendo 3 valores.'));
            break;
          }
          case 'reparto': {
            L.cic = e.ciclo; L.sec = e.seccion;
            if (e.seccion === 1) {
              L.mesa = []; L.lev = [0, 0]; // cada ciclo empieza con la mesa vacía y sin cartas levantadas
              L.recs.push({ kind: 'cycle-marker', cycle: e.ciclo, text: 'TANDA ' + e.ciclo });
              L.pend.splice(0).forEach(t => L.recs.push({ kind: 'baraja', cycle: e.ciclo, text: t }));
            }
            L.recs.push({ kind: 'section', cycle: e.ciclo, section: e.seccion, text: 'SECCIÓN ' + e.seccion });
            const mano = snap && snap.hands && snap.hands[ctx.yo]; // única mano que se lee: la de quien guarda este registro
            let t = `Reparte: ${nom(e.repartidor)} · Comienza: ${nom(e.comienza)}`;
            if (Array.isArray(mano) && mano.length === 5) t += `\nMANO DE ${nom(ctx.yo).toLocaleUpperCase('es')}: ${mano.map(carta).join(' ')}`;
            L.recs.push({ kind: 'mano', cycle: e.ciclo, section: e.seccion, text: t });
            break;
          }
          case 'jugada': {
            const antes = L.marc.slice(), c = e.carta, tomadas = e.captura || [], pts = e.puntos | 0;
            L.turno++; sumaMarc(eq(e), pts);
            if (tomadas.length) { const ids = tomadas.map(x => x.id); L.mesa = L.mesa.filter(x => ids.indexOf(x.id) < 0); } else L.mesa.push({ id: c.id, t: carta(c) });
            if (L.lev && tomadas.length) L.lev[eq(e)] += tomadas.length + 1;
            const limpiaPts = e.limpia ? Math.max(0, pts - (e.caida ? 2 : 0)) : 0;
            const mesa = L.mesa.length ? `Cartas que quedan en la mesa: ${L.mesa.map(x => x.t).join(', ')}.` : 'La mesa queda vacía.';
            const total = (L.lev && tomadas.length) ? `\nTotal levantado${cuatro ? ' por ' + nomEq(eq(e)) : ''}: ${L.lev[eq(e)]}.` : '';
            mov(`TANDA ${L.cic} · SECCIÓN ${L.sec} · TURNO ${L.turno}\nJUGADOR: ${nom(e.jugador)}\nCARTA JUGADA: ${carta(c)}\nCARTAS CAPTURADAS: ${tomadas.length ? tomadas.map(carta).join(', ') : 'ninguna'}\nCANTIDAD LEVANTADA: ${tomadas.length ? tomadas.length + 1 : 0}\nCAÍDA: ${e.caida ? 'SÍ (+2)' : 'NO'} · LIMPIA: ${e.limpia ? (limpiaPts ? 'SÍ (+2)' : 'SÍ (sin puntos: 38 que no juegan)') : 'NO'}\nPUNTOS DE LA JUGADA: ${pts}\nMARCADOR ANTES: ${marc(antes)} · MARCADOR DESPUÉS: ${marc(L.marc)}\n${mesa}${total}`,
              { p: e.jugador, c: c.id, t: tomadas.map(x => x.id), ca: !!e.caida, li: !!e.limpia, pt: pts, sc: L.marc.slice() });
            break;
          }
          case 'ronda': {
            const antes = L.marc.slice(); sumaMarc(eq(e), e.puntos);
            mov(conMarcador(antes, `${linea()}\n${nom(e.jugador)} CONFIRMA RONDA de ${e.valor}: +${e.puntos | 0} puntos`));
            break;
          }
          case 'bonoRonda': {
            const antes = L.marc.slice(); sumaMarc(eq(e), e.puntos);
            mov(conMarcador(antes, cuatro ? `${linea()}\nCAÍDA SOBRE LA RONDA de ${nom(e.dueno)}: ${nom(e.jugador)} gana el bono de +${e.puntos | 0} puntos para ${nomEq(e.equipo)}`
              : `${linea()}\nCAÍDA SOBRE LA RONDA de ${nom(1 - e.jugador)}: ${nom(e.jugador)} gana el bono de +${e.puntos | 0} puntos`));
            break;
          }
          case 'falta4': {
            const antes = L.marc.slice(); sumaMarc(eq(e), e.puntos);
            if (cuatro) { mov(conMarcador(antes, `TANDA ${L.cic} · SECCIÓN 1\n4 DE FALTA\n${nomEq(e.equipo)} cobran ${e.puntos | 0} puntos porque ${nomEq(1 - e.equipo)} (reparte ${nom(e.repartidor)}) no levantaron ninguna carta en la primera mano.`)); break; }
            mov(conMarcador(antes, `TANDA ${L.cic} · SECCIÓN 1\n4 DE FALTA\n${nom(e.jugador)} cobra ${e.puntos | 0} puntos porque ${nom(e.repartidor)} no levantó ninguna carta en la primera mano.`));
            break;
          }
          case 'llega38':
            mov(`${linea()}\n38 QUE NO JUEGAN\n${quienDe(e)} ${cuatro ? 'llegaron' : 'llegó'} a 38: ahora solo una caída le da la victoria.`);
            break;
          case 'bloqueo38': {
            const src = FUENTE38[e.por] || 'los puntos';
            mov(`${linea()}\n38 QUE NO JUEGAN\n${quienDe(e)} ${cuatro ? 'tienen' : 'tiene'} 38: ${src} no ${/^los /.test(src) ? 'suman' : 'suma'} ${e.puntos | 0} puntos. Necesita una caída para ganar.`);
            break;
          }
          case 'conteo': {
            const antes = L.marc.slice(), pts = [e.puntos[0] | 0, e.puntos[1] | 0];
            eventos.slice(i + 1).forEach(x => { if (x && x.tipo === 'bloqueo38' && x.por === 'conteo') { const t = eq(x); if (t === 0 || t === 1) pts[t] = 0; } }); // con 38 el conteo no suma
            sumaMarc(0, pts[0]); sumaMarc(1, pts[1]);
            if (L.lev && (L.lev[0] !== e.capturadas[0] || L.lev[1] !== e.capturadas[1])) hueco = true;
            L.recs.push({ kind: 'cycle', cycle: L.cic, section: 4, text: conMarcador(antes, `TANDA ${L.cic} · CIERRE DE LA TANDA\nCartas capturadas: ${nomEq(0)} ${e.capturadas[0]} · ${nomEq(1)} ${e.capturadas[1]}\nConteo: ${nomEq(0)} ${pts[0]} puntos · ${nomEq(1)} ${pts[1]} puntos`) });
            break;
          }
          case 'fin': {
            if (Array.isArray(e.puntos)) L.marc = [e.puntos[0] | 0, e.puntos[1] | 0];
            const g = e.ganador === 0 || e.ganador === 1 ? e.ganador : null;
            const motivo = e.motivo === 'abandono' ? (g === null ? 'la partida se interrumpió' : (cuatro ? `porque un jugador de ${nomEq(1 - g)} salió de la partida` : `porque ${nom(1 - g)} salió de la partida`)) : (MOTIVO[e.motivo] || '');
            L.estado = 'fin'; L.ganador = g; L.motivo = e.motivo || ''; L.fin = ahora;
            L.recs.push({ kind: 'result', text: `${cuatro ? 'GANADORES' : 'GANADOR'}: ${g === null ? '—' : nomEq(g)}\nMARCADOR FINAL: ${L.marc[0]} – ${L.marc[1]}${motivo ? '\nMOTIVO: ' + motivo : ''}\nFecha y hora de finalización: ${fechaTxt(ahora)}` });
            break;
          }
          default: break; // rondaConfirmada y ciclo no añaden nada que no esté ya en las demás líneas
        }
      });
      // lo que se ve en pantalla (público) debe coincidir con lo anotado; si no, faltan jugadas por no haber recibido todos los avisos
      if (snap && L.estado !== 'fin') {
        const mesaSnap = Array.isArray(snap.table) ? ordenIds(snap.table) : null;
        if (hueco || (Array.isArray(snap.score) && (snap.score[0] !== L.marc[0] || snap.score[1] !== L.marc[1])) || (snap.cycle && snap.cycle !== L.cic) || (snap.section && snap.section !== L.sec) || (mesaSnap !== null && mesaSnap !== ordenIds(L.mesa))) {
          aviso(L, 'AVISO: a este registro le faltan jugadas: este dispositivo no recibió todos los avisos de la partida (por ejemplo, por perder la conexión). El marcador y la mesa se corrigieron con lo que se veía en pantalla.');
          sincroniza(L, snap);
        }
      } else if (snap && L.estado === 'fin' && Array.isArray(snap.score) && (snap.score[0] !== L.marc[0] || snap.score[1] !== L.marc[1])) {
        aviso(L, 'AVISO: a este registro le faltan jugadas: el marcador final no coincide con lo anotado.');
      }
    }

    // anotar(eventos, snap, ctx): una llamada por cada tanda de avisos de la partida. ctx = { yo, codigo, nombres: [a, b] }.
    // snap es el estado ya actualizado; solo se leen de él lo público y snap.hands[yo]. Con snap = null (el que sale de la partida) no se compara nada.
    function anotar(eventos, snap, ctx) {
      eventos = Array.isArray(eventos) ? eventos : [];
      if (!ctx || !Number.isInteger(ctx.yo) || ctx.yo < 0 || ctx.yo >= (ctx.n === 4 ? 4 : 2)) return null;
      const ahora = reloj();
      let L = leer();
      const inicia = eventos.some(e => e && e.tipo === 'reparto' && e.ciclo === 1 && e.seccion === 1);
      const abierta = !!L && L.estado === 'jugando' && L.codigo === (ctx.codigo || '') && L.yo === ctx.yo && ahora - L.ult < VIEJA;
      if (inicia) L = nuevo(ctx, snap, ahora, false);
      else if (!abierta) {
        if (!eventos.length || (snap && snap.estado === 'fin' && !eventos.some(e => e && e.tipo === 'fin'))) return null; // nada que registrar (o una partida que ya terminó)
        L = nuevo(ctx, snap, ahora, true); // se empezó a registrar a mitad de la partida
        sincroniza(L, snap);
        L.recs.push({ kind: 'aviso', cycle: L.cic, section: L.sec, text: `AVISO: este dispositivo empezó a registrar a mitad de la partida${snap ? ` (marcador ${marc(L.marc)}, tanda ${L.cic}, sección ${L.sec})` : ''}: lo anterior no está en este registro.` });
        const fin = eventos.find(e => e && e.tipo === 'fin');
        if (fin) aplicar(L, [fin], null, ctx, ahora); // si esa tanda terminó la partida, se anota el resultado
        L.ult = ahora; guardar(L); return L;
      }
      aplicar(L, eventos, snap, ctx, ahora);
      L.ult = ahora; guardar(L);
      return L;
    }
    return { anotar, leer, borrar, CLAVE };
  }
  return { crear, CLAVE };
});
