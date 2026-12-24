var e=`# Základy boja

## Zdravie a energia

Začínaš s 480 **zdravia** a 20 **energie** a brnenie ti pridáva energiu:
Bojovníkovi nič, Hraničiarovi, Vrahovi alebo Dervišovi 5, všetkým ostatným 10.
Palica pridá ďalších 10, kým ju držíš. Brnenie Derviša pridáva aj 25 zdravia. Runy a morálka menia obe hodnoty. Schopnosti stoja energiu a tá sa pomaly vracia sama. ![Bojovník](../../../apps/web/public/icons/profession/warrior.svg) **Bojovníci**
a ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragoni** ju získavajú najpomalšie, ![Hraničiar](../../../apps/web/public/icons/profession/ranger.svg) **Hraničiari** o niečo rýchlejšie, všetci
ostatní najrýchlejšie.

Šípky na tvojich lištách sú **pipy**: každá znamená zdravie alebo energiu,
ktoré sa každú sekundu po troche vracajú alebo strácajú. ![Krvácanie](../../../apps/web/public/icons/status/bleeding.svg) **Krvácanie**, ![Horenie](../../../apps/web/public/icons/status/burning.svg) **Horenie**
a ![Jed](../../../apps/web/public/icons/status/poison.svg) **Jed** uberajú zdravie; Regeneration a liečivé kúzla ho pridávajú. Keď si
5 sekúnd mimo boja, zdravie sa ti začne vracať samo, a to tým rýchlejšie, čím
dlhšie mimo boja zostaneš.

Tvoj pruh Zdravia je vľavo od pruhu Energie a čísla ukazujú len tvoje. Každý iný pruh, v okne družiny aj v rámčeku cieľa, ukazuje len naplnenie, povolanie a meno vnútri a značky na pravom konci: žltý trojuholník nahor pri očarovaní, fialový trojuholník nadol pri kliatbe, hnedý trojuholník nadol pri stave a zlatý meč pri kúzle zbrane.

## Adrenalín

![Bojovník](../../../apps/web/public/icons/profession/warrior.svg) **Bojovníci**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragoni** a iní majú schopnosti, ktoré namiesto energie stoja
**adrenalín**. Každá taká schopnosť sa nabíja sama: každý zásah zbraňou, ktorý
dáš, pridá každej z nich jeden úder a rovnako aj to, keď dostaneš veľký zásah.
Použitie jednej ju vyprázdni a ostatným vezme jeden úder. Po 25 sekundách
mimo boja sa vyprázdnia všetky.

## Použitie schopnosti

Schopnosť sa môže chvíľu **zosielať** a potom potrebuje čas na **dobíjanie**,
kým ju môžeš znova použiť. Ak je cieľ mimo dosahu, najprv k nemu dôjdeš.
Pohyb alebo Esc zoslanie zruší: energia je preč, ale schopnosť sa
nedobíja. Po každej schopnosti s časom zoslania, okrem ![Útočná schopnosť](../../../apps/web/public/icons/skill-type/attack.svg) **útočnej schopnosti**,
nasleduje krátka pauza, počas ktorej nemôžeš konať.

Schopnosť, ktorú stlačíš počas používania inej alebo počas tej pauzy, sa
**zaradí**: príde na rad ako ďalšia a jej pozícia pulzuje, kým sa to nestane.
Čaká len jedna; stlačením ďalšej sa nahradí. Pohyb, Esc, prerušenie alebo
zrazenie ju zrušia.

![Pokrik](../../../apps/web/public/icons/skill-type/shout.svg) **Pokriky** a ![Postoj](../../../apps/web/public/icons/skill-type/stance.svg) **postoje** sa nikdy nezaraďujú: spustia sa okamžite, aj keď
zosielaš inú schopnosť, počas tej pauzy alebo keď si zrazený. Zosielanie
pokračuje. Takto použité ťa k cieľu nedovedú: mimo dosahu sa odmietnu.

## Prerušenia a zrazenie

**Prerušenie** zastaví schopnosť nepriateľa počas jej zosielania. Jeho
energia je minutá a schopnosť sa dobíja; niektoré prerušenia navyše
schopnosť na chvíľu zamknú. Prerušenie príliš skoro alebo príliš neskoro
nespraví nič.

Každá profesia má vlastný zvuk pri použití schopnosti; počúvaj zvuk svojho cieľa.
Vlastný zvuk majú aj zablokovania, zrazenia, neduhy a nevydarené kúzla.

Väčšina prerušení zastaví aj obyčajný útok uprostred švihu: ten úder nikdy
nedopadne a švih začne odznova. Nepriateľ, ktorý k cieľu ešte len kráča,
nemá čo prerušiť. Prerušenie, ktoré má na karte „a skill“ alebo „a spell“,
obyčajný útok nechá tak.

Niektoré ![Postoj](../../../apps/web/public/icons/skill-type/stance.svg) **postoje**, napríklad Mantra of Concentration, zastavia prerušenie
mierené na teba. Žiadny z nich nezastaví zrazenie.

**Zrazený** sa na chvíľu nemôžeš hýbať, útočiť ani použiť schopnosť,
okrem ![Pokrik](../../../apps/web/public/icons/skill-type/shout.svg) **pokriku**, postoja alebo inej schopnosti bez času zoslania, a prebiehajúce zosielanie zlyhá.

## Neduhy, kliatby a očarovania

**Neduhy** ti škodia, kým nevypršia alebo kým sa neodstránia:

| Neduh                                                                                               | Čo robí                                                 |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| ![Krvácanie](../../../apps/web/public/icons/status/bleeding.svg) **Krvácanie**                      | uberá zdravie                                           |
| ![Horenie](../../../apps/web/public/icons/status/burning.svg) **Horenie**                           | rýchlo uberá zdravie                                    |
| ![Jed](../../../apps/web/public/icons/status/poison.svg) **Jed**                                    | uberá zdravie                                           |
| ![Choroba](../../../apps/web/public/icons/status/disease.svg) **Choroba**                           | uberá zdravie a šíri sa na rovnaký druh tela vedľa teba |
| ![Ochromenie](../../../apps/web/public/icons/status/crippled.svg) **Ochromenie**                    | pohybuješ sa polovičnou rýchlosťou                      |
| ![Oslepenie](../../../apps/web/public/icons/status/blind.svg) **Oslepenie**                         | väčšina tvojich útokov minie                            |
| ![Slabosť](../../../apps/web/public/icons/status/weakness.svg) **Slabosť**                          | tvoja zbraň zasahuje oveľa slabšie                      |
| ![Prasknuté brnenie](../../../apps/web/public/icons/status/cracked-armor.svg) **Prasknuté brnenie** | menej brnenia                                           |
| ![Hlboká rana](../../../apps/web/public/icons/status/deep-wound.svg) **Hlboká rana**                | menej maximálneho zdravia a liečenie účinkuje menej     |
| ![Omámenie](../../../apps/web/public/icons/status/dazed.svg) **Omámenie**                           | kúzla zosielaš pomaly; každý útok ich preruší           |

Prisluhovači (okrem Mäsového golema), prízraky a duchovia nekrvácajú, neotrávia sa ani neochorejú a duchovia nedostanú žiadnu kliatbu ani stav okrem **Horenia**.

![Kliatba](../../../apps/web/public/icons/skill-type/hex.svg) **Kliatby** na teba zosielajú nepriatelia; ![Očarovanie](../../../apps/web/public/icons/skill-type/enchantment.svg) **očarovania** ty sám alebo tvoji
spojenci. Každé z nich odstraňuje vlastný druh schopnosti. Niektoré očarovania
sú **udržiavané**: trvajú, kým ich neukončíš, a kým bežia, stoja jeden pip
energie. Ukončíš ich dvojitým kliknutím na ich ikonu alebo tak, že na ňu
presunieš fokus a stlačíš Enter alebo Delete.

Niekoľko schopností prestane fungovať, kým si očarovaný, a znova začne, keď
už nie si. Schopnosť, ktorá trvá na tvojich „ďalších N útokov“, počíta každý
útok, takže minutie alebo zablokovanie spotrebuje jeden rovnako ako zásah.

## Brnenie a poškodenie

![Bojovník](../../../apps/web/public/icons/profession/warrior.svg) **Bojovníci** a ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragoni** nosia najviac brnenia; ![Hraničiar](../../../apps/web/public/icons/profession/ranger.svg) **Hraničiari**, ![Vrah](../../../apps/web/public/icons/profession/assassin.svg) **Vrahovia** a
![Derviš](../../../apps/web/public/icons/profession/dervish.svg) **Dervišovia** menej; zosielatelia najmenej. Brnenie znižuje poškodenie zbraňou,
elementálne, chaotické a temné poškodenie. Sväté, tieňové a bezdruhové
poškodenie, uberanie zdravia a kradnutie života ho ignorujú. Kritické môžu
byť len zásahy zbraňou. Niektoré očarovania robia svojho nositeľa imúnnym voči
kritickým zásahom.

## Smrť, oživenie a morálka

Vo väčšine režimov zostávajú mŕtvi ležať, kým ich spojenec **neoživí**
schopnosťou, napríklad Resurrection Signet, ktorú si môže vziať ktokoľvek.
Niektoré režimy vracajú mŕtvych vo vlnách alebo samých od seba; pozri
[Režimy](modes.md).

Kým si mŕtvy, riadok pod skóre odpočítava do tvojho návratu, alebo ti
povie, aby si počkal na oživenie. Okno družiny ukazuje odpočet pri
každom mŕtvom spojencovi.
Tvoje schopnosti sa dobíjajú, aj keď si mŕtvy.

Každá smrť ťa stojí 15 % **morálky**, až do -60 %: spolu s ňou sa zmenšuje
tvoje maximálne zdravie a energia. Každý nepriateľ, ktorého tvoj tím zabije,
vráti 2 %, až do 0. V Cechovej bitke ju držanie stojana na vlajku zdvihne
nad túto hodnotu, až na +10 %.
`;export{e as default};
//# sourceMappingURL=combat-basics-CfioJRoR.js.map