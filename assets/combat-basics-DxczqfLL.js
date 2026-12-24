var e=`# Fundamentos del combate

## Salud y energía

Empiezas con 480 de **salud** y 20 de **energía**, y tu armadura añade
energía: nada para un Guerrero, 5 para un Guardabosques, un Asesino o un
Derviche, 10 para todos los demás. Un Staff añade 10 más mientras lo
empuñas. La armadura de un Derviche añade además 25 de salud. Las runas y la moral cambian ambas. Las habilidades cuestan energía, y esta vuelve sola, despacio.
Los ![Guerrero](../../../apps/web/public/icons/profession/warrior.svg) **Guerreros** y los ![Paragón](../../../apps/web/public/icons/profession/paragon.svg) **Paragones** la recuperan más lento, los ![Guardabosques](../../../apps/web/public/icons/profession/ranger.svg) **Guardabosques** algo más
rápido y todos los demás, lo más rápido.

Las flechas de tus barras son **marcas**: cada una es salud o energía que
vuelve, o que se pierde, un poco cada segundo. ![Sangrado](../../../apps/web/public/icons/status/bleeding.svg) **Sangrado**, ![Quemadura](../../../apps/web/public/icons/status/burning.svg) **Quemadura** y ![Veneno](../../../apps/web/public/icons/status/poison.svg) **Veneno**
quitan salud; Regeneration y los hechizos de curación la dan. Tras 5
segundos fuera de combate, tu salud empieza a volver sola, y más rápido
cuanto más tiempo sigas fuera.

Tu barra de Salud está a la izquierda de tu barra de Energía, y solo las tuyas muestran números. Cualquier otra barra, en la ventana del grupo y en el marco del objetivo, muestra solo el relleno, la profesión y el nombre dentro y marcas en su extremo derecho: un triángulo amarillo hacia arriba si está encantado, uno morado hacia abajo si está maldito, uno marrón hacia abajo bajo una condición y una espada dorada bajo un hechizo de arma.

## Adrenalina

Los ![Guerrero](../../../apps/web/public/icons/profession/warrior.svg) **Guerreros**, los ![Paragón](../../../apps/web/public/icons/profession/paragon.svg) **Paragones** y otros tienen habilidades que cuestan
**adrenalina** en vez de energía. Cada una se carga por su cuenta: cada
golpe de arma que conectas les da un impacto a todas, y recibir un golpe
fuerte también. Usar una la vacía y quita un impacto a las demás. Tras 25
segundos fuera de combate, todas se vacían.

## Usar una habilidad

Una habilidad puede tardar un momento en **lanzarse**, y luego necesita un
tiempo de **recarga** antes de poder usarla otra vez. Si tu objetivo está
fuera de alcance, primero caminas hasta él. Moverte, o Esc, cancela un
lanzamiento: la energía se pierde, pero la habilidad no entra en recarga.
Tras cualquier habilidad con tiempo de lanzamiento, salvo una ![Habilidad de ataque](../../../apps/web/public/icons/skill-type/attack.svg) **habilidad de ataque**, hay una breve pausa en la que no puedes actuar.

Una habilidad que pulsas mientras usas otra, o en esa pausa, queda **en
cola**: va después, y su hueco parpadea hasta entonces. Solo espera una;
pulsar otra la sustituye. Moverte, Esc, una interrupción o un derribo la
descartan.

Los ![Grito](../../../apps/web/public/icons/skill-type/shout.svg) **gritos** y ![Postura](../../../apps/web/public/icons/skill-type/stance.svg) **posturas** nunca van a la cola: salen al instante, incluso
mientras lanzas otra habilidad, en esa pausa o derribado. El lanzamiento
sigue. Usados así, no te hacen caminar: fuera de alcance, se rechazan.

## Interrupciones y derribo

Una **interrupción** detiene la habilidad de un enemigo mientras la lanza.
Su energía se gasta y la habilidad entra en recarga; algunas interrupciones
además bloquean la habilidad un tiempo. Si interrumpes demasiado pronto o
demasiado tarde, no pasa nada.

Los lanzamientos de cada profesión tienen su propio sonido; escucha los de tu objetivo.
Los bloqueos, los derribos, las condiciones y los hechizos fallidos también
tienen su propio sonido.

La mayoría de las interrupciones también detienen un ataque normal a medio
golpe: ese golpe no llega nunca y el ataque vuelve a empezar. Un enemigo que
aún camina hacia su objetivo no tiene nada que interrumpir. Una interrupción
cuya carta dice "una habilidad" o "un hechizo" no afecta a un ataque normal.

Algunas ![Postura](../../../apps/web/public/icons/skill-type/stance.svg) **posturas**, como Mantra of Concentration, detienen una interrupción
dirigida a ti. Ninguna detiene un derribo.

**Derribado**, no puedes moverte, atacar ni usar una habilidad durante un
momento, salvo un ![Grito](../../../apps/web/public/icons/skill-type/shout.svg) **grito**, una postura u otra habilidad sin tiempo de lanzamiento, y el lanzamiento en curso falla.

## Condiciones, maleficios y encantamientos

Las **condiciones** te dañan hasta que se agotan o se eliminan:

| Condición                                                                                             | Qué hace                                                                       |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| ![Sangrado](../../../apps/web/public/icons/status/bleeding.svg) **Sangrado**                          | quita salud                                                                    |
| ![Quemadura](../../../apps/web/public/icons/status/burning.svg) **Quemadura**                         | quita salud rápido                                                             |
| ![Veneno](../../../apps/web/public/icons/status/poison.svg) **Veneno**                                | quita salud                                                                    |
| ![Enfermedad](../../../apps/web/public/icons/status/disease.svg) **Enfermedad**                       | quita salud, y se contagia a los cuerpos de tu misma clase que estén a tu lado |
| ![Lisiado](../../../apps/web/public/icons/status/crippled.svg) **Lisiado**                            | te mueves a la mitad de velocidad                                              |
| ![Ceguera](../../../apps/web/public/icons/status/blind.svg) **Ceguera**                               | la mayoría de tus ataques fallan                                               |
| ![Debilidad](../../../apps/web/public/icons/status/weakness.svg) **Debilidad**                        | tus golpes de arma son mucho más débiles                                       |
| ![Armadura agrietada](../../../apps/web/public/icons/status/cracked-armor.svg) **Armadura agrietada** | menos armadura                                                                 |
| ![Herida profunda](../../../apps/web/public/icons/status/deep-wound.svg) **Herida profunda**          | menos salud máxima, y la curación funciona menos                               |
| ![Aturdido](../../../apps/web/public/icons/status/dazed.svg) **Aturdido**                             | hechizos lentos; cualquier ataque los interrumpe                               |

Los esbirros (salvo el Gólem de carne), los fantasmas y los espíritus no sangran, no se envenenan ni enferman, y los espíritus no reciben ningún maleficio ni ninguna condición salvo **Quemadura**.

Los ![Maleficio](../../../apps/web/public/icons/skill-type/hex.svg) **maleficios** te los lanzan los enemigos; los ![Encantamiento](../../../apps/web/public/icons/skill-type/enchantment.svg) **encantamientos**, tú
o tus aliados. Cada uno se elimina con su propio tipo de habilidad. Algunos
encantamientos son **mantenidos**: duran hasta que los terminas, y cuestan
una marca de energía mientras siguen. Haz doble clic en su icono, o dale el
foco y pulsa Enter o Supr, para terminar uno.

Algunas habilidades dejan de funcionar mientras estás encantado, y vuelven
a funcionar cuando dejas de estarlo. Una habilidad que dura tus "próximos N
ataques" cuenta cada ataque, así que un fallo o un bloqueo gasta uno igual
que un acierto.

## Armadura y daño

Los ![Guerrero](../../../apps/web/public/icons/profession/warrior.svg) **Guerreros** y los ![Paragón](../../../apps/web/public/icons/profession/paragon.svg) **Paragones** llevan la mayor armadura; los ![Guardabosques](../../../apps/web/public/icons/profession/ranger.svg) **Guardabosques**, ![Asesino](../../../apps/web/public/icons/profession/assassin.svg) **Asesinos**
y ![Derviche](../../../apps/web/public/icons/profession/dervish.svg) **Derviches**, menos; los lanzadores, la que menos. La armadura reduce el daño
de arma, elemental, de caos y oscuro. El daño sagrado, de sombra y sin tipo,
la pérdida de salud y el robo de vida la ignoran. Solo los golpes de arma
pueden ser críticos. Algunos encantamientos hacen a su portador inmune a los
golpes críticos.

## Muerte, resurrección y moral

En la mayoría de los modos, los muertos siguen caídos hasta que un aliado
los **resucita** con una habilidad, como Resurrection Signet, que puede
llevar cualquiera. Algunos modos devuelven a los muertos en oleadas, o por
sí solos; consulta [Modos](modes.md).

Mientras estás muerto, una línea bajo el marcador cuenta atrás hasta que
vuelvas, o te dice que esperes a que te resuciten. La ventana del grupo
muestra la cuenta atrás junto a cada aliado muerto.
Tus habilidades siguen recargándose mientras estás muerto.

Cada muerte te cuesta un 15% de **moral**, hasta -60%: tu salud y energía
máximas bajan con ella. Cada enemigo que mata tu equipo recupera un 2%,
hasta 0. En una Batalla de gremios, controlar la base de bandera la sube por
encima de eso, hasta +10%.
`;export{e as default};
//# sourceMappingURL=combat-basics-DxczqfLL.js.map