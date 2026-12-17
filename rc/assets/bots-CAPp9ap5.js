var e=`# Bots

Een **bot** is een speler die het spel voor je speelt. In een lobby die jij
host, spelen bots elke plek die niemand neemt, zodat je kunt oefenen, of met
minder vrienden kunt spelen.

## Wie een bot speelt

Niemand voegt bots toe: een lobby toont alleen zijn mensen. Als de
[Teamlobby](modes.md#teamlobby) eindigt, speelt elke kant de Teambuild die hij
koos, en elk personage dat niemand claimde, wordt door een bot gespeeld, onder
de naam van dat personage. Een kant waar niemand op staat, speelt een
willekeurig kant-en-klaar team, allemaal bots. Wie tijdens de Teamlobby
vertrekt, laat zijn personage aan een bot over.

In de lobby en de Teamlobby ziet een bot er net zo uit als iedereen. In de
match staat er **BOT** bij op zijn naamplaatje, het doelwitvenster, het
groepsvenster en de matchsamenvatting. Op een telefoon laat het groepsvenster
de tag en het begin van de naam dat alle bots delen weg, zodat je van elke bot
alleen zijn nummer en build leest.

Bots worden voor één match gemaakt: zodra die voorbij is, toont de lobby weer
zijn mensen, en de bots van de volgende match worden opnieuw gemaakt.

## Hoe bots vechten

Een bot speelt de rol die zijn build hem geeft. Een bot met een melee-wapen is
**frontlinie**: hij gaat erop af en valt zijn doelwit aan. Een bot met twee of
meer genezingen of beschermingen die hij op een bondgenoot kan casten, is een
**healer**: hij staat achter de bondgenoot die het meest gewond is, weg van de
vijanden. Als twee of meer vijanden zich op één bondgenoot richten, geeft een
healer die bondgenoot zijn bescherming voordat de klap aankomt. Een healer
houdt genoeg Energie achter voor zijn goedkoopste genezing of bescherming, en
gaat daar alleen onder voor een bondgenoot in echt gevaar. Een bot met twee
vloeken legt zijn goedkope vloek over zijn belangrijke, zodat de
vloekverwijdering van een vijand eerst de goedkope weghaalt. Een bot met
energieontzegging verbrandt de Energie van de vijandelijke healer, niet die van
de Krijger. Elke andere bot
is **ranged**: hij blijft waar elk van zijn aanvallen reikt, en blijft staan
om te vechten met een vijand die te dichtbij komt. Ranged bots en healers
stappen naar plekken waar minder vijanden ze kunnen bereiken, en gebruiken
pilaren als dekking. Een team keert zich tegen elke vijand binnen bereik die
onder 60% gezondheid zakt, om hem af te maken. In King of the Hill gaat, zolang
je team het altaar niet heeft, de Spookheld van het andere team op het altaar
daar zelfs voor. In een team van bots wacht een bot die ver voor zijn team uit
loopt op de rest voordat hij doorduwt. Bots in jouw team blijven in plaats
daarvan bij je: frontlinie een stap voor je uit, ranged naast je, healers
achter je, en ze volgen je waar je ook heen gaat. Zodra je een tijdje
stilstaat, spelen ze verder zoals een team van bots dat zou doen.
Zolang je actief bent, loopt een bot die een gevecht ver bij je vandaan heeft getrokken terug naar je, tenzij hij zwaargewond is of er een vijand vlak bij hem staat.
Een frontliniebot keert zich tegen een vijand die de genezer of spreukenwerpers van zijn team aanvalt, tenzij hij op het punt staat zijn eigen doelwit af te maken.
Een bot met een gebiedsspreuk werpt die waar drie of meer vijanden bij elkaar staan, tenzij het team een vijand aan het afmaken is of een aangewezen doelwit volgt.
Een bot met een verlammende of vertragende vaardigheid gebruikt die op een vijand naast zich, of op een vijand die de healer of de spellcasters van zijn team aanvalt, vóór het doelwit van het team.

Tegen een team met gebiedsskills houden afstandsbots en genezers afstand van elkaar, zodat één explosie er geen twee raakt. Dekking geven ze daarvoor nooit op.

Een afstandsbot of genezer bij wie een vijand te dichtbij komt, trekt zich eerst terug naar de dichtstbijzijnde frontliniebot, als die dichtbij genoeg is, en vecht daar. Een vertraagde aanvaller van dichtbij, bijvoorbeeld kreupel, kan het niet bijhouden, dus daartegen stapt de bot in plaats daarvan tussen de schoten door achteruit.

Een bot onder een vloek die aanvallen of spreuken bestraft, zoals Empathy of Backfire, stopt daarmee tot de vloek afloopt.

Boogschutters en speerwerpers nemen de hoge grond in als dat veilig is.
Een bot waar twee vijanden zich op richten, of die onder de helft van zijn gezondheid zit en die snel verliest, duikt tot drie seconden uit hun zicht: achter een muur, onder een platform of op hoge grond.
Is er geen vijand in de buurt, dan haalt een bot een hendel over die een kortere weg naar de vijanden opent. Twee bots slaan ook een muur neer die een veel kortere weg verbergt, door er met hun wapens op in te hakken.

Schadebots bewaren hun grote klappen, aanvalsskills en schadespreuken, en
vuren ze samen af op het doelwit van het team, zodat de schade tegelijk
aankomt in plaats van druppelsgewijs, zodat een healer het niet ongedaan kan
maken: de traagste spreuk gaat eerst, een snellere zoveel later als hij sneller
is. Ondertussen blijven ze slaan en hun vloeken en condities casten. Een bot
wacht maximaal vier seconden op zijn teamgenoten, en wacht helemaal niet om
een vijand onder 30% gezondheid af te maken. Staat het doelwit onder een
beschermende betovering zoals Protective Spirit of Aegis, dan haalt een bot
met een betoveringsstrip, zoals Strip Enchantment, die er eerst af, en houden
de anderen hun klappen daarvoor in. Heeft het team geen betoveringsstrip, dan
laten de bots een beschermde vijand met rust en richten ze zich op een
andere tot de betovering afloopt.

Een zwaargewonde bot die zijn gevecht verliest, valt terug achter zijn healer,
of naar zijn basis, en rust buiten bereik tot hij het grootste deel van zijn
gezondheid terug heeft.

Een bot reanimeert een gevallen bondgenoot alleen als de vijanden niet boven op
het lichaam staan, er meer van zijn eigen team dan van hen in de buurt staat,
en nooit terwijl een vijand vlakbij de bot zelf als doelwit heeft.

Bots ontwijken ongeveer de helft van de skillshots op hen gericht, zoals een
Fireball of de pijl van een aanvalsskill, dus stoppen of draaien werkt voor hen
net als voor jou.

Bots lopen om brandende grond en andere schadelijke plekken heen als de
omweg niet veel langer is, en stappen uit een plek waar ze in staan.
Ze stappen ook uit een schadelijk gebied van een tegenstander, zoals een put, een afweer tegen hen of een storm, en vechten vanaf de rand.

Een bot met een onderbreking bewaart die voor de casts die ertoe doen: eerst
een reanimatie of een Spookheld die het altaar claimt, dan een genezing of een
bescherming, een eliteskill, of een grote klap zoals een aanvalsskill of een
schadespreuk. Al het andere, en een gewone wapenslag, laat hij door. Net als een
speler mist hij ongeveer een op de vier van die casts.

Een bot neemt een menselijk moment, een fractie van een seconde, om te reageren
op wat er gebeurt, dus een snelle onderbreking of een late ontwijking kan hem
verslaan.

Als niemand in je team een doelwit heeft aangewezen, wijst een van je bots de
vijand aan waar je bots zich op richten, net zoals jij zou doen: je ziet de
markering en de naam van de bot, zodat je kunt meedoen. Een aanwijzing van een
bot laat alleen zien waar de bots heen gaan; ze schieten nog steeds een
teamgenoot te hulp en maken een stervende vijand af. Een aanwijzing van jou
wint altijd: elke bot in het team richt zich op jouw doelwit, geen bot
vervangt jouw aanwijzing, en de bots wijzen pas weer aan als dat doelwit dood
of weg is.

In een gevecht met drie teams vechten bots tegen één vijandelijk team tegelijk:
het team dat hen aanvalt, of, als niemand dat doet, het meest gewonde team
binnen bereik. Ze blijven bij dat team tot een ander duidelijk meer spelers op
hen zet, en stormen niet op een fris team af terwijl een ander hen aanvalt. Een
doelwit dat hun team heeft aangewezen, gaat voor, bij welk team het ook hoort.
Alleen spelers tellen: de geest of bewakers van een team die in de buurt staan,
laten bots niet naar dat team draaien.

## Guild Battle

In een Guild Battle spelen bots om de vlag en de Gildeheer. Eén bot van
elk team, nooit een healer, haalt de vlag van het team en plant hem op
de standaard; sterft hij, dan neemt een ander het over. Een bot laat de
vlag aan jou over als je op het punt staat hem zelf op te nemen, en
volgt je zolang je hem draagt. Bots sturen een gevallen vijandelijke
vlag naar huis als er geen vijand in de buurt is. Ze gaan op de
vijandelijke Gildeheer af als hun team twee of meer spelers meer heeft,
of na 20 minuten als hun team die heer niet meer schade heeft gedaan dan
de vijand de hunne. Wordt je eigen Gildeheer aangevallen, dan komen de
bots terug om hem te verdedigen.

## Random Arena

Een Random Arena heeft geen bots: elke plek is een echte speler, en je wacht tot
er genoeg in de wachtrij staan.
`;export{e as default};
//# sourceMappingURL=bots-CAPp9ap5.js.map