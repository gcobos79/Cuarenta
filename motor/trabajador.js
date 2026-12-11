// CUARENTA · Don Barajón — trabajador de los niveles 5 «Iluminado» y 6 «Mítico» (V2.75).
// Corre el motor aparte, para que pensar (hasta ~1,2 s por jugada) no trabe la pantalla.
// Mensaje: { id, nivel: 5|6, tiempoMs, rule38, falta4, V }  →  respuesta: { id, c, o } o { id, error }.
// V es la vista pública que arma index.html: de la mano del jugador solo va el TAMAÑO, sin el mazo ni el valor de su ronda.
'use strict';
const VER = self.location.search || '';
let bot = null, clave = '';
importScripts('reglas.js' + VER);

async function preparar(m) {
  const k = m.nivel === 5 ? `5|${!!m.rule38}|${!!m.falta4}|${m.tiempoMs}` : `6|${m.tiempoMs}`; // Mítico guarda lo que aprende del jugador: se crea una sola vez
  if (bot && k === clave) return;
  if (m.nivel === 5) {
    if (!self.DonIluminado) importScripts('iluminado-motor.js' + VER, 'iluminado.js' + VER);
    bot = DonIluminado.crear(CuarentaReglas, { tiempoMs: m.tiempoMs, rule38: !!m.rule38, falta4: !!m.falta4 });
  } else {
    if (!self.DonMitico) {
      const leer = async u => { const r = await fetch(u + VER); if (!r.ok) throw new Error('sin ' + u); return r.json(); };
      self.DonMiticoRed = await leer('mitico-red.json');
      self.DonMiticoPol = await leer('mitico-pol.json');
      importScripts('mitico-rasgos.js' + VER, 'mitico.js' + VER);
    }
    if (!bot || !clave.startsWith('6|')) bot = DonMitico.crear(CuarentaReglas, { tiempoMs: m.tiempoMs });
  }
  clave = k;
}

let cola = Promise.resolve();
self.onmessage = e => {
  const m = e.data;
  cola = cola.then(async () => {
    try {
      await preparar(m);
      const p = bot.elegir(m.V);
      self.postMessage({ id: m.id, c: p && p.c, o: p && p.o });
    } catch (err) {
      self.postMessage({ id: m.id, error: String(err && err.message || err) });
    }
  });
};
