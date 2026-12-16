var e=`# Botok

A **bot** olyan játékos, akit helyetted a játék irányít. Az általad
létrehozott lobbiban a botok minden helyet betöltenek, amelyet senki sem
foglal el, így gyakorolhatsz, vagy kevesebb baráttal is játszhatsz.

## Ki játszik bottal

Botokat senki sem ad hozzá: a lobbi csak az embereit sorolja fel. Amikor
a [Csapatlobbi](modes.md#csapatlobbi) véget ér, mindkét oldal azzal a
Csapatbuilddel játszik, amelyet választott, és minden olyan karakterét,
amelyet senki sem vállalt el, egy bot játssza, a karakter nevén. Az az
oldal, amelyen senki sincs, egy véletlen előre beállított csapattal
játszik, csupa bottal. Aki a Csapatlobbi alatt kilép, a karakterét egy
botra hagyja.

A lobbiban és a Csapatlobbiban a bot ugyanúgy néz ki, mint bárki más. A
meccsen **BOT** címke jelöli a névtábláján, a célpontkeretben, az
osztagablakban és a meccs összegzésében. Telefonon az osztagablak elhagyja
a címkét és a botok közös névkezdetét, így minden bot a számaként és a
buildjeként olvasható.

A botok egyetlen meccsre készülnek: amint vége, a lobbi újra az embereit
sorolja fel, és a következő meccs botjai újonnan készülnek.

## Hogyan harcolnak a botok

A bot azt a szerepet játssza, amelyet a buildje ad neki. Amelyik
közelharci fegyvert forgat, az **frontvonalbeli**: közel megy, és
megtámadja a célpontját. Amelyiknek két vagy több gyógyítása vagy
védelme van, amelyet szövetségesre varázsolhat, az **gyógyító**: annak
a szövetségesnek a háta mögé áll, amelyik a legjobban megsérült, távol
az ellenségektől. Amikor két vagy több ellenség egy szövetségesre
összpontosít, a gyógyító a találat előtt ráteszi a védelmét. A gyógyító
elég Energiát tart vissza a legolcsóbb gyógyítására vagy védelmére, és
ez alá csak valódi veszélyben lévő szövetségesért megy. A két átokkal rendelkező
bot az olcsó átkát a fontos fölé teszi, így az ellenség átokeltávolítása először
az olcsót viszi le. Az Energia-megvonással rendelkező bot az ellenséges gyógyító
Energiáját égeti el, nem a Warriorét. Minden más
bot **távolsági**: ott marad, ahonnan minden támadása elér, és megáll
harcolni azzal az ellenséggel, amely túl közel jön. A távolsági botok és
a gyógyítók oda lépnek, ahol kevesebb ellenség érheti el őket, és az
oszlopokat fedezéknek használják. A csapat ráfordul minden elérhető
ellenségre, akinek az életereje 60% alá esik, hogy végezzen vele. A
domb urában, amíg a csapatod nem tartja az oltárt, a másik csapat
oltáron álló Kísértethőse még ennél is előbbre való. Egy csak botokból
álló csapatban az a bot, amelyik messze a csapata elé kerül, megvárja a
többieket, mielőtt továbbnyomul. A te csapatodban a botok ehelyett veled
maradnak: a frontvonalbeliek egy lépéssel előtted, a távolságiak
melletted, a gyógyítók mögötted, és követnek, amerre mész. Ha már egy
ideje tétlenül állsz, úgy játszanak tovább, ahogy egy csak botokból álló
csapat tenné.
Amíg aktív vagy, az a bot, amelyet egy harc messzire sodort tőled, visszajön hozzád, hacsak nem súlyosan sebesült, vagy nem áll közvetlenül mellette egy ellenfél.
Egy frontvonalbeli bot ráfordul arra az ellenfélre, amely a csapata gyógyítóját vagy varázslóit támadja, hacsak nem éppen a saját célpontját készül végezni.
A területi varázslattal rendelkező bot oda veti, ahol három vagy több ellenfél áll együtt, hacsak a csapat nem éppen végez egy ellenféllel vagy egy kijelölt célpontot követ.
Az a bot, amelynek nyomorító vagy lassító képessége van, a csapat célpontja előtt a mellette álló ellenfélre, vagy a csapat gyógyítójára vagy varázslóira rontó ellenfélre használja.

Területi képességekkel bíró csapat ellen a távolsági botok és a gyógyítók távol tartják magukat egymástól, hogy egy robbanás ne találjon el kettőt közülük. A fedezéket ezért soha nem adják fel.

Ha egy ellenfél túl közel kerül egy távolsági bothoz vagy gyógyítóhoz, az előbb visszahúzódik a legközelebbi frontvonalbeli csapattársához, ha van elég közel, és ott harcol. Egy lelassított közelharcos, például megnyomorított, nem tud lépést tartani, ezért vele szemben a bot inkább hátrál a lövések között.

Az a bot, amelyen támadást vagy varázslást büntető átok van, például Empathy vagy Backfire, abbahagyja azt, amíg az átok le nem jár.

Az íjászok és a dárdások elfoglalják a magaslatot, ha az biztonságos.
Az a bot, amelyre két ellenfél összpontosít, vagy amelynek az élete fél alatt van és gyorsan fogy, legfeljebb három másodpercre eltűnik a szemük elől: fal mögé, emelvény alá vagy magaslatra.
Ha nincs ellenfél a közelben, a bot meghúzza azt a kart, amely rövidebb utat nyit az ellenfelekhez. Két bot egy falat is ledönt, amely egy sokkal rövidebb utat rejt, a fegyvereikkel ütve azt.

A sebzést osztó botok visszatartják a nagy ütéseiket, a
támadókészségeket és a sebző varázslatokat, és együtt sütik el őket a
csapat célpontjára, így a sebzés egyszerre ér be, ahelyett hogy
csepegne, és egy gyógyító visszacsinálhatná: a leglassabb varázslat
indul elsőnek, a gyorsabb pedig annyival később, amennyivel gyorsabb.
Közben tovább suhintanak, és varázsolják az átkaikat és a kóraikat. Egy
bot legfeljebb négy másodpercig vár a csapattársaira, és egyáltalán nem
vár, ha egy 30% életerő alatti ellenséget kell bevégeznie. Amikor a
célpontot védő bűbáj védi, például a Protective Spirit vagy az Aegis,
az a bot, amelyiknek bűbájeltávolítása van, mint a Strip Enchantment,
először azt veszi le, a többiek pedig addig visszatartják az ütéseiket.
Ha a csapatban nincs bűbájeltávolítás, a botok otthagyják a védett
ellenséget, és egy másikra fordulnak, amíg a bűbáj le nem jár.

A súlyosan megsebesült bot, amely veszíti a harcát, visszahúzódik a
gyógyítója mögé vagy a bázisára, és elérhetetlen helyen pihen, amíg
vissza nem kapja az életereje nagy részét.

A bot csak akkor támaszt fel egy elesett szövetségest, ha az ellenségek
nincsenek a test nyakán, a közelében több áll a saját csapatából, mint
az övékéből, és soha, ha egy közeli ellenség éppen magát a botot veszi
célba.

A botok a rájuk célzott készséglövések nagyjából felét kikerülik, például
egy Fireballt vagy egy támadókészség nyilát, így a megállás vagy a
fordulás náluk is ugyanúgy működik, mint nálad.

A botok megkerülik az égő talajt és a többi ártalmas foltot, ha a kerülő nem
sokkal hosszabb, és kilépnek abból, amelyikben állnak.
Az ellenfél ártó területéből is kilépnek, például egy kútból, egy ellenük szóló védőkörből vagy egy viharból, és a széléről harcolnak.

A megszakítással rendelkező bot a fontos varázslásokra tartogatja: elsőként
egy feltámasztásra vagy egy oltárt elfoglaló Kísértethősre, aztán egy
gyógyításra vagy védelemre, egy elit készségre vagy egy nagy
ütésre, például egy támadókészségre vagy egy sebző varázslatra. Minden mást,
és a sima fegyverütést is átengedi. Ahogy egy játékos, ő is nagyjából
minden negyedik ilyen varázslást elvéti.

A bot emberszerű pillanatot, a másodperc törtrészét igényli, hogy
reagáljon arra, ami történik, így egy gyors megszakítás vagy egy késői
kitérés legyőzheti.

Ha a csapatodban senki sem mondott be célpontot, az egyik botod
bemondja az ellenséget, akire a botjaid összpontosítanak, ahogy te is
tennéd: látod a jelölőt és a bot nevét, így csatlakozhatsz. Egy bot
bemondása csak azt mutatja, merre tartanak a botok; továbbra is
megvédik a csapattársat, és végeznek a haldokló ellenséggel. A te
bemondásod mindig nyer: a csapat minden botja a te célpontodra
összpontosít, egy bot sem írja felül a bemondásodat, és a botok csak
akkor mondanak be újra, ha a bemondott célpont meghalt vagy eltűnt.

Háromcsapatos harcban a botok egyszerre egy ellenséges csapattal
harcolnak: azzal, amelyik őket támadja, vagy ha senki sem, az elérhető
legjobban megsérült csapattal. Ezen a csapaton maradnak, amíg egy másik
egyértelműen több játékost nem küld rájuk, és nem rontanak egy friss
csapatra, amíg egy másik őket támadja. Az a célpont, amelyet a csapatuk
bemondott, előbbre való, bármelyik csapatban is van. Csak a játékosok
számítanak: egy csapat közelben álló szelleme vagy őrei nem fordítják a
botokat arra a csapatra.

## Céhcsata

Céhcsatában a botok a zászlóért és a Céhúrért játszanak. Minden
csapatból egy bot, soha nem gyógyító, elhozza a csapat zászlaját, és a
tartóba tűzi; ha meghal, egy másik veszi át. A bot átengedi neked a
zászlót, ha épp magad készülsz felvenni, és követ, amíg viszed. A botok
hazaküldik az ellenség elejtett zászlaját, ha nincs ellenség a közelben.
Az ellenséges Céhúrra akkor támadnak, ha a csapatuk legalább két
játékossal többen van, vagy 20 perc után, ha a csapatuk nem sebezte
jobban azt a Céhurat, mint az ellenség az övékét. Ha a saját Céhuradat
megtámadják, a botok visszajönnek megvédeni.

## Véletlen Aréna

A Véletlen Arénában nincsenek botok: minden helyen valódi játékos áll,
és addig vársz, amíg elegen be nem állnak a sorba.
`;export{e as default};
//# sourceMappingURL=bots-BbP1HSN3.js.map