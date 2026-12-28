var e=`# Primeros pasos

VibeWars es una lucha por equipos en una arena pequeña. Cada jugador lleva un
personaje con ocho habilidades. El equipo que gana la lucha gana la partida.
No necesitas cuenta ni instalar nada: el juego funciona en esta pestaña del
navegador. Juega con teclado y ratón, o en un teléfono o una tableta con el
tacto: consulta [Táctil](controls.md#táctil).

Sin aceleración gráfica por hardware, la arena se dibuja sin sus luces ni sombras, para que siga fluida.

## El tutorial

La primera vez que abres VibeWars, te ofrece un tutorial corto: un paseo por un cañón que te enseña a moverte y a luchar. Después sigue en el menú, paso a paso: cambia la especialización de tu personaje, crea un equipo de dos y pon ese equipo en la cola para una primera partida 2v2 de Arena por equipos. Mientras un paso señala un control, el resto del menú queda atenuado. Puedes saltarte el tutorial en cualquier momento con **Saltar tutorial**. Puedes volver a jugarlo cuando quieras desde **Ayuda → Reiniciar tutorial**, en el menú. El paseo por el cañón termina con una última pelea que dura como mucho dos minutos. Si para entonces nadie ha ganado, termina en empate. La última parada del cañón es una sala sagrada: lleva la reliquia al santuario para recibir la bendición del fantasma, luego tira de la palanca oculta que te muestra y entra por el teletransportador en esa última pelea.

## La barra de modos

La barra a la izquierda de la pantalla principal tiene los
[modos](modes.md), de arriba abajo: ![Arena aleatoria](../../../apps/web/public/icons/mode/random-arena.svg) **Arena aleatoria**, ![Arena por equipos](../../../apps/web/public/icons/mode/team-arena.svg) **Arena por
equipos**, ![Ascenso de los Héroes](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Ascenso de los Héroes**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** y ![Partida alojada](../../../apps/web/public/icons/mode/hosted-game.svg) **Partida alojada**. Bajo los
modos está el **Tamaño del equipo**, \`‹ 4v4 ›\`: las flechas pasan al tamaño
inmediatamente menor o mayor que juega la pantalla. Cada pantalla recuerda el
suyo, y se abre con un tamaño que juega (GvG en 8v8). Debajo están ![Creador de personajes](../../../apps/web/public/icons/mode/characters.svg) **Creador
de personajes**, donde haces tus personajes, y ![Creador de equipos](../../../apps/web/public/icons/mode/teams.svg) **Creador de equipos**, donde
haces tus [builds de equipo](skills-and-builds.md#builds-de-equipo), y luego
![Partidas](../../../apps/web/public/icons/mode/matches.svg) **Partidas**, las [partidas terminadas](modes.md#registros-de-partidas) tal
como las informan sus anfitriones, y las tuyas. El juego se abre en la última que usaste.
En un móvil en vertical, la barra queda recogida tras el botón de arriba a la izquierda de la pantalla, que muestra el icono del modo actual.

## Crea un personaje

Tus personajes son las cartas de **Creador de personajes**, los más nuevos
primero, y el personaje que te tocó en tu primer inicio siempre el último:
una build de PvX, con su nombre.

1. Pulsa **Nuevo personaje**.
2. Elige una **profesión principal**, lo que tu personaje es sobre todo, y
   una **profesión secundaria**, que te presta sus habilidades pero no su
   atributo principal.
   Dondequiera que se muestre un personaje, en una partida, en los menús o en la interfaz, el icono de su profesión es el de su profesión principal en el color de su profesión secundaria, o pálido si no tiene.
3. Llena la **Barra de habilidades** con ocho habilidades de la biblioteca.
4. Gasta tus **puntos de atributo**. Un atributo hace más fuertes las
   habilidades que lo usan; los números de la descripción de una habilidad
   cambian a medida que gastas.
5. Pulsa **Guardar**.

El editor te avisa cuando una build no se puede jugar, por ejemplo si hay dos
habilidades de élite en una barra. Haz clic en la carta de un personaje, o en
su **Editar**, para cambiarlo. Un personaje aún sin habilidades también juega,
solo con ataque automático.

Un personaje afectado por un cambio en las reglas del juego muestra rayas
rojas y **No válido**. No puedes jugar con él hasta que uses **Editar** para
dejarlo en una build legal y lo guardes.

¿No sabes qué elegir? El personaje inicial aleatorio lleva la marca
**Aleatorio** y un contorno discontinuo. **Cambiar** te da una nueva build
aleatoria para probar. Las builds aleatorias son builds PvP bien valoradas de
la [wiki de PvX](https://gwpvx.fandom.com/), con el nombre que les da la wiki
y sus profesiones: "Gust (E/Me)".

**Creador de equipos** también empieza con una build de equipo aleatoria, un
equipo ya hecho para una Sala de equipo en cada tamaño, 2v2, 4v4 y 8v8, con la
misma marca y siempre el último. Creador de equipos muestra las builds de
equipo del **Tamaño del equipo** de la barra lateral, así que la aleatoria que
se ve es del tamaño elegido ahí. **Cambiar** pone otro equipo ya hecho en su
lugar. Los equipos ya hechos son las builds de equipo PvP bien valoradas de la
wiki de PvX; un tamaño del que PvX no tiene ninguna recibe builds individuales
de PvX combinadas. **Clonar** guarda una copia del equipo mostrado como tu
propia build de equipo y la abre, para que la cambies como quieras.
El tamaño de una build de equipo cambia en su editor: un tamaño menor quita los
últimos miembros y uno mayor añade miembros en blanco.

## Juega una Arena aleatoria

La forma más rápida de entrar en combate. En **Arena aleatoria**, haz clic en
la carta del personaje con el que juegas, elige un tamaño de equipo, **1v1**,
**2v2** o **4v4**, con las flechas del **Tamaño del equipo** de la barra,
luego pulsa **Buscar partida** en la barra de título y espera: entras en un equipo con
otros jugadores, contra otro equipo, en un mapa aleatorio. La cola espera en
segundo plano: sigues en Arena aleatoria y mientras puedes ir a cualquier
sitio, tus builds, equipo, Opciones, Ayuda o el editor de música, pero no
cambiar de personaje, alojar o unirte a una sala, ni cambiar el tamaño de
equipo de un modo. Arena por equipos y las demás pantallas de sala indican que
estás en una cola; el tamaño del equipo muestra el tamaño con el
que entraste en la cola, en todos los modos. Un anillo que gira a la izquierda
de **Ayuda** en la barra superior indica que estás en cola; haz clic en él para
ver la cola, el tiempo esperado, cuántos buscan y **Salir de la cola**. Cuando
se encuentra una partida, se te lleva a su pantalla de enfrentamiento estés
donde estés. Si cierras la pestaña mientras esperas, sales de la cola al
instante.

Cuando ganas, la siguiente partida llega sola. Un equipo ganador sigue junto y vuelve a la cola como uno, salvo que pulses **Dejar el equipo**; un ganador sin el equipo completo vuelve a la cola solo a los 10 segundos, salvo que pulses **Detener**. Tras una derrota o un empate puedes pulsar **Otra vez**.

Toda partida termina en sus puntuaciones, en cola, alojada o en una sala, y junto a ellas dos gráficos cuentan la partida a lo largo
del tiempo; la pantalla de la cola los muestra de nuevo tras una partida en cola. **Ver**, encima de las puntuaciones, sale de la
partida y la reproduce de nuevo; más tarde también la encuentras en la página **Partidas**. **Tú** traza tu daño infligido, daño
recibido, curación y Energía; **Equipos** traza la reserva de salud de cada equipo sobre su daño total. Las marcas bajo el eje del
tiempo muestran bajas, muertes, interrupciones, capturas y resurrecciones: señala una, o llega a ella con Tab, para leer qué pasó.
Pulsa una entrada de la leyenda para ocultar o mostrar su línea. En el móvil los gráficos quedan bajo las puntuaciones, que te
muestran a ti y a otros dos hasta que pulses **Mostrar todo**.

**Mis partidas**, en la página [Partidas](modes.md#registros-de-partidas), muestra tus últimas 50 partidas, de la más nueva a la más antigua: abre una para ver sus builds y, en **Estadísticas** y **Diagrama**, de nuevo sus puntuaciones y gráficos. Solo se guardan en este navegador, para tu clave de jugador actual.

## Alojar o unirse a una partida

Siempre estás en una sala: desde que se abre la página aloja una propia. La
sala es tu grupo: **Sala** en la barra superior, entre Clasificación y Música, abre
una ventana con el enlace de invitación, Abierta/Cerrada y Salir, y una lista
de quién está dentro; su insignia los cuenta.

- **Invitar:** pulsa **Copiar invitación** en la ventana de Sala y envía el
  enlace a tus amigos. Contiene la clave secreta de tu sala, así que
  compártelo solo con quien quieras dentro. Si tu navegador se niega a
  copiar, el enlace aparece seleccionado: cópialo a mano.
- **Abre tu sala** antes de que entren tus amigos: tu sala empieza
  **Cerrada** (un candado cerrado), y nadie puede entrar, ni con el enlace.
  Pulsa **Cerrada** en la ventana de Sala para abrirla: se convierte en una
  puerta abierta resaltada, **Abierta**, y cualquiera con el enlace puede
  entrar. Púlsala otra vez para cerrarla: los amigos que ya están se quedan y
  no entra nadie nuevo. Un invitado ve el candado y "Sala cerrada" en la
  ventana de Sala mientras está cerrada.
- **Unirse:** abre el enlace de invitación que te enviaron, en una pestaña
  nueva o pegado en la barra de direcciones de una ya abierta. **Unirse a una sala**, en la ventana Sala, también acepta el enlace pegado. Tu propia sala
  sigue abierta hasta que entras. Una vez dentro, la ventana dice **Sala**, y
  su **Salir** te devuelve a una sala propia nueva, con un enlace de invitación
  nuevo. Un enlace abierto en la pantalla de una sala o en una partida te pide
  volver antes al menú. Si se cae tu conexión, o recargas o vuelves a abrir la
  página, tu puesto se guarda 30 segundos y vuelves a ocuparlo.
- **Expulsar a alguien:** como anfitrión, pulsa la **×** junto al nombre de un
  jugador en la ventana de Sala, fuera de una partida. Se le dice que el
  anfitrión lo expulsó, recibe una sala propia nueva y no puede volver a la
  tuya mientras dure.
- **Cuando el anfitrión se va:** si el anfitrión pulsa **Salir** mientras el grupo está en la sala, sin buscar partida ni jugarla, el siguiente jugador de la lista pasa a ser el anfitrión y los demás seguís juntos, con el mismo modo, mapa, equipos y ajuste Abierta/Cerrada. Los bots no se quedan, y quienes expulsó el anfitrión anterior siguen fuera. Todos los que se quedan saben quién se fue y quién es ahora el anfitrión. Un anfitrión solo en la sala simplemente sale.
- **Comparte tu relay:** algunos amigos solo pueden llegar a ti a través de un
  relay TURN. Cuando un amigo que tiene uno te envía su enlace de relay, ábrelo
  y pulsa **Usar**: se convierte en tu relay, y se ofrece en cualquier sala en
  la que estés, no solo en las que alojas. Un jugador que no pueda llegar
  directamente al anfitrión entrará a través de él tras unos segundos, sin
  configurar nada. Cada jugador recibe su propio acceso, válido 1 hora y
  renovado mientras siga, con 8 jugadores por sala como mucho. **Opciones → relay
  (TURN)** lo muestra: un jugador que use así el relay lee ahí **Relay
  compartido por** y el nombre de quien lo comparte; mientras compartes, ahí
  dice **Compartiendo tu relay con** y cuántos jugadores. Para dejar de hacerlo, desmarca **Compartir mi relay con
  mis salas** en **Opciones → relay (TURN)**. Un relay que escribas ahí a mano
  solo es tuyo.
- **Tu grupo te acompaña:** si tenías amigos en tu sala, la barra superior
  pregunta antes (**Unirse** para ir, Esc para quedarte), y una vez dentro, te
  siguen a la sala de tu amigo. Quien no pueda entrar, porque esté llena o se
  haya cerrado entretanto, recibe una sala propia nueva y se le dice por qué.

**El anfitrión elige el modo** en la barra, y la pantalla de todos lo sigue;
los modos de un invitado están bloqueados. **Creador de personajes**,
**Creador de equipos** y **Partidas** están abiertos a todos, y abrir uno no
te saca de la sala. En la pantalla de un modo, únete a un equipo, y cuando
estén todos, el anfitrión pulsa **Empezar**; los bots ocupan los puestos
libres. La sala muestra a los jugadores por su nombre: juegas con el personaje
que reclamas en la Sala de equipo, así que no necesitas un personaje propio
para unirte. **Arena aleatoria** solo entra en cola si estás solo en tu sala:
sal del grupo o juega una Partida alojada. Juega el personaje elegido ahí; si
eliges otro, juegas con él desde la siguiente partida.

**Arena por equipos**, **Ascenso de los Héroes** y **GvG** solo ofrecen los
mapas de ese modo: **Arena por equipos**, los de Aniquilación, Recuento de
bajas y Aniquilación de sacerdote; **Ascenso de los Héroes**, los de Carrera
de reliquias, Rey de la colina y Puntos de captura; y **GvG**, los de Batalla
de gremios. **Partida alojada** ofrece todos los mapas, y su anfitrión elige uno sobre los equipos. Tus **Builds de
equipo** están solo en **Creador de equipos**, y no eliges ninguna antes de la
sala. En **Partida alojada**, cuando el anfitrión empieza, la sala abre la
[Sala de equipo](modes.md#sala-de-equipo): propón ahí una build de equipo, haz
clic en una carta, que muestra las armas y habilidades de cada miembro, para
votar por una, o vota por la carta **Aleatorio**, y luego haz clic en un
asiento para tomar uno de sus personajes. Cada paso espera a que todos los
jugadores lo hayan hecho.
Los asientos muestran a los jugadores y sus profesiones; el nombre de un
personaje se ve en la partida.

En **Arena por equipos** (2, 4 u 8 por bando, según el **Tamaño del equipo**
del anfitrión en la barra), **Ascenso de los Héroes** y **GvG** (8 por bando), tu sala es
un bando, tu grupo, y no hay Empezar, número de bots ni **Buscar partida**: la
Sala de equipo se abre en cuanto el anfitrión abre el modo, para cada jugador
del grupo, solo con builds de equipo de ese tamaño exacto; cada asiento que
nadie reclama es un bot. La barra sigue a su lado y es la salida: cualquier
otra entrada de ella sale de la sala y abre esa entrada. La búsqueda empieza sola en cuanto se elige la build
y cada jugador ha tomado un asiento: el grupo
entra en la cola, y el mismo anillo que gira a la izquierda de **Ayuda** lo
indica: su ventana nombra la cola (**Arena por equipos 2v2**, **Ascenso de los
Héroes · ronda 3**, **Gremio contra gremio**) con el tiempo esperado, y en
Arena por equipos cuántos equipos buscan, incluido el tuyo: \`2 equipos
buscando\`. Ahí solo el anfitrión tiene **Salir de la cola**. Si se cierra la
pestaña del anfitrión, el grupo sale de la cola al instante. Cuando aparece
otro equipo en cola del mismo modo, jugáis contra él en uno de los mapas del
modo, cada bando con sus builds, y luego volvéis a tu sala. El anfitrión puede salir desde la ventana del anillo en cualquier momento, y
el grupo vuelve a la votación de su Sala de equipo; un invitado que se va saca
de la cola a todo el grupo. Mientras no llega otro equipo, la ventana del anillo
cuenta 30 s hasta un **calentamiento**, en su botón **Empezar calentamiento ya**: una partida en tu propia sala
contra un equipo predefinido de bots al azar. No cuenta para nada, ni puntuación
ni Historial de partidas, y sigues en la cola todo el tiempo: el ☰ de la
partida se convierte en un anillo giratorio que lo indica, y el anfitrión
encuentra **Salir de la cola** primero en su lista. Cuando termina un
calentamiento te quedas en su resultado, y el siguiente empieza 10 s después;
**Volver a la sala** te lleva mientras tanto a la sala del grupo, aún en la cola.
Un calentamiento sigue a otro hasta que se encuentra un
equipo; entonces el calentamiento termina al instante y vas a tu partida. El
anfitrión puede pulsar **Empezar calentamiento ya** en vez de esperar; un
invitado ve el botón en gris. No hay calentamientos en
[Ascenso de los Héroes](modes.md#ascenso-de-los-héroes), que espera a un
equipo de tu ronda.

![Arena por equipos: las flechas del tamaño del equipo al pie de la barra y el equipo de tu sala para unirte](../img/team-arena-1.png)

## Tu nombre, etiqueta de gremio y capa

Abre **Opciones** con el ⚙ de la barra superior: su sección **jugador** tiene
lo que es tuyo juegues a lo que juegues. El juego te da un **Nombre** en tu
primera visita, como \`AshenWolf\`; escribe encima para cambiarlo. Si lo dejas
vacío, juegas como \`Jugador\`. Escribe una **Etiqueta de gremio** de 2 a 4 letras
o dígitos al lado, y todos la verán tras tu nombre, como \`Ente [VIBE]\`. Con una
etiqueta puesta, aparece debajo el diseñador de **Capa de gremio**: elige el
color que quieras para la capa y el ribete, dibuja un emblema, y tu cuerpo llevará la capa en
cada partida: cuelga de tus hombros cuando estás quieto, meciéndose un poco con el viento,
ondea detrás de ti cuando te mueves, más lejos cuanto más rápido vas, gira con
retraso cuando te giras y se balancea hacia delante cuando te detienes. Su emblema se ve en la espalda de la capa
siempre que tu figura da la espalda a la cámara. Tus personajes del menú también la
muestran. **Sin capa** te la quita. Un color demasiado cercano al azul de tu equipo o al rojo de tus rivales se aparta un poco de él al dibujarse, para que ninguna capa parezca un equipo.

Un cambio se aplica al instante a la sala en la que estás.

**Dibuja tu emblema.** La cuadrícula de 16×16 del emblema está siempre bajo los colores de la capa y del ribete. Elige un color o **Vacío**, y dibuja con el **Lápiz**, borra con el **Borrador** o rellena una zona con **Rellenar**. **Añadir color** da al emblema otro color, hasta 15, y el selector de color junto a ellos cambia el elegido, junto con todo lo dibujado en él. **Empezar desde** pone una de ocho formas en la cuadrícula con el color elegido. **Espejo** pinta a la vez la mitad izquierda y la derecha. **Borrar todo** vacía la cuadrícula y **Deshacer** retrocede un paso. La vista pequeña junto a la cuadrícula muestra el emblema tan grande como en una partida. Cada trazo se guarda al terminarlo. Las flechas y Espacio también dibujan con el teclado.

**Copiar enlace del gremio**, bajo el diseñador de capa, copia un enlace con tu etiqueta y tu capa. Quien lo abra verá **¿Unirte al gremio [VIBE]?**: **Unirme** le da tu etiqueta y tu capa, **No** no cambia nada. Cualquiera puede enviar un enlace así y nadie es dueño de una etiqueta, por eso el juego siempre pregunta antes.

## Idioma

El juego empieza en el idioma de tu navegador si lo tiene; si no, en inglés.
Elige otro en **Opciones → idioma**: la página se recarga en él, y lo conserva
a partir de entonces. Los nombres de habilidades, mapas y objetos están en
inglés por ahora. Mientras estés en una sala con otros, en una cola o en una
partida, la elección está bloqueada, porque la recarga te sacaría. Los nombres
de los jugadores se quedan como los escribieron.

## Ver una partida

En una sala con una partida en curso, quien no esté en un equipo puede pulsar
**Ver**. Ves toda la partida, los dos equipos, todo con **10 segundos de
retraso**, para que nadie que mire pueda chivar los movimientos del otro
equipo. No puedes moverte, seleccionar ni lanzar. La cámara sigue a un jugador:
**Tab** sigue al siguiente vivo, **Shift+Tab** al anterior, y el marco de
objetivo muestra a quién sigues. **Esc** o **Salir** te devuelve a la sala; la
partida sigue sin ti.

## Jugar en línea

El juego en línea es de igual a igual: los demás jugadores de tu partida ven
tu dirección IP.

## En una partida

- Haz clic en el suelo para caminar hasta allí, o muévete con **W A S D** o las
  flechas.
- Clic derecho en un enemigo para seleccionarlo, o pulsa **Tab** para el
  siguiente. Pulsa **Space**, o doble clic en el enemigo, para
  atacarlo.
- Tus ocho habilidades están en **1** a **8**, primero el hueco 1. También
  puedes hacer clic en una habilidad de la barra para usarla.
- **Esc** cancela lo que estás haciendo. Cada tecla se puede cambiar en
  **Opciones**, en controles; el preajuste VibeWars pone las habilidades en
  Q W E R y A S D F y el movimiento en las flechas. Están todas en
  [Controles](controls.md).

El botón [?], arriba a la derecha, vuelve a abrir esta Ayuda; en una partida
está en **☰**, arriba a la derecha.
`;export{e as default};
//# sourceMappingURL=getting-started-Bb4emteO.js.map