# Cuarenta · Don Barajón — instrucciones para Claude

- **Este repositorio es el juego real** (se publica en https://gcobos79.github.io/Cuarenta/). Trabaja siempre aquí.
  Las copias del juego en artefactos de claude.ai están desactualizadas: no las edites. Si alguien pide cambios
  sobre una copia, avisa primero y compara su `GAME_VERSION` con la de `index.html`.
- **Solo** = `index.html` (un solo archivo). **Amigos** = `amigos/` (página aparte, con su `LEEME.txt` y pruebas en `amigos/pruebas`).
- Cada cambio publicado sube el último número de `GAME_VERSION` en `index.html` (V1.03.85 → V1.03.86…). Antes de subir, trae `main` y comprueba que nadie haya usado ya ese número.
- Todo el texto para el jugador va en español.
- **Niveles:** Normal, Avanzado, Experto y Leyenda. Al empezar solo está abierto Normal. En cada nivel se ganan 3 cartas:
  bronce con 3★, plata con 4★ y oro con 5★ (en Leyenda son cartas de Don Barajón). El As de Bronce de un nivel abre el
  siguiente. Todos los niveles, Leyenda incluida, dan y quitan estrellas. Con la clave de dueño todo está abierto.
  Terminar o dejar una partida cuenta como derrota solo si el jugador ya jugó al menos una carta (`jugadasJugador()`).
- **Barajado justo «una sí, una no»** (`barajaJusta` en `index.html` y en `amigos/reglas.js`, desde Solo V1.03.130 / Amigos V2.50): antes de
  comenzar y cada vez que se baraja, ANTES de repartir, se revisan las 4 repartidas de 5 cartas. Una bandera por jugador para la
  **ronda** (3 iguales en una mano; Don Barajón incluido) y una sola bandera para las **coincidencias** (4 o 5 cartas de una mano con el mismo
  valor que las de la otra, en la misma repartida). Bandera 0: si el evento sale, se baraja de nuevo y la bandera pasa a 1. Bandera 1: se deja
  pasar y vuelve a 0. Una bandera solo pasa a 1 si su evento provocó la nueva barajada y solo vuelve a 0 cuando se acepta una baraja que trae
  ese evento. Cuatro iguales en una mano (Solo V1.03.151 / Amigos V2.52) tiene su propia bandera, una sola para los dos jugadores, con la misma regla (`est.q`). Las banderas empiezan en 0 en cada partida (y en la revancha de Amigos).
  Medido (6.000 partidas): ronda ≈ 1,1 % de las manos (1 cada 45 repartidas), coincidencias de 4 ≈ 1 cada 366 repartidas.
  Reparto: primero las 5 cartas seguidas de quien comienza y luego las 5 de quien reparte, también en la primera mano.
- **Caras de las cartas sin conexión:** `sw.js` (service worker) guarda las 40 caras WebP; solo toca `cartas/*.webp`.
- **El Palco de Honor** (pestaña GALARDÓN) es una vitrina de 12 premios: una repisa por nivel (Normal, Avanzado, Experto,
  Leyenda) con 3 cartas: bronce (3★), plata (4★) y oro (5★).
  Las imágenes de Don Barajón están en `cartas/don-barajon-{bronce,plata,oro}.webp`.
- **Si este chat no tiene el repo conectado, dilo en la primera respuesta.**
- **Motor del Nivel 4:** `motor/nivel4.js` (explicado en `motor/LEEME.md`; historia y decisiones en `motor/CONTEXTO.md`).
- **Antes de cambiar la dificultad** de un nivel, mídela con el simulador: `cd simulador && node torneo.js 4 3 1000 '{"muestrasFijas":24}'`.
  `motor/reglas.js` es una copia de las reglas de `index.html`: si cambian las reglas, actualiza las dos.
- **Resultados:** Supabase, proyecto `cuarenta-amigos`, tabla `partidas`.
- **Comentarios de jugadores:** tabla `comentarios` (se escribe solo con `comentario_enviar`; el administrador lee con
  `comentarios_listar`, en HISTÓRICOS → COMENTARIOS). Invitación como mensaje del día tras 10 días de uso, luego cada
  30 días (60 si comentó). Botón fijo en Preferencias.
- **Invitación a compartir:** mensaje del día tras 5 días de uso, cada 21 días (60 si pulsó COMPARTIR); abre `openShare()`.
- **Perfil de juego (Solo V1.03.139):** siempre activo, sin interruptor; botón VER MI PERFIL en Preferencias. Solo registra contadores del jugador, por nombre y nivel, en `localStorage` (`donBarajonPerfilV1`); Don Barajón no los usa. Se calcula al terminar la sección (`perfilSeccion()`), nunca con cartas ocultas. Plan y etapas en `motor/PLAN-PERFILES.md`.
- **Detector de patrones (Solo V1.03.140, modo sombra):** `motor/detector.js` + `detObservar()` en `play()`; solo datos públicos, predice antes y aprende después; se muestra en VER MI PERFIL; Don no lo usa. Prueba: `node simulador/detector-prueba.js 30 60`.
- **Historial por tarjetas (Solo V1.03.141):** HISTÓRICOS → «Últimas 5 partidas» (`matchHistory`, la más reciente al final): partida > ciclo > sección (con las manos repartidas, guardadas en el registro `section.mano`) > jugada (datos `p,c,t,ca,li,pt,sc` en cada registro `move`). Las partidas guardadas antes de esta versión siguen como lista larga. COPIAR y VER REGISTRO COMPLETO usan el texto largo de siempre. En la partida en curso solo se ven las dos últimas jugadas; el registro completo (VER REGISTRO / COPIAR) es solo del dueño (`body.es-admin`).
- **Evaluación del perfil (Solo V1.03.143, modo sombra, experimental):** al terminar cada sección (`evCerrarSeccion()`), con las cartas ya a la vista, se repasa cada decisión de Don con el motor de Leyenda sin perfil y con el modelo del jugador (`DonDetector.distribucion`, base de patrones al empezar la sección) y se compara el valor de las dos jugadas con la mano real (`DonNivel4.valor`, solo evaluación). Califica también las jugadas del jugador (pérdida) para ponderar (nivel, calidad, resultado). Solo cuentan partidas terminadas. Informe con veredicto en HISTÓRICOS (solo dueño, `#evalPerfil`, botón COPIAR INFORME). Datos locales `donBarajonEvalPerfilV1`. Don NO lo usa para jugar.
- **HISTÓRICOS en sub-pestañas (Solo V1.03.145):** `#histSubtabs` (botones `data-st`) y paneles `data-sub` en `#panelHist`. Todos ven MIS PARTIDAS y PERFIL; el dueño (`body.es-admin`, clase `solo-admin`) además EVALUACIÓN, RESULTADOS, COMENTARIOS y GALARDONES (esta solo si `ADMIN_PRUEBAS_ON`). `histSetSub()`; entra en la última sub-pestaña usada mientras la página siga abierta (por defecto MIS PARTIDAS). COMENTARIOS ya no es una vista de RESULTADOS.
- **Quién ve el histórico (Solo V1.03.146):** el histórico es una herramienta del dueño (encontrar errores, revisar jugadas, mejorar el juego). El jugador normal solo ve la pestaña JUGADAS con las dos últimas jugadas de la partida en curso. Con « » al inicio y al final del nombre (cualquier nombre; `esRevision()`, clase `body.es-revision`, elementos `solo-rev`) se ve el histórico completo en ese dispositivo: MIS PARTIDAS (últimas 5), PERFIL y EVALUACIÓN, y el bloque del perfil en Preferencias. Con la clave exacta entre « » (`ownerUnlocked`, `body.es-admin`) además RESULTADOS, COMENTARIOS y todos los niveles. El nombre que se guarda o se muestra nunca lleva « ni ». No se añaden avisos de privacidad ni casillas como «Ocultar al administrador».
- **Nivel al entrar (Solo V1.03.147/148):** al abrir la página el selector va al nivel de avance (`maxOpenLevel()`: el primero donde aún no se ganó el As de Bronce; Leyenda si ya se ganaron los de Normal, Avanzado y Experto), sin importar el nivel guardado. Vale para todos (V1.03.148), también con « » o con la clave de dueño (la clave se comprueba después de cargar, así que el salto usa los Ases reales). No se mueve si hay una partida guardada para continuar (`donBarajonPartidaV1`). Después el jugador puede bajar a los niveles abiertos y subir solo a mirar; solo con la clave exacta se puede jugar cualquier nivel.
- **Tapete por nivel (Solo V1.03.149):** Normal = verde (el de siempre) · Avanzado = nogal con filo dorado · Experto = vino tinto · Leyenda = su imagen en el celular (en PC y tabletas sigue verde). Las reglas están dos veces: en el bloque del celular (`html[data-nivel="2"|"3"] body .felt` / `.board`, con `!important`) y al final de la hoja de estilos para PC y tabletas (`html[data-nivel="2"|"3"] .felt` / `.board`). Los reversos de las cartas cambian por estación (`#xmasBacks`); el tapete se probó con los reversos normales y con los navideños.
- **Cuatro cartas iguales de Don (Solo V1.03.150):** `finish()` primero actualiza todo (resultado, estrellas, registro) y, si gana Don con cuatro iguales (`esCuatro`), abre `#cuatroIguales` (`ventanaCuatroIguales()`) con las 4 cartas y un único botón CERRAR; al cerrar muestra la pantalla final de siempre y recién ahí Don dice su frase (`hablar()`). Si las cuatro iguales las tiene el jugador, no hay ventana.
