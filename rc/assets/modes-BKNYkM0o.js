var e=`# Režimy

Každá mapa hrá jeden režim.
Režimy sú položky lišty na ľavej strane hlavnej obrazovky.
Nikto nevyberá režim mapy, ale položka lišty, z ktorej hostíš, určuje
režimy, ktoré hrajú mapy jej lobby: ![Tímová aréna](../../../apps/web/public/icons/mode/team-arena.svg) **Tímová aréna** Anihiláciu, Počet zabití a
Anihiláciu kňaza, ![Výstup hrdinov](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Výstup hrdinov** Beh s relikviou, Kráľa kopca a
Dobývanie bodov a ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Cechovú bitku. ![Vlastná hra](../../../apps/web/public/icons/mode/hosted-game.svg) **Vlastná hra** ponúka
každú mapu. ![Náhodná aréna](../../../apps/web/public/icons/mode/random-arena.svg) **Náhodná aréna** vyberie mapu za teba a s ňou aj režim,
ale nikdy Cechovú bitku, Beh s relikviou, Kráľa kopca ani Dobývanie
bodov. Tímová aréna vylosuje jednu zo svojich máp pre každý zápas, Výstup hrdinov
začína na svojej prvej mape a len vo Vlastnej hre vyberá hostiteľ, a to v zozname Mapa nad tímami.
Obrazovka žiadneho iného režimu neuvádza, ktorá mapa príde na rad: zápas
ju ukáže pri načítaní.

Dvaja hráči za prísnymi sieťami sa vo fronte nemôžu spárovať navzájom, preto front počíta len hráčov, s ktorými sa spárovať môžete, a povie vám to. Pomôže relé v **Nastavenia → relé (TURN)**.

Každá mapa je určená pre niektoré veľkosti tímov a režim hrá len mapu určenú
pre svoju veľkosť: 8v8 sa nikdy nenatlačí do arény postavenej pre 1v1.
**Veľkosť tímu** v lište prepína len veľkosti, ktoré zobrazený režim hrá.

| Režim          | Veľkosti tímu | Mapa                                       |
| -------------- | ------------- | ------------------------------------------ |
| Náhodná aréna  | 1v1, 2v2, 4v4 | vylosovaná za teba, určená pre veľkosť     |
| Tímová aréna   | 2v2, 4v4, 8v8 | vylosovaná pre každý zápas, podľa veľkosti |
| Výstup hrdinov | 8v8           | jeho mapy v poradí, až po Hall of Heroes   |
| GvG            | 8v8           | Guild Hall Isle                            |
| Vlastná hra    | akákoľvek     | hostiteľ vyberie mapu určenú pre veľkosť   |

V Cechovej bitke, Behu s relikviou, Kráľovi kopca alebo Dobývaní bodov dostane
cieľ mimo obrazovky alebo pod HUD obrysovú šípku na okraji
obrazovky: stojan alebo svätyňa vo farbe svojho vlastníka, sivá, ak nikomu
nepatrí, oltár v zlatej. Vyplnená šípka hráča sa kreslí cez ňu.

Na bojisku každý cieľ ukazuje svoj stav. Vlajka je zástava vo farbe svojho
tímu s tvarom svojho tímu; relikvia je kamenná urna, ktorej drahokam svieti
vo farbe nositeľa, s tvarom jeho tímu na urne. Nositeľ má pod sebou kruh vo
farbe svojho tímu a položená vlajka alebo relikvia leží na boku v pulzujúcom
kruhu. Stojan na vlajku je zo sivého kameňa, kým je prázdny; keď ho niekto
drží, jeho objímky žiaria vo farbe držiteľa a oblúk okolo neho sa plní v
smere hodinových ručičiek k dvojminútovej posile. Vrch oltára je sivý, kým
ho nikto nedrží, a žiari vo farbe držiteľa s tvarom držiteľa vpredu.
Svätyňa vzkriesenia každého tímu žiari v jeho farbe a tvare. Kruh vyšľahne
zo stojana, keď sa jeho oblúk naplní, z oltára, keď sa zmení jeho držiteľ,
a zo svätyne, keď vráti svojich mŕtvych. Ak máš v systéme zapnutý obmedzený
pohyb, nič sa nehojdá, nedýcha ani nebliká.

Zápas sa začína s každým tímom drženým spolu v jeho štartovej oblasti: môžeš v nej chodiť kamkoľvek a použiť akúkoľvek schopnosť, takže si pred otvorením brán priprav očarovania, postoje, duchov alebo ochrany; druhý tím je držaný ďaleko vo svojej vlastnej štartovej oblasti. Energia a zdravie sa počas čakania obnovujú a boti sa pripravujú tiež. Trblietavá stena okolo štartovej oblasti tvojho tímu ukazuje, kam až môžeš dôjsť. Riadok hore počíta hráčov, ktorým sa zápas načítal. Keď sa načíta všetkým, odpočíta 10 sekúnd a zápas sa začne, a s ním aj jeho čas. Na hráča, ktorému sa zápas nenačítal ani po 20 sekundách, sa nečaká: odpočítavanie začne bez neho a pripojiť sa môže aj neskôr.

## Anihilácia

**Poraz všetkých nepriateľov.** Mŕtvi zostávajú ležať, kým ich spojenec neoživí,
a každá smrť stojí morálku. Ak chceš vyhrať, vyhlaď druhý tím. Po 8 minútach
vyhráva tím, ktorému zostalo najviac morálky.

Hrá sa na Canyon, Crossroads a Long Hall a na dvoch malých arénach zhruba
takej veľkosti ako Canyon: **Sandstone Steps** (1v1, 2600x1940), terasovité
púštne mestečko so zapusteným nádvorím so studňou, strechami nad uličkami a
podchodom pod nimi, ktorý otvára páka; a **Frozen Crossing** (2v2, 2600x1940),
zamrznutá rieka medzi dvoma vyvýšenými brehmi, ktorú prejdeš po kameňoch alebo
po zrubovom moste, ktorého prostrednú dosku zdvíha páka. Pre väčšie tímy:
**Ashen Courtyard** (4v4, 5120x3840), vypálené nádvorie obohnané hradbami, s
ochodzami a vežami hore a zapusteným nádvorím so studňou dole, pričom padaciu
mrežu brány ovládajú z hradieb; a **Moss Vale** (8v8, 5000x2600), terasovité
údolie rozdelené na dve hlbokým mlynským náhonom, ktorý sa dá prejsť len po
padacom moste, cez mlyn a podchodom pod ním.
**Canthan Terraces** (1v1, 2400x2100) je malá, ale strmá: ryžové polia
stúpajúce po svahu k zrúcanej pagode a pod nimi zaplavený priepust, ktorý
páka stavidla otvára ako tretiu cestu do stredu.
**Sunken Bastion** (2v2, 2700x1900) je malá, ale vysoká:
napoly zaplavená pevnosť, ktorej nádvorie rozdeľuje vodná priekopa; prejsť
cez ňu sa dá po padacom moste ovládanom pákou na každom brehu, po ochodzi
pozdĺž severnej hradby alebo cez zaplavenú pivnicu pod ňou.
A pre väčšie tímy: **Shiverpeak Pass** (4v4, 5100x3450),
zasnežený horský priesmyk rozdelený roklinou, cez ktorú sa dá prejsť po
lanovom moste medzi dvoma skalnými rímsami, ktorý priťahuje páka na každej
z nich, jaskyňou pod ňou alebo okolo jej konca, keď sa tam rozbije ľadová
stena; a **Elonian Plateau** (8v8,
5520x3360), púštna náhorná plošina so štyrmi stolovými horami okolo
vyschnutého koryta kaňonu: na tri z nich vyvážajú časované výťahy, dve
severné spája prírodný oblúk a pod stredným hrebeňom vedie chodba, ktorej
mrežu otvára páka hore.

## Počet zabití

**Najviac zabití za 3 minúty.** Mŕtvi sa po 8 sekundách vrátia na miesto
zrodu a smrť nestojí morálku. Prvý tím s 15 zabitiami vyhráva okamžite.
Po uplynutí času vyhráva viac zabití; pri rovnakom počte nasleduje
náhla smrť: bez časomiery a ďalšie zabitie vyhráva.

Hrá sa na Ember Pits: lávové potôčiky s kamennými mostmi, lávový tunel,
výťah na páku hore na čadičový stĺp a parné prieduchy, pre každú veľkosť tímu.

## Anihilácia kňaza

**Poraz všetkých nepriateľov aj ich kňaza.** Každý tím má kňaza na
svätyni za svojím miestom zrodu. Nikdy sa nehýbe ani neútočí, ale lieči
každého vedľa seba, aj nepriateľov. Každé 2 minúty dostane tím, ktorého kňaz
žije, svojich mŕtvych späť na svätyňu, s plným zdravím a energiou. Zabi kňaza
ako prvého a druhý tím zostane ležať.

Tím prehráva, keď sú mŕtvi všetci jeho hráči aj kňaz. Po 12
minútach vyhráva najviac morálky.

Hrá sa na Jungle Ruins (od 2v2 do 8v8, 5400x2800): zarastené ruiny
chrámu, ktoré rozdeľuje rieka v džungli. Prebroď rieku, prejdi po moste z
kmeňov, vylez na stupňovitú pyramídu uprostred alebo choď skrytou chodbou
pod ňou, keď páka na jednom z nádvorí otvorí jej dvere; steny z lián sa
dajú vysekať.

## Cechová bitka

**Zabi nepriateľského Pána cechu**, 8 proti 8. Každá základňa leží za múrom
s dvoma bránami; Pán cechu stojí v zadnej časti svojej siene a
strieľa z luku na každého nepriateľa, ktorého vidí. Každú základňu držia stráže:
Rytieri a Telesný strážca pri pánovi, Lukostrelec v zadnej časti siene, Pešiak
a Lukostrelec pri každej bráne. Bojujú s nepriateľmi pri svojom stanovišti a
vracajú sa naň. Kým Telesný strážca žije, jeho pán dostáva o 20 % menšie
poškodenie, takže ho zabi ako prvého. Každé 2 minúty svätyňa každého tímu
vráti jeho mŕtvych.

Každý tím má vo svojej základni **vlajku** a **stojan na vlajku** je v
strede. Zameraj svoju vlajku a stlačením **Space** ju zdvihni; odnes ju k
stojanu, zameraj stojan a stlačením **Space** ju zapichni. Nositeľ kráča o štvrtinu
pomalšie a nemôže útočiť ani používať útočné schopnosti. Prechádza cez vlastný tím,
ale nepriateľ ho stále blokuje. Vlajku položí, keď zomrie, vymení zbrane alebo
stlačí **Položiť vlajku** nad lištou zdravia, a vlajka zostane tam, kde spadla, kým
k nej niekto nedôjde. Tvoj tím ju odtiaľ zdvihne. Nepriateľ, ktorý k nej dôjde,
ju pošle domov. Zapichnutím svojej vlajky do stojana pošleš
tamojšiu nepriateľskú vlajku domov. Každé 2 minúty, počas ktorých tvoja vlajka drží
stojan, získa tvoj tím 10 % morálky.

Tím, ktorého Pán cechu zomrie, okamžite prehráva, a rovnako aj tím, ktorého
hráči sú všetci mŕtvi pri najnižšej morálke. Po 28 minútach vyhráva tím,
ktorý spôsobil nepriateľskému Pánovi cechu najviac poškodenia; pri rovnosti
prehrávajú oba, lebo remízy neexistujú.

Výsledková tabuľa ukazuje zdravie každého Pána cechu, tvojho ako prvého, a
čas. Pod
ňou riadok menuje každého, kto nesie vlajku. Posila sa zobrazí ako
„Posila morálky! +10 %“ alebo „Nepriateľská posila morálky“. Na kompase ♛
označuje každého Pána cechu, ⚑ každú vlajku a ◎ stojan.

Hrá sa na Guild Hall Isle (8v8, 6000x2600): ostrov v mori. Každý Guild Lord stojí na vrchole siene za valom; von sa ide bránou, cez val alebo po móle. Dvere brány otvára páka na nepriateľskom vale. Stojan na vlajku je na pódiu v strede.

## Beh s relikviou

**Odnes svoju relikviu na oltár.** Každý tím má vo svojej základni
**relikviu** a **oltár** je v strede, rovnako ďaleko od oboch základní,
severnou alebo južnou trasou; na kompase sa oltár zobrazuje ako ◆.
Zameraj svoju relikviu a stlačením **Space** ju zdvihni. Odnes ju na
oltár a okamžite získaš bod a relikvia sa vráti do tvojej základne.
Každý bod sa oznámi fanfárou, ktorá pri tvojom stúpa a pri ich klesá.
Nositeľ kráča o štvrtinu pomalšie a nemôže útočiť ani používať útočné
schopnosti. Prechádza cez vlastný tím, ale nepriateľ ho stále blokuje. Relikviu
položí, keď zomrie alebo stlačí **Položiť relikviu** nad lištou zdravia, a
relikvia zostane tam, kde spadla, kým k nej niekto nedôjde. Tvoj tím ju odtiaľ
zdvihne. Nepriateľ, ktorý k nej dôjde, ju pošle domov.
Nepriateľská relikvia v jeho základni nie je tvoja na dotýkanie.

Mŕtvi zostávajú ležať, kým ich spojenec neoživí, a každá smrť stojí
morálku. Vyhladením druhého tímu vyhráš okamžite. Po 8 minútach vyhráva tím
s viac bodmi; rovnaký počet je remíza. Zabitia nedávajú body.

Výsledková tabuľa ukazuje body, tvoje ako prvé, a čas. Pod ňou
riadok pre každú relikviu hovorí, kde je: \`✦ Meno\` u nositeľa,
\`✦ položená\` na zemi alebo \`✦ na základni\`.

Boti behajú s relikviou tiež: ten najbližší k tvojej relikvii ju prinesie, pokiaľ
si ju nechystáš zdvihnúť sám. Bot mimo boja ide prvý;
keď sú v boji všetci, najbližší ho kvôli relikvii opustí, takže patová situácia
pri oltári nikdy nezastaví bodovanie. Liečiteľ alebo ťažko zranený bot ide,
len keď nemôže nikto iný, a nikdy z boja. Bot najbližší k položenej
nepriateľskej relikvii ju pošle domov a ostatní čakajú pri oltári. Bot,
ktorý nesie tvoju relikviu, s ňou ide rovno na oltár; ostatní opustia
relikviu, len aby bojovali s nepriateľom, ktorý príde na dostrel kúzla.

Hrá sa na Broken Tower (4v4 a 8v8, 5400x2800): padnutá veža na kopci vo vysočine. Vyšplhaj sa po schodoch terás z trosiek k oltáru na pahýli veže, alebo choď pivnicou pod kopcom, keď páka na terase otvorí jej dvere; múry z trosiek sa dajú rozbiť. Vedľa každého múru z trosiek je padacia mreža, ktorá je otvorená, kým niekto stojí na jej nášľapnej doske.

### Cinder Sanctum

Beh s relikviou vo Výstupe hrdinov sa tu hrá naopak. Každá základňa
drží relikviu svojho tímu a jeho Prízračného hrdinu a oltár tu nie je. **Vezmi
relikviu nepriateľa z jeho základne a dones ju svojmu Prízračnému hrdinovi**
za bod. Prízrak musí byť nažive a zostáva na svojom stanovišti. Vlastnú
relikviu nesmieš niesť: jej zdvihnutím tam, kde spadla, ju pošleš domov. Tím
s **náskokom 3 bodov vyhráva okamžite**. Po 8 minútach vyhráva najviac bodov
a pri rovnosti tím, ktorý bodoval naposledy. Každá základňa oživuje svojich
mŕtvych a svoj prízrak každé 2 minúty. Boti idú po nepriateľskú relikviu spolu
a prinesú ju domov.

Cinder Sanctum (8v8, 5600x2800) ho hrá: chrám na úbočí sopky medzi dvoma lávovými riekami. Prejdi po moste alebo po hrádzi k svätyni na jej nádvorí; páka na nádvorí otvorí skrytú chodbu pod svätyňou a popolové steny sa dajú rozbiť. Láva páli.

## Kráľ kopca

**Doveď svojho Prízračného hrdinu na oltár a drž ho.** Každý tím má vo
svojej základni **Prízračného hrdinu**, prízrak, ktorý bojuje sekerou a ktorého
nikto nehrá. **Oltár** je v strede, rovnako ďaleko od oboch
základní. Na **Threefold Keep** oň bojujú tri tímy (dva, keď tretí nie je voľný)
na veži opevnenej pevnosti. Najviac 12 bodov na
tím, a ak každý nepriateľ stojí na -60 % morálky, vyhrávaš okamžite. **Hall of
Heroes** (8v8, 5000x4400), mapa, ktorá končí Výstup hrdinov, je zlatá sieň
pre tri tímy: oltár stojí na pódiu so stĺpmi a šiestimi schodiskami, na podstavci
s galériou medzi každými dvoma základňami, a z každej základne vedie pod podlahou
krypta hore do podstavca. Dvere krýpt sú na začiatku zatvorené a páka
ktoréhokoľvek tímu otvorí všetky tri. Zameraj svoj prízrak
**pravým kliknutím** a stlačením **Space** mu povedz, aby ťa nasledoval: kráča
s tebou a bojuje s tým, s čím bojuješ ty. Ďalším stlačením Space na ňom
zostane stáť tam, kde je, a bojuje s každým nepriateľom, ktorý príde blízko. Ak
zomrieš alebo odídeš, zostane. Keď máš prízrak zameraný, jeho rámik hovorí, koho
nasleduje alebo že zostáva. Oznámenie povie, koho tvoj Prízračný hrdina
nasleduje, vždy keď sa to zmení, a meno nad jeho hlavou ukazuje jeho vodcu.

Tvoj prízrak má 640 zdravia a seká sekerou s **Cyclone Axe**,
**Disrupting Chop** a **Swift Chop**, či už nasleduje, alebo zostáva. Je
silnejší, čím vyššie vo Výstupe si: úroveň 24 na Threefold Keep,
28 v Hall of Heroes. **Zabi prízrak druhého tímu** a každý člen
tvojho tímu dostane **+10 % posilu morálky**, ktorá najprv zmaže
trest za smrť a nikdy nepresiahne +10 %. Zabi ho znova po tom, čo vstane,
a dostaneš ju znova.

Doveď ho na oltár alebo za neho a vstúpi naň a zostane na ňom.
Tam bojuje s každým nepriateľom vedľa seba, ale nikdy kvôli nemu nezíde.
Prízrak na oltári si ho nárokuje sám: 5 sekúnd stojí
nehybne, jeho lišta zosielania sa plní a s nikým nebojuje. Prerušenie alebo zrazenie nárok preruší a
začne znova, len čo môže. Nárokovať si oltár môže, len kým ho nikto
nedrží alebo kým je prízrak držiteľa mŕtvy. Keď sa nárok dokončí,
oltár patrí tvojmu tímu.

Tím, ktorý drží oltár, získava bod za každých 30 sekúnd držania,
aj keď je jeho vlastný prízrak mŕtvy, kým si ho nenárokuje iný tím.
Každý bod sa oznámi, rovnako ako doručená relikvia. Mŕtvy prízrak vstane
vo svojej základni o 2 minúty a zostane stáť, tu aj v Behu s relikviou. V
Dobývaní bodov vstáva s ďalšou vlnou základne. Na
mape s kňazmi vstáva namiesto toho s ďalšou vlnou kňaza, ale len
kým kňaz jeho tímu žije. Na každej inej mape mŕtvy prízrak zostáva mŕtvy
a jeho +10 % sa dá získať len raz. Nie je
to hráč: jeho smrť nestojí morálku a nepočíta sa do
vyhladenia.

Mŕtvi zostávajú ležať, kým ich spojenec neoživí, a každá smrť stojí
morálku. Vyhladením druhého tímu vyhráš okamžite. Po 8 minútach vyhráva tím
s viac bodmi; rovnaký počet je remíza. Zabitia nedávajú body.

Výsledková tabuľa ukazuje body, tvoje ako prvé, a čas.

Boti idú tiež po oltár: kým ho tvoj tím nedrží, ten najbližší k tvojmu
Prízračnému hrdinovi ho vezme, pokiaľ si ho nechystáš vziať sám;
liečiteľ alebo ťažko zranený bot ide, len keď nemôže nikto iný.
Dovedie prízrak na oltár a povie mu, aby tam zostal, a
ostatní čakajú pri oltári. Bot, ktorý vedie prízrak, sa cestou nezastavuje
kvôli boju; ostatní opustia oltár, len aby bojovali s nepriateľom, ktorý príde na
dostrel kúzla. Kým tvoj tím nedrží oltár, každý bot zabije Prízračného hrdinu
druhého tímu ako prvého, keď stojí na oltári v ich dosahu:
je to ten jediný nepriateľ, ktorý tvojmu prízraku bráni si ho nárokovať.

Hrá sa na Threefold Keep (4v4 a 8v8, 5000x4400): pevnosť na kopci vo vysočine, pre tri tímy. Vystúp po schodoch vedľa svojej brány na ochodzu hradieb a prejdi po hrádzi na kopec, potom vyšplhaj k oltáru na veži. Páka na každom nádvorí otvorí všetky tri brány, priechody pod hradbou.

## Dobývanie bodov

**Drž svätyne.** Mapa má päť **svätýň**: jednu pri každej základni
a tri medzi nimi, stredná je na otvorenom priestranstve. Ak chceš svätyňu
obsadiť, stoj na nej. Každý člen tvojho tímu na nej je jeden **pip**, tvoj
Prízračný hrdina štyri; zvieratá, prisluhovači a duchovia sa nerátajú. So
štyrmi pipmi je neutrálna svätyňa tvoja za 8 sekúnd, s dvoma za 16, sám za 32;
viac než štyri nezrýchľujú. Nepriatelia na nej rušia tvoje pipy jeden za jeden:
traja z vás proti dvom z nich ju berú s jedným pipom, za 32 sekúnd, ôsmi
proti dvom so štyrmi a rovnaké pipy ju držia na mieste. Pri troch tímoch
ju najsilnejší posúva o svoje pipy mínus pipy oboch ostatných spolu; ak
ho ostatné dva prečíslia, neobsadí ju nikto a svätyňa, ktorú niekto vlastní,
sa len vyprázdni späť na neutrálnu. Svätyňa, ktorú vlastní iný tím, sa najprv
vyprázdni na neutrálnu a potom naplní pre teba, takže jej obsadenie trvá dvakrát
tak dlho. Odíď
a jej postup zostane tam, kde bol; svätyňa, ktorú vlastníš, zostáva tvoja,
kým ju nepriateľ neobsadí. Svätyne sa na kompase zobrazujú ako □ vo farbe
vlastníka a blikajú vo farbe dobyvateľa, kým sa niektorá obsadzuje. Mimo
obrazovky na každú ukazuje šípka na okraji so značkou vlastníka a tým, ako
ďaleko je obsadená.

Každých 30 sekúnd získa každá svätyňa, ktorú tvoj tím vlastní, bod a oznámenie
so zvukom ohlási, čo každá strana získala. Každých 60 sekúnd času zápasu vstanú mŕtvi tvojho tímu pri svätyni tvojej základne s plným zdravím a energiou, aj keď tam stojí nepriateľ, pokiaľ ich morálka nie je na minime. Každá smrť stojí morálku a prízrak vstáva v tej istej vlne na svojom mieste.
Získaj **náskok 20 bodov** pred každým iným tímom a
vyhráš okamžite. Vyhladenie zápas neukončí, ale tím, ktorého hráči všetci odišli, vypadáva. Po 8 minútach vyhráva tím s viac bodmi; pri rovnakých
bodoch ten, ktorý drží viac svätýň, potom tím, ktorý bol naposledy v
samostatnom vedení, a ak taký nikdy nebol, je to remíza. Zabitia nedávajú body.

Každá svätyňa je kamenný podstavec nesúci krištáľovú nádobu, v kruhu
na zemi, ktorý ukazuje, kde sa státie počíta. Svätyňa, ktorú nikto
nevlastní, je nerozsvietená sivá v bledom kamennom kruhu. Kým ju tím
berie, nádoba sa plní odspodu farbou toho tímu, stúpa z nej lúč
svetla a oblúk okolo kruhu ukazuje, ako ďaleko je; vyčerpávanie ju
vyprázdňuje rovnako. Keď sa tímy na nej navzájom vyrušia, nič sa
nehýbe: okraj nádoby a kruh sa zmenia na pruhy ich farieb pod ✕.
Vlastnená svätyňa žiari farbou vlastníka, pomaly dýcha, s jemnou
žiarou vnútri svojho kruhu, a vzplanie, keď zmení majiteľa. Farba
nikdy nie je jediným vodidlom: značka tvojho tímu je ●, nepriateľa ▲
a tretieho tímu ◆, na prednej strane svätyne, ktorú tím vlastní, a
nad tou, ktorú berie. Výsledková tabuľa ukazuje body, tvoje ako prvé,
a čas.

Boti sa rozídu po svätyniach, ktoré tvoj tím ešte nevlastní, a stoja
na nich, kým nie sú obsadené. Nepriateľ na dostrel kúzla ich
neodláka: vstúpia na svätyňu v dosahu a bojujú z nej.

Hrá sa na Scarred Earth (4v4 a 8v8, 5400x2800): bojisko posiate krátermi za súmraku. Svätyne stoja na rozbitých obliehacích vežiach, prostredná na plošine veľkej veže, každá vedľa krátera; páky na vežiach otvárajú dva zákopy pod bojiskom a rozbité palisády sa dajú zbúrať.

Vo Výstupe hrdinov sa hrá na The Warden's Gallery (8v8, 5200x2500): slnečná galéria sôch pod svetlíkmi. Prostredná svätyňa stojí na vrchole veľkého podstavca a každý tím má tri pri svojom vestibule, jednu na podstavci; páky na veľkom podstavci otvárajú dve krypty pod podlahou a prevrátené sochy sa dajú rozbiť.

## Tímové lobby

Hostené lobby nespustí zápas, keď sú všetci pripravení. Najprv otvorí tímové lobby, kde si každá strana spoločne vyberie jeden tímový
build a potom si rozdelí jeho postavy. Vo Výstupe hrdinov a
GvG je strana taká veľká ako tím režimu (8), čo ukazuje zamknutá **Veľkosť
tímu** v bočnej lište. V Tímovej aréne vodca družiny vyberá 2v2, 4v4 alebo
8v8 jej šípkami, kým družina nie je vo fronte, a zvyšok
družiny ju vidí zamknutú. Začína vo veľkosti, ktorú vodca naposledy vybral
v Tímovej aréne, spočiatku 4v4. Družina nikdy nevyberie veľkosť menšiu než počet svojich hráčov
a družina s toľkými hráčmi, aká je jej veľkosť, už nikoho neprijme („Družina
je plná.“). Dve družiny sa stretnú vždy len v rovnakej veľkosti a okno
ikony fronty v hornej lište ju pomenúva: „Tímová aréna 2v2“. Vo Vlastnej hre nastaví hostiteľ
veľkosť tímu jej šípkami, 1v1 až 8v8, pred tímovým lobby,
a obe strany hrajú presne toľko; tímové lobby Veľkosť tímu nezobrazuje. Hosť vidí veľkosť hostiteľa zamknutú. Zoznam máp hostiteľa
nad tímami ukazuje len mapy určené pre túto veľkosť a veľkosť, ktorá mape nesedí,
presunie lobby na prvú mapu, ktorá sedí. Nikdy neklesne pod počet hráčov
strany a strana s toľkými hráčmi, aká je veľkosť tímu, už nikoho
neprijme. Pri 1v1 sú uvedené všetky tvoje postavy, členovia tímov označení
svojím tímom, tvoja aktívna označená: kliknutím si jednu vyberieš.
**Odísť** pri tvojom tíme
ťa z neho odstráni bez opustenia lobby.
Družina v Tímovej aréne, Výstupe hrdinov alebo GvG ([Hostiť zápas alebo sa
pripojiť](getting-started.md#hostiť-zápas-alebo-sa-pripojiť)) dostane tímové lobby len svojej
strany, také veľké ako tím režimu (v Tímovej aréne vybraná veľkosť, inak 8),
nech je v družine koľkokoľvek hráčov, hneď ako jej hostiteľ otvorí režim; miesta,
ktoré nikto nezaberie, hrajú boti, a keď hlasovanie skončí, družina sa zaradí do fronty.
Lišta zostáva vedľa neho, s veľkosťou tímu: ktorákoľvek iná položka na nej
opustí tímové lobby a otvorí tú položku.
Kým je vo fronte, môžeš si prezerať ostatné režimy: družina si ponecháva
režim a veľkosť, kým neopustí frontu. V Tímovej aréne a GvG hrá družina,
ktorá čakala 30 s, rozcvičky proti botom, stále vo fronte, kým sa nenájde
tím ([rozcvičky](getting-started.md#hostiť-zápas-alebo-sa-pripojiť)).
Keď všetci v družine opustia rozcvičku, skončí a nová sa sama nezačne:
hostiteľ stlačí **Začať rozcvičku hneď**, aby ste hrali ďalšiu.
Každá fáza skončí, len čo sú všetci v tímovom lobby pripravení, nech to
trvá akokoľvek dlho: nijaké hodiny nie sú. Hlasovanie a zabratie miesta ťa označia ako pripraveného.

![Tímová aréna: šípky veľkosti tímu dole na lište a tím tvojho lobby, ku ktorému sa pridáš](../img/team-arena-1.png)

![Po pridaní: si vo svojom tíme ako hostiteľ, zatiaľ nepripravený](../img/team-arena-2.png)

**Hlasovanie.** Ktokoľvek zo strany môže navrhnúť tímový build presne takej
veľkosti, akú má strana, po jednom návrhu. Tvoje tímové buildy sa otvoria zo
záložky **Tvoje tímové buildy** vpravo: vyhľadávaj ich podľa názvu a kliknutím na
jeden ho navrhneš, alebo opätovným kliknutím na tvoj navrhnutý ho stiahneš.
**Upraviť** vedľa každého ho otvorí v Tvorbe tímov, kým si držíš svoje miesto:
Uložiť alebo Späť ťa vráti do lobby a uložením tvojho navrhnutého buildu ho znova
navrhneš taký, aký je teraz. Esc zatvorí panel. Uvedené sú len tvoje tímové buildy tejto veľkosti a
bez problémov; panel povie, koľko buildov iných veľkostí vynecháva. Každý môže
hlasovať za jeden z návrhov svojej
strany, aj za vlastný, alebo za kartu **Náhodný**, vždy poslednú,
aj keď nikto nič nenavrhol. Za ňou karta **Nehlasovali** ukazuje, kto
na tvojej strane ešte nehlasoval. Každý návrh je karta
ukazujúca jeho názov, kto ho navrhol, každého člena s jeho zbraňami a schopnosťami a
iniciály toho, kto zaň hlasoval: kliknutím na kartu hlasuješ, kliknutím na inú
zmeníš hlas; hlas sa nedá vziať späť. Nič sa nenavrhuje za teba: menu len
vytvára a upravuje tímové buildy. Nový návrh nahradí tvoj starý a
hlasy zaň sa vynulujú. Vyhráva najviac hlasov. Pri rovnosti rozhoduje hlas
kapitána: hostiteľ na strane hostiteľa, na druhej ten, kto sa pripojil
najskôr. Inak sa jeden z rovnocenných vyberie náhodne. Ak vyhrá karta
Náhodný alebo strana nemá žiadneho hráča, hrá strana náhodný prednastavený tím svojej veľkosti, taký,
s akým ťa začína Tvorba tímov; strana s jedným hráčom hrá náhodný štartovací
build. Družina vo fronte, ktorej tímový plán nie je prijatý (chýbajúce miesto,
nepovolený build), tiež hrá náhodný prednastavený tím a dozvie sa to pri
otvorení zápasu. Každá strana si losuje vlastný, takže obe môžu hrať ten istý.
Žiadna strana nevidí návrhy, hlasy ani výber tej druhej.

**Zabratie.** Postavy vybraného buildu sú miesta, každé s postavou
držiacou zbrane nad svojimi schopnosťami: kliknutím na voľné miesto
si ho zaberieš, alebo na iné voľné, aby si sa presunul, kto prv príde, ten prv berie, každý jedno. Karta **Nevybrali** za miestami ukazuje, kto ešte nemá miesto. Zaberanie čaká, kým každý hráč nemá miesto, a
ostatné hrajú boti, pod menom svojej postavy. Potom sa zápas spustí alebo družina
vo fronte sa zaradí do fronty.

Kto počas tímového lobby odíde, nechá svoju postavu botovi,
takže strana si zachová veľkosť, a fáza na neho už nečaká. Na toho, kto
stratí spojenie, sa čaká 30 sekúnd, potom sa počíta, že odišiel. Kto sa
vtedy pripojí, len sleduje.

Po tímovom zápase z fronty sa víťazi po 20 sekundách sami znova zaradia do
fronty a porazení (aj pri remíze) sa vrátia do menu; zápas lobby s kódom
vráti všetkých do lobby. Tlačidlo pod výsledkom
preskočí čakanie alebo, pre víťazov, odíde bez zaradenia do fronty.
Víťazi Tímovej arény si na ďalší zápas ponechajú svoj tímový build aj miesto každého hráča, bez tímovej lobby, pokiaľ sa medzitým skupina nezmenila: niekto odišiel, nie je prítomný alebo sa pridal. Potom si tím zvolia znova.
Ak váš tím nevyhral, Zastaviť toto odpočítavanie zastaví, aby ste si mohli prečítať výsledok; tlačidlo vás potom vezme ďalej, keď budete pripravení.

## Výstup hrdinov

Výstup hrdinov vo fronte je cesta po mapách GW1 v ich poradí: Elite
Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy
Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber,
(The Vault,) potom Hall of Heroes. Sú v ňom len doteraz postavené mapy,
takže dnes má deväť kôl: The Hollow Deep (Anihilácia), Blackwater Ford (Anihilácia kňaza), Barrow Field (Anihilácia kňaza), Cinder Sanctum (Beh s relikviou, namiesto Unholy
Temples), Mosslit Cairns (Dobývanie bodov, namiesto Forgotten Shrines),
The Brazen Causeway (Anihilácia kňaza), Threefold Keep (Kráľ kopca), The Warden's Gallery (Dobývanie bodov, namiesto Antechamber), potom Hall of Heroes. Kým hľadáš tím, ikona fronty v hornej lište ukazuje, kde si, \`Výstup hrdinov · kolo 2\`, a okno Lobby ukazuje mapu toho kola.
Stretneš vždy len tím v rovnakom kole a čakáš naň, ako
dlho treba: žiadni boti to nevyplnia. Jediná výnimka: od kola 2 môže tím,
ktorý je vo svojom kole 60 sekúnd sám, preskočiť dopredu. Stretne tím čakajúci v
ktoromkoľvek neskoršom kole pred Hall of Heroes, oba hrajú mapu neskoršieho tímu a
víťaz odtiaľ pokračuje. Kolo na mape určenej pre tri
tímy čaká na tri; dva tímy, ktoré čakali 30 sekúnd na tretí,
hrajú proti sebe, a rovnako aj dva, ktorých tretí sa v lobby nikdy
neobjaví. Vyhraj a tvoja družina postúpi po 20
sekundách sama na ďalšiu mapu; vyhraj v Hall of Heroes a zostaneš ju brániť. Prehraj alebo opusti zápas pred koncom a tvoj ďalší Výstup
začne znova od kola 1; rovnako aj opustenie fronty alebo družiny. Zápas
prehraný kvôli odchodu hostiteľa si tvoje kolo ponechá.

Hall of Heroes losuje pre každý zápas jeden z troch režimov: Kráľ kopca, Beh s relikviou alebo Dobývanie bodov, pre dva alebo tri tímy. Pri dvoch zostáva tretia základňa zatvorená a s ňou aj body na dobývanie na jej dvoch galériách. Zápas v Hall of Heroes trvá 11 minút a vyhráva najviac bodov; Dobývanie bodov sa skončí aj skôr pri náskoku 20. Smrť nestojí morálku. Mŕtvi sa vracajú spoločne do svojej základne každú celú minútu času zápasu, takže vyhladený tím nie je porazený, ale tím, ktorého hráči všetci odišli, vypadáva. V Kráľovi kopca tím držiaci oltár boduje aj po smrti svojho prízraku, kým si ho nenárokuje iný tím, a jeho mŕtvi sa vracajú na oltár. Pri rovnosti vyhráva tím, ktorý bodoval naposledy, alebo v Dobývaní bodov tím s najnovším zabitím.

**The Vault.** Hall of Heroes sa formuje len každých 12 minút podľa času UTC, o :00, :12, :24, :36 a :48. Dovtedy tvoja družina čaká v The Vault: ikona fronty ukazuje čas do ďalšieho otvorenia a kto drží Hall of Heroes. Pri každom otvorení sa držiteľ stretne s najviac dvoma vyzývateľmi alebo sa stretnú najviac traja vyzývatelia, ak ho nikto nedrží. Zúčastnia sa len družiny čakajúce pred otvorením a tie nad počet miest čakajú na ďalšie. Držiteľ, ktorý nemá s kým bojovať, si Hall of Heroes ponechá a čaká, bez započítaného víťazstva, a osamotený vyzývateľ čaká tiež. Keď družina vyhrá Hall of Heroes, každá otvorená hra povie, kto ho teraz drží: jej vodca alebo jej značka cechu, keď ju zdieľa viac než polovica družiny.

Každá cesta začína **Elite Zaishen Battle**, bez fronty: tvoja družina proti šiestim Zaishenom, ktorých hrajú boti (2 Mnísi, Elementalista a 3 ďalší). Bojuje sa v slávnostnej aréne (8v8, 5400x2400): stupňovité tribúny na severe a na juhu, sochy na podstavcoch na zapustenej ploche a pod každou tribúnou podzemie, ktorého mrežu otvára páka na protiľahlej tribúne. Čas začína plynúť, keď jeden z vás prekročí štartovaciu čiaru uprostred arény alebo keď zomrie prvý Zaishen, podľa toho, čo nastane skôr. Zabi všetkých šiestich za menej než 30 sekúnd a družina začne cestu s morálkou +10 %; za menej než 60, +8 %; za menej než 80, +6 %; za menej než 100, +4 %; za menej než 120, +2 %; pomalšie nič. Vyhraj a tvoja družina sa sama zaradí do fronty na svoju prvú mapu. Ak ťa vyhladia alebo Zaishen ešte žije, keď uplynie limit 8 minút, cesta sa končí.

Každé víťazstvo na ceste prináša **slávu**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 za prvých trinásť, potom po 40, najviac 300 za deň (deň sa mení o 15:00 UTC). Elite Zaishen Battle nedáva nič. Tvoja celková sláva určuje tvoju **hrdinskú hodnosť**, od 1 pri 25 slávy po 15 pri 100 000, zobrazenú ako ★ a číslo vedľa tvojho mena. Nastavenia > hráč ukazuje obe. Obe sa uchovávajú na tvojom zariadení.

Tvoja morálka sa prenáša cez celú cestu: trest za smrť alebo posila, s ktorou
skončíš vyhranú mapu, je tým, s čím začneš ďalšiu, od −60 % po +10 %.
Cesta, ktorá sa skončí, alebo hráč, ktorý sa pripojí uprostred, začína na 0. Tvoja
karta si to pamätá, kým ju nezatvoríš.

Tím vyberá raz, v tímovom lobby svojej prvej mapy, a ponecháva si svoj
tímový build a miesta do konca cesty: po víťazstve sa znova zaradí do fronty
bez hlasovania a bez zaberania. Kto odíde uprostred cesty, uvoľní svoje
miesto, ale nie jeho build. Nováčik v družine medzi mapami dostane
zabratie len voľných miest (**Voľné: build Mních**) a hrá build toho
miesta; voľné miesto, ktoré nikto nezaberie, patrí botovi. Prehra začína
odznova: ďalšia cesta hlasuje znova. Rovnako aj nasledovanie hostiteľa do inej
družiny, ktorej hostiteľ sa za starú cestu nemôže zaručiť. Kolo si pamätá
hostiteľ tvojej družiny, a len kým nezatvoríš kartu. Lobby Výstupu
hrdinov, ku ktorému si sa pripojil kódom, hrá mapu kola 1.

Družina s menej než 8 hráčmi ide do fronty s botmi na prázdnych miestach a použije svoj tímový build, ale strana má vždy aspoň jedného človeka a tím botov nikdy nie je súperom. Ak posledný človek strany opustí zápas, strana sa vzdá a jej cesta sa končí.

**Barrow Field** (8v8, 5400x2600) je aréna Výstupu a dá sa vybrať aj vo Vlastnej hre: Anihilácia kňaza
na vresovisku plnom hrobových mohýl za súmraku, kňaz oživuje svojich mŕtvych každé 2 minúty.
Vylez na mohylu pre vyvýšené miesto, alebo prejdi mohylovou chodbou pod ňou, keď páka na
vzdialenej mohyle otvorí jej bránu. Odnes svoju vlajku
na **Storm Beacon** uprostred a každých 2,5 sekundy zasiahne jedného náhodného
nepriateľa v jeho dosahu za 50 bleskového poškodenia, kým druhý tím
nezapichne svoju vlajku tam. Každý zásah je blesk z majáka do toho, koho zasiahol,
viditeľný pre oba tímy.

Tri arény Výstupu sa dajú vybrať aj vo Vlastnej hre: **The Hollow Deep** (8v8 Anihilácia, 6200x2400, v temnej jaskyni: prejdi lanový most nad priepasťou, vylez cez strednú rímsu alebo prejdi podzemnou chodbou pod ňou, keď páka na skalnej polici otvorí jej bránu),
**Blackwater Ford** (8v8, 5200x2800, Anihilácia
kňaza pri tmavom riečnom brode: dá sa prebrodiť plytký brod, prejsť po rozbitom moste na pilieroch nad mlynom
alebo priepustom pod mostom, keď páka na mlyne otvorí jeho mrežu; kňaz oživuje
svojich mŕtvych každé 2 minúty) a
**Mosslit Cairns** (8v8, 5400x3000, Dobývanie bodov na piatich mohylových kopcoch žiariacich za súmraku machom: dá sa vystúpiť na mohylu po jej schodoch, držať veľkú mohylu v strede alebo prejsť koreňovým tunelom pod južnými kopcami, keď páka na severnej mohyle otvorí jeho brány; koreňové múry sa dajú rozbiť). Štvrtá je **The Brazen Causeway** (8v8, 5600x2800, Anihilácia kňaza na vyvýšenej kamennej hrádzi nad močiarom za súmraku: dá sa pochodovať po hrádzi, keď páka vo vzdialenej vrátnici otvorí jej bronzovú bránu, prejsť močiar k schodom v jej strede alebo prekĺznuť priepustom pod ňou; kňaz oživuje svojich mŕtvych každé 2 minúty).

Mapa môže mať **brány**: múry, ktoré zastavujú telá, strely a výhľad, kým sú
zatvorené. Stoj na tlakovej doske brány, aby si ju otvoril. Zatvorí sa, keď na
doske nikto nezostane, odtlačí každého v priechode na bližšiu
stranu a zastaví strely, ktoré ešte letia skrz, a pol sekundy sa znova
nedá otvoriť. Doska vo farbe tímu reaguje len na ten
tím. Boti stoja na doske svojho tímu, keď nablízku nie je nepriateľ.

## Tri tímy

V zápase troch tímov je tretí tím vykreslený citrónovo-limetkovou farbou,
vedľa modrej tvojej strany a červenej druhej, a má ◆ pred svojimi menovkami,
riadkami skóre a tabuľkou na konci zápasu, takže sa nikdy nerozlišuje len farbou.
Výsledková tabuľa uvádza najprv tvoj tím, potom ostatné v poradí, a tabuľky na konci zápasu dávajú tvoj
tím ako prvý, potom víťaza.

## Záznamy zápasov

Každý zápas odohraný do konca, v akomkoľvek režime a vrátane botov,
zverejní jeho hostiteľ ako verejný záznam zápasu na relé Nostr, ktoré hra
používa. Môže si ho prečítať ktokoľvek a nedá sa to vypnúť. Záznam
obsahuje režim, mapu, kedy sa zápas skončil a ako dlho trval, kto
vyhral a prečo a herné meno, značku cechu a build každého hráča (jeho
šablónový kód GW1: povolania, atribúty a lišta schopností, bez
výbavy), s botmi označenými ako boti. Je v ňom aj verejný kľúč hráča každého
človeka, ktorý vykresľuje jeho pečať, štít vedľa jeho mena; pečať
je len kľúč, ktorý nahlásil hostiteľ zápasu. Tvoje herné meno a kľúč sú
v každom zázname zápasu, ktorý hráš, takže ktokoľvek môže tieto zápasy
navzájom prepojiť. Nič iné, čo by ťa mohlo identifikovať, tam nie je: žiadna
adresa, žiadne ID spojenia, žiadne lobby. Zápas, ktorý sa skončí, pretože hostiteľ
odišiel, alebo ktorý všetci opustili, sa nezverejní. Záznamy hlási hostiteľ, takže
hostiteľ môže niektorý nahlásiť zle; nič ich so zápasom neoveruje.

Pozri si ich na stránke **Zápasy**, pod **Tvorba tímov**: 50 najnovších za posledných 7 dní,
najnovšie ako prvé, a nové pribúdajú, ako sa hrajú. Riadok je jeden
riadok: ľudia, ktorí hrali, každý ako svoja pečať a ikona hlavného povolania,
bez mien a bez botov. Víťazi idú prví, podčiarknutí, potom oddeľovač a porazení,
stlmení; pri remíze sa každý tím zobrazí postupne. Strana s viacerými, než sa
zmestí, končí **+N** za zvyšok: jeden na stranu na telefóne, viac, ako sa riadok
rozširuje, až osem. Potom mapa, trvanie a kedy; na telefóne
zostane trvanie až v otvorenom riadku a kedy sa skráti na 5 min alebo 2 h. Každý riadok je označený **od hostiteľa**. Kliknutím na jeden
uvidíš tímy, každý na vlastnej záložke, víťaza ako prvého: kartu tímu. **Klonovať** skopíruje tím z
odohraného zápasu do tvojich tímových buildov, build každého hráča pod
jeho menom, a otvorí ho. Na strane 1v1 Klonovať uloží build hráča ako novú postavu a otvorí tú, pretože tímový build má 2, 4 alebo 8 členov.

Každý riadok začína ikonou svojho režimu a ikona aj ľavý okraj riadku sú vo
farbe režimu: oranžová Náhodná, modrá Tímová, zlatá Výstup,
fialová GvG, zelená Vlastná. Nad zoznamom ho filtrujú čipy podľa **Druh**
(Náhodná, Tímová, Výstup, GvG, Vlastná) a **Veľkosť** (1v1, 2v2, 4v4, 8v8):
stlač ľubovoľný počet a zápas sa zobrazí, ak sedí na jeden stlačený druh a jednu
stlačenú veľkosť; skupina bez stlačených všetko prepustí. Veľkosť je
najväčší tím vrátane botov, takže Vlastná hra 3v2 nesedí na žiadnu veľkosť.
Čipy zostávajú tak, ako si ich nechal, kým sa stránka znova nenačíta.

**Moje zápasy**, za čipmi, namiesto toho ukazujú tvoje vlastné zápasy:
posledných 50, ktoré si tento prehliadač uchoval pre tvoj súčasný kľúč
hráča, najnovšie prvé, akokoľvek staré, zverejnené aj nezverejnené,
vrátane Elite Zaishen Battle. Druh a Veľkosť ich naďalej filtrujú a tvoj
tím je označený **Ty**. Otvor jeden a uvidíš tri karty: **Buildy**, jeho
tímy s Klonovať ako vyššie; **Štatistiky**, tabuľku skóre, ktorú ukázal
jeho záverečný panel; a **Diagram**, jeho grafy. Uchovávajú sa len v
tomto prehliadači.

**Sledovať**, vedľa týchto kariet, prehrá zápas znova z pohľadu tvojej
postavy. Stlač **Pozastaviť** alebo medzerník, ak ho chceš zastaviť a
znova spustiť, a vyber rýchlosť: 0.5x, 1x, 2x alebo 4x. Kliknutím na
časovú os alebo ťahaním po nej skočíš na ktorýkoľvek okamih; každá
značka na nej je smrť, pri tvojom tíme v jeho farbe. Skok späť v dlhom
zápase môže chvíľu trvať. Tab prejde na ďalšieho hráča. Na konci ho
**Sledovať znova** spustí od začiatku a **Späť na zápasy** odíde;
ponukou ☰ odídeš kedykoľvek. Tento prehliadač uchováva záznamy tvojich
posledných 50 zápasov. Zápas bez záznamu **Sledovať** neukazuje:
odišiel si pred koncom alebo jeho záznam už neexistuje. Záznam sa dá
prehrať len vo verzii hry, v ktorej vznikol, takže po aktualizácii
zápas namiesto toho uvádza, ktorú verziu potrebuje. Plášte a kozmetika
sa nezaznamenávajú.

Nad filtrami ukazuje pás **Sieň hrdinov** posledných 20 sérií, od najnovšej: držiteľa (cechová značka alebo meno vodcu), ľudí z víťazného tímu, kedy sa skončila najnovšia výhra a od dvoch výhier, koľko ich bolo v rade. Séria je neprerušený rad výhier v Sieni jedného držiteľa. Pás číta záznamy na tejto stránke, neberie ohľad na filtre a je skrytý, keď žiadny z nich nie je výhrou v Sieni. Ako každý záznam ukazuje to, čo nahlásil hostiteľ každého zápasu, a nič to neoveruje.

## Hodnotené

Zápas z frontu bez botov je hodnotený: pozri [Hodnotenie](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-BKNYkM0o.js.map