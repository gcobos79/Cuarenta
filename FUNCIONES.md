# Cuarenta · Don Barajón — detalle de las funciones

Detalle de cada función: qué hace, nombres en el código y cómo se probó. Las reglas de trabajo y el índice están en `CLAUDE.md`;
este archivo se lee por secciones, solo cuando una tarea toca esa parte. Cuando se apruebe un cambio, se actualiza aquí su sección.

# Partida

## Tanda, antes «ciclo» (Solo V1.03.168 / Amigos V2.57)

Las 4 secciones juntas (40 cartas) se llaman **tanda** en todo lo que ve o escucha el jugador: «TANDA 1 · SECCIÓN 1 DE 4», «Nueva tanda. Reparte…», las frases de Don al cerrar la tanda (en femenino: «Buena tanda para mí», «Tanda pareja»), REPARTO DE LA TANDA, AUDITORÍA DE LA TANDA, la Ayuda, Configuración y, en Amigos, la línea de arriba, FIN DE LA TANDA, el registro y la voz. «Sección» no cambia. Los nombres internos siguen igual (`cycle`, `cycleNo`, `ciclo`, `mazoCiclo`, `repartoDelCiclo()`, `#repartoCiclo`, columnas y JSON de Supabase, banco de frases `ciclo`). Partidas guardadas antes: `enTanda()` cambia al mostrarlas «CICLO n»/«ETAPA n» → «TANDA n» y «AUDITORÍA/CIERRE DEL CICLO» → «… DE LA TANDA» (en `auditTextForDisplay()`, marcadores y COPIAR); el historial por tarjetas acepta las dos palabras. Voz: las frases que cambiaron ya están grabadas con la voz de Don (Fish Audio): 16 de Solo (`voz/catalogo-tanda.json`) y 2 de Amigos (`amigos/voz/catalogo-amigos.json`, `amigos/voz/generar_amigos.py`). Probado: pruebas de Amigos (55) y Playwright en Solo (iPhone 14 emulado, red bloqueada): línea de arriba, marcador del registro, frase de nueva tanda, conversión de textos viejos y la ventana REPARTO DE LA TANDA, sin errores.

## Revancha (Solo V1.03.161, estrella en juego V1.03.170, Experto y Leyenda)

cada nivel tiene sus revanchas: 1 mientras busca el bronce, 2 para la plata y 3 para el oro (y después) (`revanchaTope(p)`; `localStorage` `donBarajonRevanchasV1`, sin dato = todas). Se recargan cada vez que las estrellas del nivel quedan en 0 (`revanchaRecarga()`, también al ganar una carta). Al perder una partida terminada (`finish()`), si tenía al menos 1★ antes de perderla, le quedan revanchas y esa partida no era una revancha (Don no ofrece dos seguidas), la pantalla final muestra la oferta y el botón 🔁 REVANCHA (late; `revanchaOferta`, se decide con las estrellas y revanchas de antes de perder). La estrella se pierde como siempre y la derrota queda registrada igual. Aceptar gasta una (de las que tenía antes de perder) y la partida comienza enseguida en el mismo nivel (`S.revancha`, «REVANCHA» en la cabecera del registro y «· revancha» en la tarjeta y el COPIAR). Si no la acepta (CONTINUAR o CERRAR), la conserva y Don la vuelve a ofrecer en la siguiente derrota. Ganar la revancha devuelve la estrella y suma otra (+2, `revanchaFin()`; puede dar la carta); perderla o dejarla (TERMINAR, partida pendiente, cargar otra guardada) no quita otra estrella; si se deja sin haber jugado ninguna carta, la revancha vuelve a quedar guardada. Con 0★ no hay revancha. Avanzado y Normal no cambian. Probado con Playwright (iPhone 14, partidas terminadas con `finish()`, sin red).

**Estrella en juego (V1.03.170).** Con la oferta, la estrella ya no se quita al perder: queda «en juego» (`marcarEnJuego()`, `localStorage` `donBarajonEstrellaEnJuegoV1`) y en la mesa sigue contando; esa estrella (`.stars-meter .en-juego`) brilla suave 1,5 s cada 9 s (con «reducir movimiento», quieta con halo). Ganar la revancha suma 1 como siempre (`revanchaFin()` → `registrarRacha(true)`); perderla o dejarla (TERMINAR, revancha pendiente, cargar otra) quita la estrella en juego. Si no la acepta (CONTINUAR, CERRAR, COMENZAR otra, cargar una guardada o abrir el juego sin revancha a medias), la estrella se quita en ese momento (`resolverEnJuego()`, con aviso) y la revancha queda guardada. Terminar la revancha sin jugar ninguna carta quita la estrella y devuelve la revancha; el administrador que cancela sin penalizar conserva la estrella y la revancha. Los totales son los mismos que en V1.03.161 (antes: −1 y luego +2; ahora: 0 y luego +1). Probado con Playwright (iPhone 14, sin red): ganar, perder, CONTINUAR, recargar con la oferta en pantalla y terminar sin jugar.

## Baraja las cartas (Solo V1.03.162, todos los jugadores, todos los niveles; opcional desde V1.03.165)

**Desde V1.03.165 es opcional:** Configuración → BARAJAR ANTES DE SERVIR (`#barajarSwitch`, `barajarOn`, `localStorage` `donBarajonBarajarV1`), **apagado por defecto**; se puede cambiar también con una partida en curso. Apagado, `barajarYServir()` no abre la pantalla: sirve el mazo ya barajado con el barajado justo de siempre (anota sus líneas BARAJADO), sin línea BARAJÓ ni CARTAS y sin la elección de cartas de « » (reparto normal). Encendido, todo como se describe abajo. Probado con Playwright (iPhone 14, sin red): apagado no abre la pantalla, encendido sí, y el estado se conserva al recargar.

al pulsar COMENZAR y al empezar cada ciclo, con el mazo ya barajado y antes de repartir, se abre «BARAJA LAS CARTAS» (`barajarYServir()`, en `prepareReadyHand()` y `endCycle()`): BARAJAR se puede repetir («Barajaste N veces» y el sonido de las cartas, `sonidoBarajar()`, si está encendido) y SERVIR reparte (late). Cada barajada es nueva y pasa por `barajaJusta` con las banderas en 0 (`banderasNuevas()`), así que lo servido sale igual que siempre: rondas y cuatro iguales igual de raras (el dueño decidió mantener el barajado justo). Antes de servir no se muestra nada del mazo. Tocar fuera del recuadro o Escape no sirve: vuelve la misma pantalla. El registro anota «BARAJÓ: X barajó N veces antes de servir.» (solo si barajó) y las líneas BARAJADO son solo las del mazo servido. La partida pendiente no se ofrece mientras se baraja para una partida nueva (`repartiendo`). Amigos no cambia. Probado con Playwright (iPhone 14 y SE, sin red).

## ¿Con qué cartas juegas? (Solo V1.03.161, solo « »; desde V1.03.162 en la pantalla BARAJA LAS CARTAS)

con « » en el nombre (`esRevision()`; no con VER COMO JUGADOR NORMAL), en todos los niveles, BARAJAR va arriba y SERVIR se divide en CON LAS MÍAS / CON LAS DE DON (`S.cambio`). Con LAS DE DON, en las 4 secciones de ese ciclo el jugador recibe el bloque de 5 que le tocaba a Don y Don el suyo: el orden del mazo no cambia, ni quién reparte ni quién comienza (`prepareReadyHand()` y `dealSection()`). Queda anotado como línea del ciclo («CARTAS: X jugó con las de Don Barajón / las suyas.», junto a las de BARAJADO). Sin « » no hay esa elección y el reparto es el de siempre.

## Cuatro cartas iguales de Don (Solo V1.03.150)

`finish()` primero actualiza todo (resultado, estrellas, registro) y, si gana Don con cuatro iguales (`esCuatro`), abre `#cuatroIguales` (`ventanaCuatroIguales()`) con las 4 cartas y un único botón CERRAR; al cerrar muestra la pantalla final de siempre y recién ahí Don dice su frase (`hablar()`). Si las cuatro iguales las tiene el jugador, no hay ventana.

## Barajado justo «una sí, una no»

(`barajaJusta` en `index.html` y en `amigos/reglas.js`, desde Solo V1.03.130 / Amigos V2.50): antes de
comenzar y cada vez que se baraja, ANTES de repartir, se revisan las 4 repartidas de 5 cartas. Una bandera por jugador para la
**ronda** (3 iguales en una mano; Don Barajón incluido) y una sola bandera para las **coincidencias** (4 o 5 cartas de una mano con el mismo
valor que las de la otra, en la misma repartida). Bandera 0: si el evento sale, se baraja de nuevo y la bandera pasa a 1. Bandera 1: se deja
pasar y vuelve a 0. Una bandera solo pasa a 1 si su evento provocó la nueva barajada y solo vuelve a 0 cuando se acepta una baraja que trae
ese evento. Cuatro iguales en una mano (Solo V1.03.151 / Amigos V2.52) tiene su propia bandera, una sola para los dos jugadores, con la misma regla (`est.q`). **Desde Solo V1.03.152 / Amigos V2.53 las banderas empiezan en 0 en CADA CICLO** (`banderasNuevas()`), y cada baraja descartada se anota (`est.dsc`; desde Solo V1.03.154 / Amigos V2.54 solo los eventos que provocaron la nueva barajada, es decir, los de bandera en 0, y la línea dice «(bandera en 0)»): en Solo como registro `kind:'baraja'` en el histórico (`barajasPend`, línea «BARAJADO: …» en la tarjeta del ciclo); en Amigos en `E.barajados` y evento `rebaraja` (Amigos no guarda jugadas). Medido: ronda 1 cada 152 manos; partidas con alguna ronda 18 %.
Medido (6.000 partidas): ronda ≈ 1,1 % de las manos (1 cada 45 repartidas), coincidencias de 4 ≈ 1 cada 366 repartidas.
Reparto: primero las 5 cartas seguidas de quien comienza y luego las 5 de quien reparte, también en la primera mano.

## Regla 50-50 (Solo V1.03.169 / Amigos V2.58)

`regla5050()` (en `index.html` y copia en `amigos/reglas.js`), llamada al final de `barajaJusta`: ya pasado el barajado justo y antes de repartir, solo en la **sección 1** de la tanda (las 10 primeras cartas del mazo). Si las dos manos comparten **exactamente 3 valores** (`valoresComunes()`: cada valor cuenta una vez; 2,4,5,J,Q contra 2,3,5,Q,K son 3; 2,2,4,5,7 contra 2,7,J,Q,K son 2), se sortea sí/no al 50 %. No: nada cambia. Sí: se elige al azar uno de esos valores en una de las dos manos (solo donde ese valor no está repetido en esa mano, para que la coincidencia desaparezca) y esa carta se intercambia con una carta al azar de las secciones 2 a 4 que deje exactamente 2 valores en común. El intercambio no puede crear en ninguna sección una ronda, cuatro iguales o coincidencias de 4 que no estuvieran (`eventosSeccion()`). Como cada BARAJAR pasa por `barajaJusta`, cada barajada tiene su propio sorteo. Resultado en `est.f50` (`{si, cambio}`, sin cartas): Solo lo anota como línea de la tanda («50-50: …», `texto5050()` en `sacaBarajados()`); Amigos en `E.cincuenta` y evento `cincuenta`, con la misma línea en el registro de la última partida. Medido (6.000 barajas): ≈ 12,6 % de las secciones 1 traen 3 en común; con sí siempre se encontró un cambio posible. Probado: pruebas de Amigos (56, con una nueva para la regla y los dos ejemplos del dueño) y Playwright en Solo (iPhone 14 emulado, red bloqueada): 6.000 barajas revisadas y una partida nueva con un mazo forzado de 3 en común y el sorteo en sí (sale con 2 y con la línea 50-50), sin errores.

## Frases de Don sin repetir en la tanda (Solo V1.03.169, con personalidad)

`chooseDonLine()`: con personalidad, Don no repite una frase ya dicha en la tanda (`donTandaDichas`). Si ya dijo todas las del grupo, puede repetir, pero nunca la última que dijo de ese grupo (`donTandaUltima`). Se vacía con `donTandaNueva()` al empezar la partida (`prepareReadyHand()`) y al repartir la sección 1 de cada tanda (`dealSection()`); la frase de cierre de tanda cuenta en la tanda que termina. El modo neutral sigue como antes (evita las últimas 18). Probado con Playwright (iPhone 14 emulado): grupos de 8 y 9 frases salen todas distintas y la siguiente no repite la última.

## Amigos: 2 o 4 jugadores por parejas (Amigos V2.59)

Al crear la sala el anfitrión elige 2 o 4 (`#j2`/`#j4`, se recuerda en `amigosJugadores`); la sala ya admitía `maximo` 2 o 4 (`001_salas.sql`). Con 4 el estado lleva `E.n = 4` (`nueva({ jugadores: 4 })` en `amigos/reglas.js`); sin `E.n` todo es la partida de 2 de siempre. Asiento `s` → equipo `s % 2` (`equipo()`): turno, mano, ronda y `lastPlayed` van por asiento; `score`, `captured`, `s1Captured` y «38 que no juegan» van por equipo. Turno siguiente `(s + 1) % 4`; la tanda tiene 2 secciones (`secciones()`); el repartidor pasa al siguiente al cerrar la tanda. Caída solo sobre la carta del rival anterior. Ronda: `rondaPor[h]` = asiento rival que hizo caída sobre la ronda de `h`; el bono (+4) es para su pareja al cerrar la sección. 4 de falta: cobra la pareja rival si la pareja del repartidor no levantó nada en la sección 1. Los avisos de 4 llevan `equipo`; `bloqueo38`, `llega38` y `falta4` llevan solo `equipo`, y `bonoRonda` lleva `jugador` (quien hizo la caída), `equipo` y `dueno` (quien tenía la ronda). Barajado justo y 50-50 de 4 manos: `barajaJusta4()` y `regla5050_4()` (banderas `r: [0,0,0,0]`; coincidencias y 50-50 entre manos rivales vecinas). Pantalla (`mesa.js`), igual que la de 2: abajo tú y arriba UNA fila (`arriba()`): la del jugador que tiene el turno o, en tu turno, la del que juega después de ti. Cada jugador tiene su número (asiento + 1 = orden de entrada = orden de juego, `numero()`): sala de espera numerada con su pareja; en la mesa «Tú · Jugador 2» bajo tus cartas y «Jugador 3 · Carla · rival» sobre la fila de arriba (`body.cuatro .etq`, visibles también en el celular). Turno: en tu celular «¡TU TURNO!» con sonido; en los demás, el reloj de arena y «ESPERANDO LA JUGADA DE: CARLA (3)». Marcadores con los nombres de la pareja (`nomEq()`). Voz: `Voz.frasesDeEvento4()` (las 61 frases nuevas de `Voz.catalogo4()` están grabadas; lista «parejas» en `amigos/voz/catalogo-amigos.json`). Salida en plena partida: gana la otra pareja y los demás vuelven a la sala de espera en sus asientos. Registro de la última partida (`registro.js`): con 4 lleva `L.n = 4`, los cuatro nombres, marcador y cartas levantadas por pareja; solo guarda la mano propia (Solo lo muestra por parejas: `amiEq()`). JUEGOS ACTUALES / EN VIVO: con la migración `012_actuales_parejas.sql` el servidor devuelve las dos parejas y `maximo` (2 o 4) para mostrar «sección x/2».
Probado: `node --test amigos/pruebas/*.test.js` (pruebas nuevas en `reglas4.test.js` y `voz.test.js`); las reglas de 2 comparadas con las anteriores en 3.000 partidas al azar (mismo estado y avisos en cada jugada); Playwright con 4 iPhone 14 emulados contra un Supabase falso en memoria (sala, unirse, 3 tandas de juego, final, revancha con los cuatro, salida de un invitado) y lo mismo con 2 jugadores. No probado en celulares reales.

## Nivel 3 (Experto) tiene fallas a propósito

son parte de su esencia, para que los jugadores le puedan ganar. No las «corrijas» ni propongas corregirlas; al evaluar una partida se pueden señalar, pero sin ofrecer arreglarlas. Ejemplos: sin la regla «38 que no juegan» no cuida que el jugador esté en 38 (`rule38At38()` solo actúa con la regla activada); a veces prefiere levantar más cartas en vez de hacer una caída; a veces suelta cartas que le dejan caída al jugador. Código: `chooseDonLevel5()` / `evaluateDonLevel5()` (el Nivel 3 usa el motor antiguo 5). Solo se cambia si el dueño lo pide expresamente, y antes se mide con el simulador.

# Pantalla

## Nivel al entrar (Solo V1.03.147/148)

al abrir la página el selector va al nivel de avance (`maxOpenLevel()`: el primero donde aún no se ganó el As de Bronce; Leyenda si ya se ganaron los de Normal, Avanzado y Experto), sin importar el nivel guardado. Vale para todos (V1.03.148), también con « » o con la clave de dueño (la clave se comprueba después de cargar, así que el salto usa los Ases reales). No se mueve si hay una partida guardada para continuar (`donBarajonPartidaV1`). Después el jugador puede bajar a los niveles abiertos y subir solo a mirar; solo con la clave exacta se puede jugar cualquier nivel.

## Tapete por nivel (Solo V1.03.149)

Normal = verde (el de siempre) · Avanzado = nogal con filo dorado · Experto = salmón con filo dorado (desde V1.03.171; antes vino tinto) · Leyenda = su imagen en el celular (en PC y tabletas sigue verde). Las reglas están dos veces: en el bloque del celular (`html[data-nivel="2"|"3"] body .felt` / `.board`, con `!important`) y al final de la hoja de estilos para PC y tabletas (`html[data-nivel="2"|"3"] .felt` / `.board`). Los reversos de las cartas cambian por estación (`#xmasBacks`); el tapete se probó con los reversos normales y con los navideños.

## El Palco de Honor

(pestaña GALARDÓN) es una vitrina de 12 premios: una repisa por nivel (Normal, Avanzado, Experto,
Leyenda) con 3 cartas: bronce (3★), plata (4★) y oro (5★).
Las imágenes de Don Barajón están en `cartas/don-barajon-{bronce,plata,oro}.webp`.

## Caras de las cartas sin conexión

`sw.js` (service worker) guarda las 40 caras WebP; solo toca `cartas/*.webp`.

# Quién ve qué

## Quién ve el histórico (Solo V1.03.146)

el histórico es una herramienta del dueño (encontrar errores, revisar jugadas, mejorar el juego). El jugador normal solo ve la pestaña JUGADAS con las dos últimas jugadas de la partida en curso. Con « » al inicio y al final del nombre (cualquier nombre; `esRevision()`, clase `body.es-revision`, elementos `solo-rev`) se ve el histórico de ese dispositivo: la pestaña REGISTRO (partida en curso, guardadas, últimas 5, perfil y evaluación) y el bloque del perfil en Preferencias. Con la clave exacta entre « » (`ownerUnlocked`, `body.es-admin`) además RESUMEN, PARTIDAS, JUGADORES, COMENTARIOS y todos los niveles. El nombre que se guarda o se muestra nunca lleva « ni ». No se añaden avisos de privacidad ni casillas como «Ocultar al administrador».

## Ver como jugador normal (Solo V1.03.160 / Amigos V2.56)

interruptor VER COMO JUGADOR NORMAL arriba de Preferencias (`#vistaJugadorSwitch`; la fila es `solo-dueno`, solo con la clave exacta: `body.es-dueno`; también se puede usar durante la partida). Encendido, el dueño ve el juego como un jugador normal: sin `es-admin` ni `es-revision` (histórico = JUGADAS, sin perfil, sin diagnóstico de fin, sin gesto de dos dedos, sin PRUEBA DE GALARDONES), niveles según los Ases de este dispositivo (si el nivel elegido queda cerrado, el selector baja al nivel de avance) y la partida pendiente no se puede cancelar sin penalizar; en Amigos, sin «prueba en esta pantalla» ni HISTORIAL. Lo único distinto es la fila del interruptor. `ownerReal` = la clave es correcta; `ownerUnlocked` = privilegios a la vista (`ownerReal && !vistaJugador`, en `aplicaVistaJugador()`). Los datos se siguen marcando como del dueño: `admin` de resultados y comentarios usa `ownerReal`; en Amigos el `adm` de la sala usa `esDueno` (`esAdmin` = privilegios). Se guarda en el dispositivo (`donBarajonVistaJugadorV1` = '1'; Amigos lo lee al cargar). Un « » sin la clave no lo ve ni le afecta. Probado con Playwright (iPhone 14, clave simulada, sin red): igual a un jugador normal en las 5 pestañas de Configuración, salvo esa fila.

# Servidor (Supabase)

## Resultados

Supabase, proyecto `cuarenta-amigos`, tabla `partidas`. Desde la migración `amigos/supabase/010_historial_modo_admin_creada.sql` (aplicada), `historial_listar` devuelve de cada partida también `modo`, `admin` y `creada` (UTC, hora del servidor); la `fecha`/`hora` es la del reloj de quien jugó. Sin esas tres claves el histórico funciona igual (deduce el modo por el rival y supone tu zona horaria).

## Número de jugador (Solo V1.03.163)

el servidor da a cada jugador su primer nombre con un número («Juan (1)», «Juan (2)»; quien no da nombre, «Sin nombre (1)») para distinguir en el histórico a jugadores con el mismo nombre (mayúsculas y minúsculas cuentan igual). Tabla `jugadores` y función `jugador_numero` (migración `amigos/supabase/011_jugadores_numero.sql`, aplicada; la tabla solo se toca con esa función). El jugador nunca ve el número: solo viaja en sus resultados (`jugador1`, `ganador`) y comentarios (`nombreServidor()`). Se guarda en el dispositivo por primer nombre (`donBarajonNumeroV1`): otro primer nombre = otro número, y si vuelve al anterior recupera el suyo. El jugador nuevo lo recibe al responder BIENVENIDO (también con «Ahora no»); a quien ya jugaba se le pide el nombre una sola vez (ventana TU NOMBRE con su nombre ya escrito; DEJARLO ASÍ lo conserva; `donBarajonNombrePedidoV1`), cuando no hay otra ventana, partida ni partida pendiente. El dueño (clave exacta, también con VER COMO JUGADOR NORMAL) no lleva número ni se le pregunta, y su clave nunca se envía (con « » solo se envía un nombre completo que no sea la clave). Sin conexión se juega con el nombre sin número y el número se pide después (al abrir, al terminar una partida o al volver la conexión). Las partidas anteriores quedan sin número. Amigos no cambia. Probado: la función SQL en PGlite (local) y el juego con Playwright (iPhone 14, servidor falso, sin red).

## Comentarios de jugadores

tabla `comentarios` (se escribe solo con `comentario_enviar`; el administrador lee con
`comentarios_listar`, en HISTÓRICOS → COMENTARIOS). Invitación como mensaje del día tras 10 días de uso, luego cada
30 días (60 si comentó). Botón fijo en Preferencias.

## Invitación a compartir

mensaje del día tras 5 días de uso, cada 21 días (60 si pulsó COMPARTIR); abre `openShare()`.

# HISTÓRICOS y registro

## HISTÓRICOS en pestañas (Solo V1.03.155; reemplaza las sub-pestañas de V1.03.145)

barra fija `#hxTabs` (botones `data-t`, siempre visible bajo el título): 📁 REGISTRO · 📊 RESUMEN · 🃏 PARTIDAS · 👥 JUGADORES · 💬 COMENTARIOS (globito con los comentarios nuevos, `donBarajonHxComVistoV1`). La barra es `solo-admin` (clave de dueño); `hxAplicaRol()` abre al dueño en RESUMEN y a los de « » en REGISTRO. **REGISTRO** (`#hxEquipo`, lo de este dispositivo): PARTIDA ACTUAL (VER REGISTRO, COPIAR, GUARDAR Y SEGUIR/SALIR, últimas dos jugadas) y acordeones PARTIDAS GUARDADAS, ÚLTIMAS 5 PARTIDAS, PERFIL DE JUEGO y EVALUACIÓN DEL PERFIL (más PRUEBA DE GALARDONES si `ADMIN_PRUEBAS_ON`). **Cabecera común** `#hxCtx` para RESUMEN, PARTIDAS y JUGADORES: periodo HOY · 3 DÍAS · 5 DÍAS · TODOS (`hxDias`; HOY = el día de tu reloj) y FILTROS (modo, nivel, jugador, resultado; «sin mis partidas» solo si el servidor manda `admin`). **RESUMEN** (cifras, «lo más notable», niveles, horas o días, «¿por cuánto le ganan?», cómo terminan, COPIAR ESTE RESUMEN), **PARTIDAS** (EN VIVO arriba, tarjetas por día que se abren, de 30 en 30), **JUGADORES** (cartas y racha de estrellas, ases, últimas partidas), **COMENTARIOS** (los nuevos marcados). Una sola petición al servidor (`historial_listar` + `historial_ases`, hasta 500 partidas, copia de 90 s en `HX`) y el periodo y los filtros se aplican en el navegador (`hxFiltradas()`). Las horas salen en tu zona: `hxTiempos()` deduce la zona de cada partida con `creada` y corrige las guardadas sin conexión. Código: bloque `V1.03.155` de `index.html` (`hx*`) y CSS `#panelHist` (`--hx-*`). No cambia nada de cómo se juega. Sin pruebas automáticas en el repo; se revisó con Playwright (iPhone 390/360/430/320 px, horizontal y PC) con datos reales de solo lectura.

## Historial por tarjetas (Solo V1.03.141)

HISTÓRICOS → REGISTRO → «Últimas 5 partidas» (`matchHistory`, la más reciente al final): partida > ciclo > sección (con las manos repartidas, guardadas en el registro `section.mano`) > jugada (datos `p,c,t,ca,li,pt,sc` en cada registro `move`). Las partidas guardadas antes de esta versión siguen como lista larga. VER REGISTRO COMPLETO usa el texto largo de siempre. Desde V1.03.159 el COPIAR de cada tarjeta copia un **resumen** (`resumenPartida()`, no el registro largo): línea de la partida (jugador, marcador, nivel con su nombre, ganador), inicio y fin (dd/mm hh:mm), reglas activas; luego CICLO n (y sus líneas BARAJADO), y por sección «Sección n · reparte X · comienza Y», la mano de quien reparte, la de quien comienza (5 cartas, ordenadas como en la tarjeta) y una línea por jugada (`jugadaTxt`: ⬇/⬆/⭐/🧹, todas las cartas levantadas, +puntos y marcador después) o aviso (`avisoTxt`: ℹ️ rondas, «38 que no juegan», «4 de falta», en una línea); al final «FIN · Ganó X a – b» (« · cuatro cartas iguales» si nadie llegó a 40). Sin el resumen del ciclo (conteo), como la tarjeta. PARTIDA ACTUAL y ÚLTIMA PARTIDA DE AMIGOS siguen copiando el texto largo. En la partida en curso solo se ven las dos últimas jugadas; el registro completo (VER REGISTRO / COPIAR) es solo del dueño (`body.es-admin`). Cada sección muestra las manos de quien reparte y de quien comienza (`manoFila`). Desde V1.03.157 los estilos de los acordeones de HISTÓRICOS van con `#panelHist .hx-acc>summary` (solo su título): con `.hx-acc summary` (V1.03.155–156) alcanzaban las tarjetas de adentro y las manos no se veían.

## Partidas guardadas a mano (Solo V1.03.153; cargar borra desde V1.03.165)

solo con « » en el nombre o con la clave (`solo-rev`). En HISTÓRICOS → REGISTRO: en PARTIDA ACTUAL, GUARDAR Y SEGUIR y GUARDAR Y SALIR (no cuenta como derrota), y el acordeón PARTIDAS GUARDADAS (hasta 5, CARGAR y 🗑). Datos locales `donBarajonGuardadasV1` (`svGuardar/svCargar/svPintar`): mismo estado que la copia automática (`donBarajonPartidaV1`, que no cambia) más el registro de jugadas. Guardar de nuevo la misma partida (mismo inicio y nivel) reemplaza su copia. Cargar con una partida en curso pregunta si se guarda antes; cerrarla sin guardar cuenta como derrota si ya se jugó una carta. **Desde V1.03.165, cargar borra esa partida de PARTIDAS GUARDADAS** (`svAbrir()`), para que no se pueda volver una y otra vez al mismo punto sabiendo las cartas de Don; la copia automática (`snapSave`, cada 1,5 s y al salir) sigue guardando la partida cargada. Probado con Playwright (iPhone 14, sin red): guardar, cargar y la lista queda en 0. Solo en este dispositivo; no existe en Amigos.

## Última partida de Amigos (Solo V1.03.156 / Amigos V2.55)

`amigos/registro.js` (módulo `Registro`; pruebas `amigos/pruebas/registro.test.js`) guarda en ESTE dispositivo solo la última partida en línea (`localStorage` `donBarajonAmigosUltimaV1`; la nueva reemplaza a la anterior; nada va a Supabase; la prueba local no se guarda; cada celular guarda la suya). Anota cada jugada (carta, capturas, caída, limpia, puntos, marcador, mesa), rondas, bono de ronda, «38 que no juegan», «4 de falta», conteo de cada ciclo, barajas descartadas («bandera en 0») y el resultado (también el abandono). Cada jugador guarda SU mano de cada sección; las cartas del otro solo cuando las juega: nunca se lee `snap.hands[otro]`, `snap.deck` ni `snap.captured` (la prueba usa trampas que lo detectan). Se anota desde `encolarEv()` y `terminar()` de `mesa.js` dentro de un `try` (nunca frena el juego). Si faltan avisos (se perdió la conexión) lo dice con una fila `aviso` y se corrige con el marcador, el ciclo y la mesa públicos; si empieza a mitad de partida queda «parcial». En Solo: bloque `#hxAccAmigos` en HISTÓRICOS → REGISTRO (VER REGISTRO y COPIAR), solo `solo-rev` (« » o clave); reutiliza el visor (`openAmigosMatch()`; `renderAuditRecords` acepta `item.titulo`/`item.subtitulo`; filas `mano` y `aviso` fuera del contador). Medido: 480 partidas del motor × 2 asientos sin avisos; 2 celulares simulados (Playwright, servidor falso, jugadas por la pantalla) con las mismas jugadas en ambos; Solo con « », sin « », sin registro y con registro dañado.

## Brillo de COPIAR (Solo V1.03.158)

en HISTÓRICOS, cualquier botón cuyo texto lleve COPIAR (PARTIDA ACTUAL, ÚLTIMA PARTIDA DE AMIGOS, tarjetas de ÚLTIMAS 5 PARTIDAS, COPIAR INFORME, COPIAR ESTE RESUMEN, tarjetas de PARTIDAS) brilla en dorado al aplastarlo y se apaga solo en 1 s (clase `brillo-copiar`, `@keyframes brilloCopiar`; un solo `click` en captura sobre `#panelHist button`, así también alcanza los botones que se crean después). Solo confirma que el botón recibió el toque: no cambia lo que se copia ni los avisos. Con «reducir movimiento» el brillo es fijo, sin animación. Fuera del histórico (Compartir, Amigos) no cambia nada.

## Reparto de la tanda (Solo V1.03.166, solo « » o clave; filas ordenadas desde V1.03.167)

en HISTÓRICOS → REGISTRO → PARTIDA ACTUAL, tocar la línea «En juego · … · tanda X, sección Y · VER REPARTO ›» (`#hxCursoTxt`) abre `#repartoCiclo` (`repartoDelCiclo()`): las 40 cartas del ciclo en curso en sus 4 secciones, cada una con las 5 del repartidor arriba y las 5 del que juega primero abajo, cartas reales (`card()`), la sección en curso marcada en verde («ya jugada / en juego / por repartir») y un solo botón CERRAR (o Escape). Desde V1.03.167 cada fila de 5 se muestra ordenada de menor a mayor valor (y, si empatan, por palo; mismo criterio que `ordenaMano()`, sobre una copia: el mazo no cambia). Pedido expreso del dueño: es la única vista que muestra las cartas de Don y las que faltan repartir, y solo con `esRevision()`; sin « » el toque no hace nada. El mazo completo se copia al servir cada ciclo (`S.mazoCiclo`, en `prepareReadyHand()` y al empezar cada ciclo, después de `barajarYServir()`; viaja con la copia de la partida). Respeta «las de Don» (`S.cambio`): las primeras 5 de cada sección van a quien comienza, o a quien reparte si se jugó con las de Don. Partidas retomadas de antes de V1.03.166: solo se ven las secciones que faltan repartir (sacadas de `S.deck`). Solo mira; no cambia nada de la partida. Probado con Playwright (iPhone 14 emulado, red bloqueada): 40 cartas distintas, sección 1 igual a las manos repartidas, sección 3 con «las de Don», partida sin `mazoCiclo` y sin « ».

## Luz de cometa en el mensaje del día (Solo V1.03.166)

ENTENDIDO y CERRAR del mensaje del día (`tryMensajes()` y el antiguo `tryDaily()`) llevan la misma luz dorada que COMENZAR y CON AMIGOS (`luzGiro`, vuelta cada 6 s). `gamePanel({... luz:true})` pone la clase `con-luz` en `#gamePanel` y la quita al cerrar; los demás paneles (y el botón extra) no cambian. Con «reducir movimiento» no hay luz.

# Perfil (modo sombra: Don no lo usa)

## Perfil de juego (Solo V1.03.139)

siempre activo, sin interruptor; botón VER MI PERFIL en Preferencias. Solo registra contadores del jugador, por nombre y nivel, en `localStorage` (`donBarajonPerfilV1`); Don Barajón no los usa. Se calcula al terminar la sección (`perfilSeccion()`), nunca con cartas ocultas. Plan y etapas en `motor/PLAN-PERFILES.md`.

## Detector de patrones (Solo V1.03.140, modo sombra)

`motor/detector.js` + `detObservar()` en `play()`; solo datos públicos, predice antes y aprende después; se muestra en VER MI PERFIL; Don no lo usa. Prueba: `node simulador/detector-prueba.js 30 60`.

## Evaluación del perfil (Solo V1.03.143, modo sombra, experimental)

al terminar cada sección (`evCerrarSeccion()`), con las cartas ya a la vista, se repasa cada decisión de Don con el motor de Leyenda sin perfil y con el modelo del jugador (`DonDetector.distribucion`, base de patrones al empezar la sección) y se compara el valor de las dos jugadas con la mano real (`DonNivel4.valor`, solo evaluación). Califica también las jugadas del jugador (pérdida) para ponderar (nivel, calidad, resultado). Solo cuentan partidas terminadas. Informe con veredicto en HISTÓRICOS → REGISTRO → EVALUACIÓN DEL PERFIL (« » o clave, `#evalPerfil`, botón COPIAR INFORME). Datos locales `donBarajonEvalPerfilV1`. Don NO lo usa para jugar.
