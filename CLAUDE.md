# Cuarenta · Don Barajón — instrucciones para Claude

- **Este repositorio es el juego real** (se publica en https://gcobos79.github.io/Cuarenta/). Trabaja siempre aquí.
  No hay otras copias del juego: el artefacto viejo de claude.ai se borró. Si aparece una copia, no la edites;
  avisa y compara su `GAME_VERSION` con la de `index.html`.
  El repositorio CUARENTA-DON-BARAJON es otro: sus reglas (V1.01, Pull Requests) no se aplican aquí.
- **Si este chat no tiene el repo conectado, dilo en la primera respuesta.**
- **Solo** = `index.html` (un solo archivo). **Amigos** = `amigos/` (página aparte, con su `LEEME.txt` y pruebas en `amigos/pruebas`).
- **`FUNCIONES.md` tiene el detalle de cada función** (qué hace, nombres en el código, cómo se probó). Antes de tocar una parte,
  lee su sección (índice al final). Cuando se apruebe un cambio, actualiza su sección y, si hace falta, su línea del índice.

## Cómo trabajamos
- Todo el texto para el jugador se escribe en español y, desde V2.80, lleva su traducción al inglés en `idioma/fuente/` (luego `python3 idioma/fuente/construir.py`; ver «Idioma inglés» en `FUNCIONES.md`). Las respuestas también: cortas y directas (a una pregunta puntual, unas 50 palabras), sin rodeos.
- El dueño junta pedidos y opiniones. **Solo se implementa cuando dice «ejecuta»** y **solo se publica en `main` cuando dice «súbelo»** («ejecuta y súbelo» = las dos cosas).
- **Un solo número de versión para todo el juego** (desde V2.63; antes Solo iba en V1.03.x y Amigos en V2.x). Cada publicación, sea de Solo, de Amigos o de ambos, sube el último número (V2.63 → V2.64…) en los cuatro lugares: `GAME_VERSION` y `<title>` de `index.html`, `VERSION` de `amigos/mesa.js` y `<title>` de `amigos/index.html`. Antes de subir, trae `main` y comprueba que nadie haya usado ya ese número. Las menciones viejas (V1.03.x en notas, FUNCIONES.md y comentarios guardados) se dejan como están.
- Para publicar: rama `feature/...` desde `origin/main`; la versión sube también en el `<title>`; `git push origin HEAD:main` (avance directo) y sube también la rama;
  comprueba que GitHub Pages sirva la versión nueva y que los archivos publicados sean iguales a los del commit.
- Nada cambia cómo juega un nivel si no se pidió. Un pedido de interfaz sin «versión PC» es para el celular.
- Di con honestidad qué se probó (pruebas automáticas, revisión visual o manual) y aclara si no fue en un celular real o no se jugaron partidas completas.

## Privacidad y seguridad
- Don Barajón nunca ve las cartas ocultas del jugador. Nunca leas, registres, muestres ni filtres cartas ocultas del oponente para decidir ni para auditorías. Única excepción, pedida por el dueño: la ventana REPARTO DE LA TANDA (V1.03.166; solo con la clave desde V2.70).
- **Clave de dueño** = el nombre exacto entre « » (en el código solo está su huella, `OWNER_KEY_HASH`). Nunca uses ni pidas la clave real: en las pruebas
  se simula reemplazando `crypto.subtle` para que solo «Prueba» coincida. El nombre que se guarda o se muestra nunca lleva « ni ».
- El histórico es una herramienta del dueño: el jugador normal solo ve JUGADAS; con « » en el nombre se ve el histórico de ese dispositivo (menos la PARTIDA ACTUAL, VER REGISTRO y COPIAR, solo con la clave desde V2.70); con la clave, todo.
  No se añaden avisos de privacidad ni casillas como «Ocultar al administrador».
- Nada de secretos ni datos personales en el repositorio, y no se piden secretos.
- Las pruebas van sin red: servidor local, y todo lo externo bloqueado o respondido por un servidor falso. **Nunca se envían datos de prueba al Supabase real.**
  En el servidor real solo se hacen consultas de lectura, salvo una migración aprobada; los datos de un jugador se informan solo al dueño.

## Reglas del juego
- **Niveles:** Normal, Avanzado, Experto, Leyenda, Iluminado y Mítico (los dos últimos desde V2.75). Al empezar solo está abierto Normal. En cada nivel se ganan 3 cartas:
  bronce con 3★, plata con 4★ y oro con 5★ (desde Leyenda son cartas de Don Barajón). El As de Bronce de un nivel abre el
  siguiente. Todos los niveles, Leyenda incluida, dan y quitan estrellas. Con la clave de dueño todo está abierto.
  Terminar o dejar una partida cuenta como derrota solo si el jugador ya jugó al menos una carta (`jugadasJugador()`). El administrador (clave) siempre puede salir sin penalizar (V2.70).
- **Barajado justo «una sí, una no»** (`barajaJusta`, en `index.html` y `amigos/reglas.js`): antes de repartir se revisan las 4 repartidas; con su bandera
  en 0, una ronda, unas coincidencias o cuatro iguales hacen barajar de nuevo. El dueño decidió mantenerlo. Detalle y mediciones en `FUNCIONES.md`.
- **Nivel 3 (Experto) tiene fallas a propósito,** para que los jugadores le puedan ganar. No las «corrijas» ni propongas corregirlas; al evaluar una partida
  se pueden señalar, pero sin ofrecer arreglarlas. Solo se cambian si el dueño lo pide expresamente, y antes se mide con el simulador. Ejemplos en `FUNCIONES.md`.
- **Motor del Nivel 4:** `motor/nivel4.js` (explicado en `motor/LEEME.md`; historia y decisiones en `motor/CONTEXTO.md`). **Niveles 5 y 6:** `motor/iluminado.js` y `motor/mitico.js`, en un trabajador (`motor/trabajador.js`).
- **Antes de cambiar la dificultad** de un nivel, mídela con el simulador: `cd simulador && node torneo.js 4 3 1000 '{"muestrasFijas":24}'`.
  `motor/reglas.js` es una copia de las reglas de `index.html`: si cambian las reglas, actualiza las dos.

## Pruebas
- Amigos: `node --test amigos/pruebas/*.test.js`.
- Solo no tiene pruebas automáticas en el repo: se prueba con Playwright contra un servidor local (`python3 -m http.server`), iPhone 14 emulado, red bloqueada y la clave simulada.
- `index.html` es muy largo: busca y lee solo las partes que hacen falta.
- Capturas de pantalla: antes de tomarlas, cierra o quita el mensaje del día, PARA EMPEZAR y cualquier otro aviso o ventana que tape lo que se quiere mostrar.

## Índice de `FUNCIONES.md`
- **Partida:** Tanda, antes «ciclo» (V1.03.168) · Revancha (V1.03.161; estrella en juego V1.03.170; revanchas heredadas del nivel de abajo V2.74, todos los niveles menos Normal, `revanchaTope(nivel)`) · Baraja las cartas y ¿Con qué cartas juegas? (QUITADAS en V2.70) ·
  Cuatro cartas iguales de Don (V1.03.150) · Barajado justo · Regla 50-50 (V1.03.169, `regla5050()`) · Amigos: 2 o 4 jugadores por parejas (Amigos V2.59; parejas en la sala de espera V2.61) · Niveles 5 «Iluminado» y 6 «Mítico» (V2.75, `donMotorTurn()`) · Abandono en el histórico (V1.03.174, `archivarAbandono()`; el administrador sale sin penalizar desde V2.70) · Amigos: sin «prueba local» y COMENZAR parpadea (V2.62) · Amigos: sin HISTORIAL DE PARTIDAS y siempre en ANFITRIÓN (V2.70) · Frases de Don sin repetir en la tanda (V1.03.169) · Frases de Don que coinciden con la jugada (V2.72, `DON_COND`, `donCtx`; frases nuevas se graban con `voz/generar_frases.py`) · La carta que levanta cae sobre la que se lleva (V1.03.177 / Amigos V2.63, `captureSpot()`) · Nivel 3 (Experto).
- **Pantalla:** Nivel al entrar (V1.03.147/148, `maxOpenLevel()`) · Tapete por nivel (V1.03.149) · El Palco de Honor · Caras de las cartas sin conexión (`sw.js`) · Bienvenida de Don en video (V1.03.176, `verBienvenida()`) · Idioma inglés (V2.80, `idioma/`, `IDIOMA.t`) · Iluminado: la mesa reacciona (V2.81, solo celular, `iluJugada()`, `.ilu-amb`; mesa en espera V2.82, `iluEspera()`).
- **Quién ve qué:** Quién ve el histórico (V1.03.146, `esRevision()`) · Ver como jugador normal (V1.03.160, `ownerReal` / `ownerUnlocked`) · Consejo del administrador: la carta que más conviene (V2.64; botón 💡 V2.66, `consejoDueno()`).
- **Servidor (Supabase `cuarenta-amigos`, migraciones en `amigos/supabase/`):** Resultados (tabla `partidas`) · Número de jugador (V1.03.163, `jugador_numero`) ·
  Comentarios de jugadores · Invitación a compartir.
- **HISTÓRICOS y registro:** pestañas (V1.03.155, `hx*`) · Historial por tarjetas (V1.03.141, `resumenPartida()`) · Partidas guardadas a mano (V1.03.153; cargar borra, V1.03.165) ·
  Última partida de Amigos (V1.03.156, `amigos/registro.js`) · Copiar toda la partida manteniendo presionado (V1.03.174, `textoRegistroCompleto()`) · Brillo de COPIAR (V1.03.158) · Reparto de la tanda (V1.03.166, `repartoDelCiclo()`; solo clave desde V2.70) · Luz de cometa en el mensaje del día (V1.03.166).
- **Perfil, en modo sombra (Don no lo usa):** Perfil de juego (V1.03.139) · Detector de patrones (V1.03.140, `motor/detector.js`) · Evaluación del perfil (V1.03.143).
