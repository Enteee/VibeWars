var e=`# Bots

Un **bot** es un jugador que el juego controla por ti. En una sala que
alojas, los bots ocupan todos los puestos libres, así que puedes practicar
o jugar con menos amigos.

## Quién juega como bot

Nadie añade bots: una sala solo muestra a sus personas. Cuando termina la
[Sala de equipo](modes.md#sala-de-equipo), cada bando juega la build de
equipo que eligió, y cada personaje que nadie reclamó lo juega un bot, con
el nombre de ese personaje. Un bando sin nadie juega un equipo predefinido
al azar, todo de bots. Quien se va durante la Sala de equipo deja su
personaje a un bot.

En la sala y en la Sala de equipo, un bot parece uno más. En la partida
lleva la etiqueta **BOT** en su placa de nombre, el marco de objetivo, la
ventana de grupo y el resumen de la partida. En un móvil, la ventana de
grupo quita la etiqueta y el comienzo del nombre que comparten los bots, así
que cada bot se lee como su número y su build.

Los bots duran una partida: al terminar, la sala vuelve a mostrar a sus
personas, y los bots de la siguiente partida se crean de nuevo.

## Cómo luchan los bots

Un bot cumple el papel que le da su build. El que lleva un arma cuerpo a
cuerpo es de **primera línea**: se acerca y ataca a su objetivo. El que
tiene dos o más curaciones o protecciones que puede lanzar a un aliado es
un **sanador**: se coloca detrás del aliado más herido, lejos de los
enemigos. Cuando dos o más enemigos se centran en un aliado, el sanador le
pone su protección antes de que llegue el golpe. El sanador guarda energía
suficiente para su curación o protección más barata, y solo gasta por
debajo de eso en un aliado en peligro real. Un bot con dos maleficios pone su
maleficio barato encima del importante, para que la eliminación de maleficios de
un enemigo quite primero el barato. Un bot con negación de energía quema la
energía del sanador enemigo, no la del Guerrero. Los demás bots son **a
distancia**: se mantienen donde alcanzan todos sus ataques, y se plantan a
luchar contra el enemigo que se acerca demasiado. Los bots a distancia y
los sanadores se mueven a donde menos enemigos pueden alcanzarlos, y usan
los pilares como cobertura. Un equipo se lanza contra cualquier enemigo a
su alcance que baje del 60% de salud, para rematarlo. En Rey de la colina,
mientras tu equipo no controla el altar, el Héroe Fantasmal del otro equipo
sobre el altar va incluso antes. En un equipo de bots, un bot que se
adelanta mucho a su equipo espera al resto antes de seguir. Los bots de tu
equipo, en cambio, se quedan contigo: los de primera línea un paso por
delante, los de a distancia a tu lado, los sanadores detrás, y te siguen
adonde vayas. Cuando llevas un rato quieto, siguen jugando como lo haría un
equipo de bots.
Mientras estés activo, un bot al que un combate aleje de ti vuelve contigo, salvo que esté muy herido o tenga un enemigo encima.
Un bot de primera línea se vuelve contra un enemigo que ataca al sanador o a los lanzadores de su equipo, salvo que esté a punto de rematar a su propio objetivo.
Un bot con un hechizo de área lo lanza donde tres o más enemigos están juntos, salvo que el equipo esté rematando a un enemigo o siguiendo un objetivo marcado.
Un bot con una habilidad que lisia o ralentiza la usa contra un enemigo a su lado, o contra uno que ataca al sanador o a los lanzadores de su equipo, antes que contra el objetivo del equipo.

Contra un equipo con habilidades de área, los bots a distancia y los sanadores se mantienen separados, para que una explosión no alcance a dos de ellos. Nunca renuncian a la cobertura para hacerlo.

Un bot a distancia o un sanador al que un enemigo se le acerca demasiado se repliega primero hacia su bot de primera línea más cercano, si hay uno lo bastante cerca, y lucha allí. Un atacante cuerpo a cuerpo ralentizado, por ejemplo lisiado, no puede seguirle el ritmo, así que ante él retrocede entre disparos en su lugar.

Un bot bajo un maleficio que castiga atacar o lanzar hechizos, como Empathy o Backfire, deja de hacerlo hasta que el maleficio termina.

Los arqueros y lanceros toman el terreno elevado cuando es seguro.
Un bot al que atacan dos enemigos, o que está por debajo de la mitad de su salud y la pierde rápido, se oculta de su vista hasta tres segundos: tras un muro, bajo una plataforma o en terreno elevado.
Si no hay ningún enemigo cerca, un bot acciona la palanca que abre un camino más corto hacia los enemigos. Dos bots también derriban un muro que oculta un camino mucho más corto, golpeándolo con sus armas.

Los bots de daño guardan sus golpes fuertes, habilidades de ataque y
hechizos de daño, y los lanzan a la vez contra el objetivo del equipo, para
que el daño llegue de golpe y no poco a poco, donde un sanador lo
desharía: el hechizo más lento sale primero, y uno más rápido tanto más
tarde como rápido sea. Mientras tanto siguen golpeando y lanzando sus
maleficios y condiciones. Un bot espera a sus compañeros cuatro segundos
como mucho, y no espera nada para rematar a un enemigo por debajo del 30%
de salud. Si el objetivo tiene un encantamiento protector como Protective
Spirit o Aegis, un bot con una habilidad que quite encantamientos, como
Strip Enchantment, se lo quita primero, y los demás guardan sus golpes
hasta entonces. Si nadie en el equipo puede quitar encantamientos, los bots
dejan al enemigo protegido y pasan a otro hasta que el encantamiento acabe.

Un bot muy herido que va perdiendo su lucha se retira detrás de su sanador,
o a su base, y descansa fuera de alcance hasta recuperar casi toda su salud.

Un bot solo resucita a un aliado caído cuando los enemigos no están encima
del cuerpo, hay cerca más de los suyos que de los otros, y nunca mientras
un enemigo cercano lo tiene a él de objetivo.

Los bots esquivan cerca de la mitad de los disparos de habilidad dirigidos
a ellos, como un Fireball o la flecha de una habilidad de ataque, así que
detenerse o girar les funciona igual que a ti.

Los bots rodean el suelo en llamas y otras zonas dañinas cuando el rodeo no
es mucho más largo, y salen de cualquiera en la que se encuentren.
También salen del área dañina de un rival, como un pozo, una guarda contra ellos o una tormenta, y luchan desde su borde.

Un bot con una interrupción la reserva para los lanzamientos que importan:
primero una resurrección o un Héroe Fantasmal reclamando el altar, después
una curación o una protección, una habilidad de élite o un golpe fuerte,
como una habilidad de ataque o un hechizo de daño. Deja pasar todo lo demás,
y también un simple golpe de arma. Como un jugador, falla más o menos uno de
cada cuatro de esos lanzamientos.

Un bot tarda un instante humano, una fracción de segundo, en reaccionar a
lo que pasa, así que una interrupción rápida o una esquiva tardía pueden
ganarle.

Cuando nadie de tu equipo tiene un objetivo marcado, uno de tus bots
marca al enemigo en el que se centran tus bots, igual que harías tú: ves
el marcador y el nombre del bot, así que puedes unirte. La marca de un
bot solo muestra adónde van los bots; aun así protegen a un compañero y
rematan a un enemigo moribundo. Tu marca siempre gana: todos los bots
del equipo se centran en tu objetivo, ningún bot reemplaza tu marca, y
los bots solo vuelven a marcar cuando su objetivo ha muerto o se ha ido.

En una lucha de tres equipos, los bots combaten a un equipo enemigo cada
vez: el que los ataca o, si nadie lo hace, el equipo más herido a su
alcance. Siguen con ese equipo hasta que otro les eche claramente más
jugadores encima, y no cargan contra un equipo fresco mientras otro los
ataca. Un objetivo marcado por su equipo va primero, sea del equipo que
sea. Solo cuentan los jugadores: el fantasma o los guardias de un equipo
que estén cerca no hacen que los bots se vuelvan contra ese equipo.

## Batalla de gremios

En una Batalla de gremios, los bots juegan por la bandera y el Señor del
Gremio. Un bot de cada equipo, nunca un sanador, va a por la bandera del
equipo y la planta en la base de bandera; si muere, otro toma el relevo.
Un bot te deja la bandera cuando estás a punto de cogerla tú, y te sigue
mientras la llevas. Los bots devuelven a su base una bandera enemiga
caída cuando no hay ningún enemigo cerca. Van a por el Señor del Gremio
enemigo cuando su equipo tiene dos o más jugadores de ventaja, o pasados
20 minutos si su equipo no ha hecho a ese Señor más daño del que el
enemigo ha hecho al suyo. Cuando atacan a tu propio Señor del Gremio,
los bots vuelven a defenderlo.

## Arena aleatoria

Una Arena aleatoria no tiene bots: cada puesto es un jugador real, y
esperas hasta que haya suficientes en la cola.
`;export{e as default};
//# sourceMappingURL=bots-BqiA9yEA.js.map