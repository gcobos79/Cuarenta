/* CUARENTA · Don Barajón — idioma del juego (V2.80). Español (el original) o inglés.
   Lo usan Solo (index.html) y Amigos (amigos/index.html). Las traducciones están en idioma/en.js (window.IDIOMA_EN).
   Cómo funciona:
   - El juego se sigue escribiendo en español. Con el inglés elegido, cada texto que aparece en la pantalla se cambia por su
     traducción (diccionario exacto, reglas con números y nombres, y por partes: líneas y oraciones). Si un texto no tiene
     traducción, se queda en español (nunca se rompe nada).
   - Las frases de Don pasan por IDIOMA.t() antes de decirse y suenan con las grabaciones en inglés (audio/en/<huella>.mp3).
   - El idioma se guarda en este dispositivo (llave cuarentaIdiomaV1). Al jugador nuevo se le pregunta la primera vez;
     quien ya jugaba sigue en español sin que se le pregunte. Se cambia en Configuración › Preferencias (Solo) o en el pie (Amigos).
   - Volver al español restaura los textos originales que se cambiaron, sin recargar la página. */
(function (root) {
  'use strict';
  const KEY = 'cuarentaIdiomaV1';
  const leer = () => { try { const v = localStorage.getItem(KEY); return v === 'en' || v === 'es' ? v : null; } catch (e) { return null; } };
  // ¿Ya jugaba antes en este dispositivo? (cualquier dato guardado por el juego)
  function jugabaAntes() {
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || ''; if (/^(donBarajon|amigos|cuarenta)/i.test(k) && k !== KEY) return true; } } catch (e) { }
    return false;
  }
  let lang = leer();
  if (!lang && jugabaAntes()) { lang = 'es'; try { localStorage.setItem(KEY, 'es'); } catch (e) { } }
  const D = () => root.IDIOMA_EN || { exact: {}, rules: [] };

  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  let mapa = null;
  function exacto() {
    if (mapa) return mapa;
    mapa = new Map();
    const e = D().exact || {};
    for (const k in e) mapa.set(norm(k), e[k]);
    const don = D().don || {};
    for (const k in don) mapa.set(norm(k), don[k]);
    return mapa;
  }
  const memo = new Map();
  // Traduce un texto completo (sin los espacios de los lados). Devuelve null si no sabe.
  function trad(s, prof) {
    const k = norm(s);
    if (!k || !/[A-Za-zÁÉÍÓÚáéíóúÑñ¿¡]/.test(k)) return null;
    const m = exacto();
    if (m.has(k)) return m.get(k);
    if (memo.has(k)) return memo.get(k);
    let r = null;
    for (const [re, rep] of (D().rules || [])) {
      const x = re.exec(k);
      if (x) { r = typeof rep === 'function' ? rep(x, T) : k.replace(re, rep); break; }
    }
    if (r == null && (prof || 0) < 3) {
      // por partes: líneas, después oraciones, después «·»
      const partes = [[/\n/, '\n'], [/(?<=[.!?…:])\s+(?=[¡¿«A-ZÁÉÍÓÚÑ0-9🔁🔒⚠✓])/, ' '], [/\s+·\s+/, ' · ']];
      for (const [sep, j] of partes) {
        const p = String(s).trim().split(sep);
        if (p.length < 2) continue;
        let alguna = false;
        const q = p.map(x => { const t = trad(x, (prof || 0) + 1); if (t != null) { alguna = true; return t; } return norm(x); });
        if (alguna) { r = q.join(j); break; }
      }
    }
    if (memo.size > 3000) memo.clear();
    memo.set(k, r);
    return r;
  }
  // T(): traducción para usar dentro de las reglas (si no sabe, deja el texto)
  function T(s) { if (s == null) return s; const r = trad(s, 0); return r == null ? s : r; }
  // t(): lo que usa el juego. En español devuelve el mismo texto.
  function t(s) {
    if (lang !== 'en' || typeof s !== 'string') return s;
    const r = trad(s.includes('\n') ? s : s, 0);
    if (r == null) return s;
    const a = /^\s*/.exec(s)[0], b = /\s*$/.exec(s)[0];
    return a + r + b;
  }

  // ===== Traducción de la pantalla =====
  const ORIG = new WeakMap();   // nodo de texto → {es, en}
  const ORIGA = new WeakMap();  // elemento → {atributo: {es, en}}
  const ATRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const saltar = (el, atr) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const n = e.nodeName; if (n === 'SCRIPT' || n === 'STYLE' || (!atr && n === 'TEXTAREA') || e.hasAttribute('data-noi18n')) return true; } return false; };
  function textoNodo(n) {
    if (lang !== 'en') return;
    const v = n.nodeValue; if (!v || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]{2}/.test(v)) return;
    const o = ORIG.get(n); if (o && o.en === v) return; // ya traducido
    if (saltar(n.parentElement)) return;
    const r = t(v);
    if (r !== v) { ORIG.set(n, { es: v, en: r }); n.nodeValue = r; }
  }
  function atributos(el) {
    if (lang !== 'en' || el.nodeType !== 1) return;
    for (const a of ATRS) {
      if (!el.hasAttribute(a)) continue;
      const v = el.getAttribute(a); if (!v) continue;
      const o = ORIGA.get(el) || {}; if (o[a] && o[a].en === v) continue;
      if (saltar(el, true)) return;
      const r = t(v);
      if (r !== v) { o[a] = { es: v, en: r }; ORIGA.set(el, o); el.setAttribute(a, r); }
    }
  }
  function recorrer(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { textoNodo(raiz); return; }
    if (raiz.nodeType !== 1 && raiz.nodeType !== 9 && raiz.nodeType !== 11) return;
    if (raiz.nodeType === 1) { if (saltar(raiz, true)) return; atributos(raiz); }
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) textoNodo(n); else atributos(n); }
  }
  let obs = null;
  function observar() {
    if (obs || !document.body) return;
    obs = new MutationObserver(ms => {
      if (lang !== 'en') return;
      for (const m of ms) {
        if (m.type === 'characterData') textoNodo(m.target);
        else if (m.type === 'attributes') atributos(m.target);
        else m.addedNodes.forEach(recorrer);
      }
    });
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRS });
  }
  function restaurar() { // vuelve al español lo que se tradujo
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) {
      if (n.nodeType === 3) { const o = ORIG.get(n); if (o && n.nodeValue === o.en) n.nodeValue = o.es; ORIG.delete(n); }
      else { const o = ORIGA.get(n); if (o) { for (const a in o) if (n.getAttribute(a) === o[a].en) n.setAttribute(a, o[a].es); ORIGA.delete(n); } }
    }
  }
  const avisos = [];
  function aplicar() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'es';
    if (lang === 'en') { observar(); recorrer(document.body); } else restaurar();
  }
  function poner(l) {
    if (l !== 'en' && l !== 'es') return;
    const cambia = l !== lang; lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { }
    memo.clear();
    if (document.body) aplicar();
    if (cambia) avisos.forEach(f => { try { f(l); } catch (e) { } });
  }

  // ===== Pregunta de idioma (jugador nuevo) =====
  let respuesta = null;
  function preguntar() {
    if (respuesta) return respuesta;
    if (lang) return (respuesta = Promise.resolve(lang));
    respuesta = new Promise(res => {
      const montar = () => {
        const st = document.createElement('style');
        st.textContent = '#idiomaElige{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 35%,#1d5a3c,#0b2418 75%);font-family:inherit;padding:24px}'
          + '#idiomaElige .ie-c{width:min(340px,100%);text-align:center;color:#f3ead9;background:rgba(0,0,0,.28);border:1px solid rgba(246,212,141,.45);border-radius:18px;padding:26px 20px;box-shadow:0 10px 40px rgba(0,0,0,.5)}'
          + '#idiomaElige h2{margin:0 0 4px;font-size:22px;letter-spacing:.06em;color:#f6d48d}#idiomaElige p{margin:0 0 20px;opacity:.85;font-size:15px}'
          + '#idiomaElige button{display:block;width:100%;margin:12px 0 0;padding:15px 10px;font:700 18px/1 inherit;font-family:inherit;letter-spacing:.06em;border-radius:12px;border:1px solid #f6d48d;background:linear-gradient(#f6d48d,#c99a3b);color:#2a1a05;cursor:pointer}'
          + '#idiomaElige button.sec{background:transparent;color:#f6d48d}';
        const d = document.createElement('div'); d.id = 'idiomaElige'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('data-noi18n', '');
        const ingles = /^en/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '');
        d.innerHTML = '<div class="ie-c"><h2>CUARENTA</h2><p>Elige tu idioma · Choose your language</p>'
          + '<button type="button" data-l="es" class="' + (ingles ? 'sec' : '') + '">ESPAÑOL</button>'
          + '<button type="button" data-l="en" class="' + (ingles ? '' : 'sec') + '">ENGLISH</button></div>';
        d.addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b) return; d.remove(); st.remove(); poner(b.dataset.l); res(lang); });
        document.head.appendChild(st); document.body.appendChild(d);
      };
      if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
    });
    return respuesta;
  }

  const api = {
    get lang() { return lang; }, get en() { return lang === 'en'; },
    get pendiente() { return lang === null; },
    t, poner, preguntar, recorrer, alCambiar: f => avisos.push(f),
    // grabaciones en inglés (huellas en audio/en/index.js)
    audioEn: () => new Set(((root.DON_AUDIO_EN && root.DON_AUDIO_EN.ids) || '').split(',').filter(Boolean))
  };
  root.IDIOMA = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { if (lang) aplicar(); });
  else if (lang) aplicar();
})(typeof self !== 'undefined' ? self : this);
