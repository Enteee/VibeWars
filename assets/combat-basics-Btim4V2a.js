var e=`# Basis van het gevecht

## Gezondheid en energie

Je begint met 480 **Gezondheid** en 20 **Energie**, en je harnas voegt Energie toe:
niets voor een Krijger, 5 voor een Jager, een Sluipmoordenaar of een Derwisj, 10 voor
alle anderen. Een Staff geeft er 10 bij zolang je hem vasthoudt. Het harnas van een Derwisj geeft ook 25 Gezondheid. Runen en moraal
veranderen beide. Skills kosten Energie, en die komt vanzelf langzaam terug. ![Krijger](../../../apps/web/public/icons/profession/warrior.svg) **Krijgers** en
![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragons** krijgen hem het traagst terug, ![Jager](../../../apps/web/public/icons/profession/ranger.svg) **Jagers** iets sneller, alle anderen het
snelst.

De pijlen op je balken zijn **pips**: elk is Gezondheid of Energie die elke
seconde een beetje terugkomt of wegvloeit. ![Bloeding](../../../apps/web/public/icons/status/bleeding.svg) **Bloeding**, ![Brandend](../../../apps/web/public/icons/status/burning.svg) **Brandend** en ![Vergif](../../../apps/web/public/icons/status/poison.svg) **Vergif**
onttrekken Gezondheid; Regeneration en genezingsspreuken voegen die toe. Ben je
5 seconden buiten gevecht, dan komt je Gezondheid vanzelf terug, sneller
naarmate je langer buiten gevecht blijft.

Je Gezondheidsbalk staat links van je Energiebalk, en alleen die van jou tonen getallen. Elke andere balk, in het groepsvenster en het doelkader, toont alleen de vulling, het beroep en de naam erin en tekens aan het rechtereinde: een gele driehoek omhoog bij betovering, een paarse driehoek omlaag bij een vloek, een bruine driehoek omlaag bij een toestand en een gouden zwaard bij een wapenspreuk.

## Adrenaline

![Krijger](../../../apps/web/public/icons/profession/warrior.svg) **Krijgers**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragons** en anderen hebben skills die **adrenaline** kosten in plaats
van Energie. Zo'n skill laadt zichzelf op: elke wapentreffer die je plaatst,
geeft elk van die skills een streepje, en een zware klap krijgen ook. Gebruik
je er een, dan loopt die leeg en verliezen de andere een streepje. Ben je
25 seconden buiten gevecht, dan lopen ze allemaal leeg.

## Een skill gebruiken

Een skill kan even nodig hebben om te **casten**, en moet daarna
**opladen** voordat je hem weer kunt gebruiken. Is je doelwit buiten bereik,
dan loop je er eerst heen. Bewegen, of Esc, annuleert een cast: de Energie is
weg, maar de skill laadt niet op. Na elke skill met een casttijd, behalve een
![Aanvalsskill](../../../apps/web/public/icons/skill-type/attack.svg) **aanvalsskill**, volgt een korte pauze waarin je niets kunt doen.

Een skill die je indrukt terwijl je een andere gebruikt, of in die pauze, staat
in de **wachtrij**: hij gaat als volgende, en zijn vak pulseert tot het zover
is. Er wacht er maar één; een andere indrukken vervangt hem. Bewegen, Esc, een
onderbreking of neergeslagen worden gooit hem weg.

![Kreet](../../../apps/web/public/icons/skill-type/shout.svg) **Kreten** en ![Houding](../../../apps/web/public/icons/skill-type/stance.svg) **houdingen** komen nooit in de wachtrij: ze gaan meteen af, zelfs
terwijl je een andere skill cast, in die pauze of neergeslagen. De cast gaat
gewoon door. Zo gebruikt laten ze je niet ernaartoe lopen: buiten bereik
worden ze geweigerd.

## Onderbrekingen en neergeslagen worden

Een **onderbreking** stopt de skill van een vijand terwijl die hem cast. Zijn
Energie is verbruikt en de skill laadt op; sommige onderbrekingen blokkeren de
skill ook een tijdje. Onderbreek je te vroeg of te laat, dan gebeurt er niets.

Elk beroep klinkt anders bij het gebruiken van een skill; luister naar dat van je doelwit.
Ook een blokkade, neergeslagen worden, een conditie en een mislukte spreuk
hebben elk hun eigen geluid.

De meeste onderbrekingen stoppen ook een gewone aanval halverwege de zwaai: die
klap komt nooit aan en de zwaai begint opnieuw. Een vijand die nog naar zijn
doelwit loopt, heeft niets om te onderbreken. Een onderbreking waarvan op de
kaart "a skill" of "a spell" staat, laat een gewone aanval met rust.

Sommige ![Houding](../../../apps/web/public/icons/skill-type/stance.svg) **houdingen**, zoals Mantra of Concentration, stoppen een onderbreking die
op jou gericht is. Geen enkele stopt neergeslagen worden.

**Neergeslagen** kun je even niet bewegen, aanvallen of een skill gebruiken,
behalve een ![Kreet](../../../apps/web/public/icons/skill-type/shout.svg) **kreet**, een houding of een andere skill zonder casttijd, en een lopende cast mislukt.

## Condities, vloeken en betoveringen

**Condities** doen je pijn tot ze aflopen of verwijderd worden:

| Conditie                                                                                            | Wat het doet                                                             |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Bloeding](../../../apps/web/public/icons/status/bleeding.svg) **Bloeding**                        | onttrekt Gezondheid                                                      |
| ![Brandend](../../../apps/web/public/icons/status/burning.svg) **Brandend**                         | onttrekt snel Gezondheid                                                 |
| ![Vergif](../../../apps/web/public/icons/status/poison.svg) **Vergif**                              | onttrekt Gezondheid                                                      |
| ![Ziekte](../../../apps/web/public/icons/status/disease.svg) **Ziekte**                             | onttrekt Gezondheid, en springt over op hetzelfde soort lichaam naast je |
| ![Verlamd](../../../apps/web/public/icons/status/crippled.svg) **Verlamd**                          | je beweegt op halve snelheid                                             |
| ![Blind](../../../apps/web/public/icons/status/blind.svg) **Blind**                                 | de meeste aanvallen missen                                               |
| ![Zwakte](../../../apps/web/public/icons/status/weakness.svg) **Zwakte**                            | je wapen slaat veel zwakker                                              |
| ![Gebarsten pantser](../../../apps/web/public/icons/status/cracked-armor.svg) **Gebarsten pantser** | minder pantser                                                           |
| ![Diepe wond](../../../apps/web/public/icons/status/deep-wound.svg) **Diepe wond**                  | minder maximale Gezondheid, en genezing werkt minder                     |
| ![Versuft](../../../apps/web/public/icons/status/dazed.svg) **Versuft**                             | spreuken casten traag; elke aanval onderbreekt ze                        |

Dienaren (behalve de Vleesgolem), geesten en spirits bloeden niet, raken niet vergiftigd en worden niet ziek, en spirits krijgen geen vloek en geen toestand behalve **Brandend**.

![Vloek](../../../apps/web/public/icons/skill-type/hex.svg) **Vloeken** worden door vijanden op je gecast; ![Betovering](../../../apps/web/public/icons/skill-type/enchantment.svg) **betoveringen** door jezelf of
je bondgenoten. Elk wordt verwijderd door een eigen soort skill. Sommige
betoveringen worden **onderhouden**: ze duren tot jij ze beëindigt, en kosten
een Energie-pip zolang ze lopen. Dubbelklik op het pictogram, of geef het de
focus en druk op Enter of Delete, om er een te beëindigen.

Enkele skills werken niet meer terwijl je betoverd bent, en beginnen weer als
je dat niet meer bent. Een skill die duurt voor je "next N attacks" telt elke
aanval, dus een misser of een blokkade kost er net zo goed een als een treffer.

## Pantser en schade

![Krijger](../../../apps/web/public/icons/profession/warrior.svg) **Krijgers** en ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragons** dragen het meeste pantser; ![Jager](../../../apps/web/public/icons/profession/ranger.svg) **Jagers**, ![Sluipmoordenaar](../../../apps/web/public/icons/profession/assassin.svg) **Sluipmoordenaars** en ![Derwisj](../../../apps/web/public/icons/profession/dervish.svg) **Derwisjen**
minder; casters het minst. Pantser maakt wapen-, elementaire, chaos- en dark-schade
kleiner. Heilige, schaduw- en typeloze schade, Gezondheid-onttrekking en
levensdiefstal negeren het. Alleen wapentreffers kunnen kritiek zijn.
Sommige betoveringen maken hun drager immuun voor kritieke treffers.

## Dood, reanimatie en moraal

In de meeste modi blijven doden liggen tot een bondgenoot ze **reanimeert**
met een skill, zoals Resurrection Signet, die iedereen kan meenemen. Sommige
modi halen de doden in golven terug, of vanzelf; zie [Modi](modes.md).

Zolang je dood bent, telt een regel onder het scorebord af tot je terug
bent, of zegt hij dat je moet wachten tot je tot leven wordt gewekt. Het
groepsvenster toont het aftellen naast elke dode bondgenoot.
Je skills laden gewoon verder op terwijl je dood bent.

Elke dood kost je 15% **moraal**, tot -60%: je maximale Gezondheid en Energie
krimpen mee. Elke vijand die je team doodt, levert 2% terug op, tot 0. In een
Guild Battle tilt het vasthouden van de vlaggenstandaard het daarboven, tot
+10%.
`;export{e as default};
//# sourceMappingURL=combat-basics-Btim4V2a.js.map