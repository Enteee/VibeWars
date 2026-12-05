var e=`# Skills en builds

Een **build** is wat een personage meebrengt naar een gevecht: twee klassen,
acht skills en de attribuutpunten daarachter. Open er een met **Bewerken** in
het hoofdmenu, of **Nieuw personage**.

## Klassen

Er zijn er tien: ![Krijger](../../../apps/web/public/icons/profession/warrior.svg) **Krijger**, ![Jager](../../../apps/web/public/icons/profession/ranger.svg) **Jager**, ![Monnik](../../../apps/web/public/icons/profession/monk.svg) **Monnik**, ![Necromancer](../../../apps/web/public/icons/profession/necromancer.svg) **Necromancer**, ![Mesmer](../../../apps/web/public/icons/profession/mesmer.svg) **Mesmer**, ![Elementalist](../../../apps/web/public/icons/profession/elementalist.svg) **Elementalist**,
![Sluipmoordenaar](../../../apps/web/public/icons/profession/assassin.svg) **Sluipmoordenaar**, ![Ritualist](../../../apps/web/public/icons/profession/ritualist.svg) **Ritualist**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** en ![Derwisj](../../../apps/web/public/icons/profession/dervish.svg) **Derwisj**. Je **primaire** klasse is wat je bent:
de skills ervan, en het **primaire attribuut** (gemarkeerd met ★), dat alleen
een primaire klasse krijgt. Je **secundaire** klasse leent je zijn skills, maar
niet zijn primaire attribuut.

## De skillbalk

De balk heeft **acht vakken**. Er past maar één **elite**-skill (gouden rand) op
een balk: rust je een tweede uit, dan vervangt die de eerste. Druk op **×** op
een vak om het leeg te maken.

![Betovering](../../../apps/web/public/icons/skill-type/enchantment.svg) **Flash-betoveringen** (![Derwisj](../../../apps/web/public/icons/profession/dervish.svg) **Derwisj**) zijn direct: als je er een gebruikt, behoud je
je zwaai en je pas, dus je kunt ze tussen je klappen door gebruiken. Elke zet
je andere flash-betoveringen 1 seconde uit.

![Vorm](../../../apps/web/public/icons/skill-type/form.svg) **Vormen** (de vijf Derwisj-Avatars: Balthazar, Dwayna, Grenth, Lyssa en
Melandru) veranderen je voor meer dan een minuut. Een vorm is geen betovering,
dus niemand kan hem wegstrippen, en je kunt in één vorm tegelijk zijn. Eén
gebruiken schakelt hem 45 seconden uit. Als een vorm eindigt, stop je met wat
je deed: je aanval, je looppad en elke skill die je aan het activeren was. Druk
opnieuw op een bewegingstoets om verder te lopen.

**Sommige schoten schakelen je andere aanvallen uit.** Focused Shot en Needling
Shot vliegen sneller dan een pijl zou moeten, maar elk schot dat raakt, zet je
andere ![Aanvalsskill](../../../apps/web/public/icons/skill-type/attack.svg) **aanvalsskills** een paar seconden uit. ![Spreuk](../../../apps/web/public/icons/skill-type/spell.svg) **Spreuken** hebben er geen last van.

## Attributen

Je hebt **200 punten** te besteden. Elke rang van een attribuut kost meer dan de
vorige, tot rang 12; de rij laat zien wat de volgende kost. Twaalf, twaalf en
drie besteedt alles. Runen en hoofddeksels kunnen er nog tot vier rangen
bovenop doen; zie [Uitrusting](equipment.md). Het attribuut verhogen dat een
skill gebruikt, maakt die sterker: getallen die met het attribuut meegroeien,
staan groen en vet, bij je huidige rangen inclusief runen en hoofddeksels.

In een gevecht kunnen je rangen een tijdje veranderen. ![Zwakte](../../../apps/web/public/icons/status/weakness.svg) **Zwakte** haalt er van
elk één af. Sommige ![Vloek](../../../apps/web/public/icons/skill-type/hex.svg) **vloeken** zetten de attributen van een vijand op 0, en
Master of Magic zet je elementaire op 13: een zo gezette rang gaat boven runen
en Zwakte. Met Signet of Illusions gebruiken je volgende ![Spreuk](../../../apps/web/public/icons/skill-type/spell.svg) **spreuken** van andere
attributen je Illusion Magic-rang. Sommige skills verhogen je attributen een
tijdje of voor je volgende spreuken, zoals Glyph of Elemental Power en Ritual
Lord doen, zelfs een die je op 0 liet staan; een gezette rang, zoals die van
Master of Magic, wint van zo'n boost.

## Echoes

De ![Echo](../../../apps/web/public/icons/skill-type/echo.svg) **echoes** van een ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** zijn lange buffs op één bondgenoot. Een
**refrain** vernieuwt zich tot zijn volle duur, en een **finale** treedt in
werking, telkens als een ![Chant](../../../apps/web/public/icons/skill-type/chant.svg) **chant** of een ![Kreet](../../../apps/web/public/icons/skill-type/shout.svg) **kreet** op die bondgenoot eindigt. Een chant
of kreet die opnieuw wordt toegepast voordat hij eindigt, is niet geëindigd.
Niets verwijdert een echo: hij eindigt als hij afloopt of als zijn drager
sterft. De meeste kunnen geen geest als doelwit nemen.

## Skills die een andere skill worden

Sommige ![Mesmer](../../../apps/web/public/icons/profession/mesmer.svg) **Mesmer**-skills zetten een tijdje een andere skill in hun eigen vak.
![Arcane Echo](../../../apps/web/public/icons/status/arcane-echo.svg) **Arcane Echo** en ![Echo](../../../apps/web/public/icons/status/echo.svg) **Echo** kopiëren de volgende skill die je gebruikt. **Inspired
Enchantment** en **Inspired Hex** worden 20 seconden lang de skill die de
![Betovering](../../../apps/web/public/icons/skill-type/enchantment.svg) **betovering** of ![Vloek](../../../apps/web/public/icons/skill-type/hex.svg) **vloek** castte die ze verwijderden. **Arcane Thievery** wordt de
![Spreuk](../../../apps/web/public/icons/skill-type/spell.svg) **spreuk** die hij bij je vijand heeft uitgeschakeld, zolang die uitschakeling duurt.
De kopie heeft zijn eigen oplaadtijd. Als hij eindigt, komt de originele skill
terug en begint die zijn eigen oplaadtijd, en een cast van de kopie die nog
bezig is, mislukt. Een status die door een geest of door een andere status is
gezet, kan niet gekopieerd worden, al geeft het verwijderen je nog wel de
Energie.

## Wells en glyphs

De ![Well](../../../apps/web/public/icons/skill-type/well.svg) **wells** van een ![Necromancer](../../../apps/web/public/icons/profession/necromancer.svg) **Necromancer** gebruiken het dichtstbijzijnde lijk. Is er geen
in de buurt, dan offert een well in plaats daarvan 66% van je Gezondheid en
verschijnt hij waar jij staat.

De ![Glyph](../../../apps/web/public/icons/skill-type/glyph.svg) **glyphs** van een ![Elementalist](../../../apps/web/public/icons/profession/elementalist.svg) **Elementalist** veranderen je volgende ![Spreuk](../../../apps/web/public/icons/skill-type/spell.svg) **spreuk**: die kan niet
onderbroken worden, cast direct, laadt meteen op, of kost minder. Een nieuwe
glyph vervangt de vorige.

## Interventies

Een skill die reageert op "de volgende keer dat schade de Gezondheid onder N%
brengt" reageert op elke klap of levensdiefstal die je levend en onder de grens
laat, zelfs als je er voor de treffer al onder zat, en nooit op gezondheid die
je offert of verliest aan degeneratie. Bescherming tegen dodelijke schade, zoals
![Judge's Intervention](../../../apps/web/public/icons/status/judges-intervention.svg) **Judge's Intervention**, laat de hele fatale klap wegvallen: geen schade, geen
dood. ![Trouwe tussenkomst](../../../apps/web/public/icons/status/faithful-intervention.svg) **Trouwe tussenkomst** en ![Illusie van zwakte](../../../apps/web/public/icons/status/illusion-of-weakness.svg) **Illusie van zwakte** hebben geen duur: ze duren
tot schade, een strip of de dood ze beëindigt, en genezen je ondertussen.

## De bibliotheek

De skillbibliotheek toont elke skill die je twee klassen kunnen gebruiken,
gegroepeerd op attribuut. Zoek op naam en tekst naast de knop **Filters**.
Filters opent een venster waarin je skilltypes of **Alleen elite** kiest om de
lijst in te perken; **Klaar**, Esc of een klik erbuiten sluit het. De knop telt
wat er aan staat (**Filters · 2**), en elk filter staat ernaast als label: klik
op een label om dat filter uit te zetten, of op **clear** om ze allemaal uit te
zetten. Skills van andere klassen wachten, ingeklapt, onder **Andere klassen**.

De attribuutgroepen beginnen ingeklapt: klik op de naam van een groep om hem te
openen. Een zoekopdracht of filter opent elke groep waarin iets gevonden wordt.

Naast de editor (op een smal scherm eronder) kun je op het **trainingsveld** je
balk uitproberen op oefendoelen voor een match. Het logboek toont elke skill
die jij of een bot gebruikt, de adrenaline die je krijgt, en een skill zonder
effect, met waarop die wachtte. Sommige doelen bewegen: in **Moving targets**
loopt er een rondje, vlucht er een van je weg en achtervolgt er een je. De
meter telt de schade en genezing van je geesten, dienaren en pet als die van
jou.

## Itemspreuken

De ![Itemspreuk](../../../apps/web/public/icons/skill-type/item-spell.svg) **itemspreuken** van een ![Ritualist](../../../apps/web/public/icons/profession/ritualist.svg) **Ritualist** leggen de **as** van een geest in je
handen: een bonus zolang je hem vasthoudt, en een **drop-effect** als hij valt.
Hij valt als hij afloopt, als je sterft, als je op **As neerleggen** boven je
Gezondheid-balk drukt, een andere itemspreuk cast, shadow stept, van wapen
wisselt of een vlag of relikwie opneemt. Je handen zijn vol zolang je hem
vasthoudt: geen aanvallen en geen ![Aanvalsskill](../../../apps/web/public/icons/skill-type/attack.svg) **aanvalsskills**, maar je loopt op volle snelheid
en cast nog gewoon ![Spreuk](../../../apps/web/public/icons/skill-type/spell.svg) **spreuken**. Niets verwijdert as; elk einde is een val.

## Shadow steps

Een **shadow step** verplaatst je meteen, zonder ertussen te lopen. De meeste
brengen je naar je doelwit; sommige brengen je terug naar waar je ze castte als
ze eindigen, zoals Shadow of Haste en Shadow Walk doen. ![Recall](../../../apps/web/public/icons/status/recall.svg) **Recall** brengt je
pas naar zijn bondgenoot als hij eindigt, en schakelt al je skills 3 seconden
uit. **Swap** ruilt van plaats met een van de geesten of dienaren van je kant.

## Builds delen

In het menu **⋯** van de editor geeft **Delen** je build als een regel tekst, en
**Delen als GW1-code** als een GW1-sjablooncode. Druk op **Kopiëren** en stuur
hem door.

Om er een te laden, kies je onder **⋯** **GW1-code laden**, plak je de code en
druk je op **Laden**. Lukt laden niet, dan staat onder het veld waarom. Als
snelkoppeling kun je een code ook overal in de editor plakken buiten een
tekstveld. Beide soorten codes werken op beide manieren. Een GW1-skill die
VibeWars nog niet heeft, komt binnen als een leeg vak. De build is van jou zodra
je op **Opslaan** drukt.

**Opslaan** bewaart je build en brengt je terug naar waar je vandaan kwam.
**Esc** vertrekt zonder op te slaan, en vraagt eerst als je iets gewijzigd hebt.
**Delen**, **GW1-code laden**, **Kopiëren** en **Wissen** staan onder **⋯**.

Een build met een probleem kun je niet opslaan, en het trainingsgebied start er niet mee. Komt zo'n build toch in een wedstrijd, dan speel je daar een starterbuild, en een melding zegt waarom.

Een teamcode laad je in plaats daarvan op **Teambouwer**: plak hem daar ergens, of
open een teambuild en gebruik zijn **⋯** → **Team laden**.

## Teambuilds

Een **teambuild** is een team met eigen personages, gemaakt op **Teambouwer** en
apart gehouden van je eigen personages. Elk is daar een kaart, en alleen daar:
**Nieuwe teambuild** maakt er een, een daar geplakte teamcode laadt er een die met je is
gedeeld, en een klik op een kaart, of op **Bewerken**, opent die. Je stelt er een voor in de [Teamlobby](modes.md#teamlobby).

Elke teambuild heeft een grootte, 2v2, 4v4 of 8v8 (er zijn geen 1v1-teambuilds):
de **Teamgrootte** in de zijbalk. Teambouwer toont de teambuilds van de daar
gekozen grootte, en **Nieuwe teambuild** maakt er een van die grootte. De
grootte van een teambuild staat vast: de editor toont die vergrendeld, en om een
andere grootte te spelen, maak je een andere teambuild. Een geplakt team houdt
zijn grootte, en de zijbalk schakelt erop over.

Een teambuild heeft altijd zoveel leden als zijn grootte: een nieuwe begint met
een leeg personage op elke plek. Je voegt nooit een lid toe of verwijdert er een,
je vervangt er een. Elke rij toont het personage van het lid met de wapens die
het vasthoudt, een stip voor elke wapenset als het er meer dan één heeft, zijn
maximale Gezondheid en Energie, en zijn acht skills; sleep een rij aan zijn ⠿ om
de volgorde te wijzigen. Houd **Shift** ingedrukt als je een rij op een ander
lid laat vallen om in plaats daarvan zijn hele build naar dat lid te kopiëren; de
rij die je sleepte blijft zoals hij was.
Het paneel rechts is de bibliotheek van de
Personagebouwer, met een tab **Mijn personages** voor **Skills** en **Uitrusting**.
Sleep op **Mijn personages** een van je personages op een lid, of tik erop en dan
bij een lid op **Hier plaatsen**, om van dat lid een kopie ervan te maken. Tik er
nog eens op, of druk op Esc, om het los te laten. Een kopie is van het team zelf: als je hem wijzigt, of het
personage waar hij vandaan komt, blijft de andere zoals hij was. Andersom sleep je een
lid op **Mijn personages**, of op de tab ervan, om het als nieuw eigen personage
op te slaan; is de naam al bezet, dan krijgt het " (copy)", en het team houdt
het lid zoals het is.
Op **Skills**
toont de skillbibliotheek de skills van het lid waarop je het laatst klikte;
sleep er een op het vak van een lid om hem daar uit te rusten. Op de eigen balk
van dat lid verplaatst een skill die er al op staat naar het vak. Een drop die
een lid niet kan nemen, een skill van een andere klasse of een die al op de balk
van een ander lid staat, krijgt een gestippeld vak en de reden, en doet niets.
Sleep een skill die al op de balk van een lid staat op een willekeurig vak om
hem daarheen te verplaatsen, waarbij hij van plaats ruilt met wat er staat; houd
**Shift** ingedrukt als je hem op een ander lid laat vallen om hem in plaats
daarvan te kopiëren. Een balk houdt nog steeds één elite en geen skill dubbel,
dus een drop die dat zou breken, wordt op dezelfde manier geweigerd. De skills
van elk lid staan als pictogrammen; beweeg over een pictogram voor details, klik
erop om elke kopie in het team te vinden.
De **▼** van een lid opent het ter plekke (**▲** sluit het), onder zijn rij: zijn
klassen, naam, attribuutrangen, skillbalk en uitrusting wijzig je daar direct.
Net als in de Personagebouwer klik je op een van zijn balkvakken en zet
**Uitrusten** een skill in dat vak; zonder keuze gaat hij naar het eerste lege
vak. **Uitrusting** bevat de wapens en nevenhanden van het geopende lid, en is er
alleen zolang er een open is: klik er een aan om hem uit te rusten, of sleep hem
naar zijn handen. Er is één lid tegelijk open; **Esc** sluit het. Een nieuwe
klasse laat de skills en rangen vallen die ze niet kan gebruiken, met
**Ongedaan**.
Druk op de naam van een lid, of zijn **✎**-knop, om het in de
build-editor te bewerken; zijn **Opslaan** zet het terug in het team, en de eigen
**Opslaan** van het team bewaart alles en brengt je terug naar Teambouwer.
**Esc** vertrekt zonder op te slaan, en vraagt het eerst. **Delen**,
**Team laden**, **Kopiëren** en **Wissen** van het team staan onder **⋯**.
**Team laden** opent daar het geladen team in plaats van dit team.
Je kunt een team op elk moment opslaan, problemen en al, maar alleen een team
zonder problemen kan worden voorgesteld in een Teamlobby: een kaart zegt **Niet
speelbaar** en waarom, en een team zonder naam staat als **Naamloos team**.
Je eerste start rolt één kant-en-klaar team uit op de gekozen grootte, 4v4 tenzij
je die veranderde, gemarkeerd met **Random**: zijn **Opnieuw** wisselt het om
voor een ander, en **Klonen** geeft je een kopie om te bewerken.
Elke teambuild heeft een grootte, 2v2, 4v4 of 8v8 (er zijn geen 1v1-teambuilds):
de **Teamgrootte** in de zijbalk. Teambouwer toont de teambuilds van de daar
gekozen grootte, en **Nieuwe teambuild** maakt er een van die grootte. De
**Teamgrootte** in de editor verandert die: een kleinere grootte laat de laatste
leden vallen, een grotere voegt lege toe, en Opslaan zet de zijbalk op de grootte
waarmee hij is opgeslagen. Een geplakt team houdt zijn grootte, en de zijbalk
schakelt erop over.
`;export{e as default};
//# sourceMappingURL=skills-and-builds-h2mzocAy.js.map