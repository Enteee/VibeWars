var e=`# Első lépések

A VibeWars csapatharc egy kis arénában. Minden játékos egy karaktert hoz
nyolc készséggel. Az a csapat, amelyik megnyeri a harcot, megnyeri a
meccset. Nem kell fiók, és semmit sem kell telepíteni: a játék ebben a
böngészőlapban fut. Játszhatsz billentyűzettel és egérrel, vagy
érintéssel telefonon vagy táblagépen: lásd
[Érintés](controls.md#érintés).

Hardveres grafikus gyorsítás nélkül az aréna fények és árnyékok nélkül rajzolódik ki, hogy gördülékeny maradjon.

## Az oktatás

Amikor először nyitod meg a VibeWarst, rövid oktatást ajánl: egy sétát egy kanyonon át, ami megtanít mozogni és harcolni. Utána a menüben folytatódik, lépésről lépésre: változtasd meg a karaktered specializációját, rakj össze egy kétfős csapatot, majd állítsd sorba ezt a csapatot egy első 2v2-es Csapataréna-meccsre. Amíg egy lépés egy vezérlőre mutat, a menü többi része elsötétül. Az oktatást bármikor kihagyhatod az **Oktatás kihagyása** gombbal. A menüben bármikor újrajátszhatod: **Súgó → Oktatás újrakezdése**. A kanyoni séta egy utolsó harccal ér véget, amely legfeljebb két percig tart. Ha addig senki sem nyert, döntetlennel ér véget. A kanyon utolsó állomása egy szent csarnok: vidd az ereklyét a szentélyhez a szellem áldásáért, aztán húzd meg a rejtett kart, amelyet megmutat, és lépj át a teleporton abba az utolsó harcba.

## A módsáv

A főképernyő bal oldalán lefutó sáv tartalmazza a
[módokat](modes.md), fentről lefelé: ![Véletlen Aréna](../../../apps/web/public/icons/mode/random-arena.svg) **Véletlen Aréna**, ![Csapataréna](../../../apps/web/public/icons/mode/team-arena.svg) **Csapataréna**,
![Hősök Útja](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Hősök Útja**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** és ![Saját játék](../../../apps/web/public/icons/mode/hosted-game.svg) **Saját játék**. A módok alján van a
**Csapatméret**, \`‹ 4v4 ›\`: a nyilak a következő kisebb vagy nagyobb
méretre lépnek, amelyet a képernyő játszik. Minden képernyő a sajátját
jegyzi meg, és olyan méreten nyílik meg, amelyet játszik (a GvG 8v8-on).
Alatta van a ![Karakterszerkesztő](../../../apps/web/public/icons/mode/characters.svg) **Karakterszerkesztő**, ahol a karaktereidet készíted, és a
![Csapatszerkesztő](../../../apps/web/public/icons/mode/teams.svg) **Csapatszerkesztő**, ahol a [Csapatbuildjeidet](skills-and-builds.md#csapatbuildek)
készíted, aztán a ![Meccsek](../../../apps/web/public/icons/mode/matches.svg) **Meccsek**, a [befejezett meccsek](modes.md#meccsjegyzőkönyvek),
ahogy a házigazdáik jelentik őket, és a saját meccseid. A játék azon nyílik meg, amelyiket
utoljára használtad.
Állítva tartott telefonon a sáv a képernyő bal felső sarkában lévő gomb mögé húzódik, amely az aktuális mód ikonját mutatja.

## Készíts karaktert

A karaktereid a **Karakterszerkesztő** kártyái, a legújabbal elöl; az a
karakter, amelyet az első indításod sorsolt, mindig az utolsó: egy PvX
build, amelyről a nevét kapta.

1. Nyomd meg az **Új karakter** gombot.
2. Válassz egy **elsődleges kasztot**, ami a karaktered főként, és egy
   **másodlagos kasztot**, amely kölcsönadja a készségeit, de az
   elsődleges tulajdonságát nem.
   Bárhol látszik egy karakter, meccsen, a menükben vagy a felületen, a kasztja ikonja az elsődleges kasztjáé a másodlagos kasztja színében, vagy halvány, ha nincs másodlagos.
3. Töltsd fel a **Készségsávot** nyolc készséggel a készségkönyvtárból.
4. Költsd el a **tulajdonságpontjaidat**. Egy tulajdonság erősebbé teszi
   az azt használó készségeket; a készség leírásában lévő számok
   változnak, ahogy költesz.
5. Nyomd meg a **Mentés** gombot.

A szerkesztő szól, ha egy buildet nem lehet játszani, például ha két
elit készség van egy sávon. Kattints egy karakter kártyájára vagy a
**Szerk.** gombjára, hogy módosítsd. Egy még készség nélküli karakter is
játszhat, csak automatikus támadással.

Az a karakter, amely alatt megváltoztak a játék szabályai, piros
csíkokat és az **Érvénytelen** feliratot mutatja. Addig nem játszhatsz
vele, amíg a **Szerk.** gombbal szabályos builddé nem alakítod, és el
nem mented.

Nem tudod, mit vigyél? A véletlen kezdőkarakter **Véletlen** jelölést
kap, szaggatott körvonallal. Az **Újra** gomb rajta egy friss véletlen
buildet ad kipróbálásra. A véletlen buildek jól értékelt PvP buildek a
[PvX wikiről](https://gwpvx.fandom.com/), mindegyik úgy elnevezve, ahogy
a wiki nevezi, a kasztjaival: „Gust (E/Me)”.

A **Csapatszerkesztő** is egy véletlen Csapatbuilddel indul, egy kész
csapattal a Csapatlobbihoz minden méretben, 2v2, 4v4 és 8v8, ugyanígy
jelölve, és mindig az utolsó helyen. A Csapatszerkesztő az oldalsáv
**Csapatméretének** Csapatbuildjeit sorolja fel, így a megjelenő
véletlen az ott választott méretű. Az **Újra** egy másik kész csapatot
tesz a helyére. A kész csapatok a PvX wiki jól értékelt PvP
csapatbuildjei; az a méret, amelyből a PvX-en nincs, összerakott PvX
szólóbuildeket kap. A **Klón** a megjelenített csapat egy másolatát a
saját Csapatbuildedként menti, és megnyitja, hogy kedvedre módosítsd.
A Csapatbuild mérete a szerkesztőjében változtatható: kisebb méret
elhagyja az utolsó tagokat, nagyobb üreseket ad hozzá.

## Játssz egy Véletlen Arénát

A leggyorsabb út a harcba. A **Véletlen Aréna** képernyőn kattints annak
a karakternek a kártyájára, amellyel játszol, válassz csapatméretet,
**1v1**, **2v2** vagy **4v4**, a sáv **Csapatméret** nyilaival, aztán
nyomd meg a címsorban a **Meccskeresés** gombot, és várj: más
játékosokkal kerülsz egy csapatba, egy másik csapat ellen, egy véletlen
pályán. A sor a háttérben vár: a Véletlen Arénán maradsz, és közben
bárhová mehetsz, a buildjeidhez, a felszereléshez, az Opciókhoz, a
Súgóhoz vagy a zeneszerkesztőhöz, de nem válthatsz karaktert, nem
hozhatsz létre és nem léphetsz be lobbiba, és nem módosíthatod egy mód
csapatméretét. A Csapataréna és a többi lobbiképernyő kiírja, hogy
sorban vagy; a csapatméret minden módban azt a
méretet mutatja, amellyel sorba álltál. Egy forgó gyűrű a felső sávon a
**Súgó**tól balra mutatja, hogy sorban vagy; kattints rá a sorért, a
várakozási időért, hogy hányan keresnek, és a **Sor elhagyása**
gombért. Amikor meccs akad, bárhol is vagy, a versus képernyőjére
kerülsz. Ha várakozás közben bezárod a lapot, azonnal kikerülsz a
sorból.

Ha nyersz, a következő meccs magától jön. A győztes csapat együtt marad, és egyként áll újra sorba, hacsak nem nyomod meg a **Kilépés a csapatból** gombot; a teljes csapat nélküli győztes 10 másodperc múlva egyedül áll újra sorba, hacsak nem nyomod meg a **Leállítás** gombot. Vereség vagy döntetlen után választhatod az **Újra sorba** lehetőséget.

Minden meccs az eredményeivel ér véget, legyen sorból, indított vagy lobbiban,
és mellettük két diagram meséli el a meccs menetét; a sor képernyője egy
sorból indult meccs után újra megmutatja őket. A **Megnézem**, az eredmények
fölött, kilép a meccsből és újra lejátssza; később a **Meccsek** oldalon is
megtalálod. A **Te** a kiosztott sebzésedet, az elszenvedett sebzést, a
gyógyítást és az Energiát rajzolja; a **Csapatok** minden csapat
életerő-készletét rajzolja az összesített sebzése fölé. Az időtengely alatti
jelek az öléseket, halálokat, megszakításokat, foglalásokat és
feltámasztásokat mutatják: mutass rá egyre, vagy lépj rá Tabbal, hogy
elolvasd, mi történt. Nyomj meg egy jelmagyarázat-elemet a vonala elrejtéséhez
vagy megjelenítéséhez. Telefonon a diagramok az eredmények alatt vannak,
amelyek téged és két másik játékost mutatnak, amíg meg nem nyomod az **Összes
mutatása** gombot.

A [Meccsek](modes.md#meccsjegyzőkönyvek) oldal **Saját meccsek** gombja az utolsó 50 meccsedet mutatja, a legújabbat elöl: nyiss meg egyet, hogy lásd a buildjeit, a **Statisztika** és a **Diagram** alatt pedig újra a pontjait és a grafikonjait. Csak ebben a böngészőben maradnak meg, a jelenlegi játékoskulcsodhoz.

## Meccs indítása vagy csatlakozás

Mindig egy lobbiban vagy: attól a pillanattól, hogy az oldal megnyílik,
egy saját lobbit tart fenn. A lobbi az osztagod: a felső sávon a
Ranglista és a Zene között lévő **Lobbi** egy ablakot nyit a meghívó
linkkel, a Nyitva/Zárva és a Kilép gombbal, és azzal a listával, hogy
ki van benne; a jelvénye megszámolja őket.

- **Meghívás:** nyomd meg a Lobbi ablakban a **Meghívó másolása** gombot,
  és küldd el a linket a barátaidnak. A lobbid titkos kulcsát tartalmazza,
  ezért csak azokkal oszd meg, akiket be akarsz engedni. Ha a böngésződ
  megtagadja a másolást, a link kijelölve jelenik meg: másold ki kézzel.
- **Nyisd meg a lobbidat**, mielőtt a barátaid belépnek: a lobbid
  **Zárva** indul (csukott lakat), és senki sem léphet be, még a linkkel
  sem. Nyomd meg a Lobbi ablakban a **Zárva** gombot, hogy megnyisd:
  kiemelt nyitott ajtóvá válik, **Nyitva**, és onnantól bárki beléphet,
  akinél megvan a link. Nyomd meg újra, hogy bezárd: a már bent lévő
  barátok maradnak, új senki sem jut be. Amíg zárva van, a vendég a
  lakatot és a „Lobbi zárva” feliratot látja a Lobbi ablakban.
- **Belépés:** nyisd meg a kapott meghívó linket, új lapon, vagy egy már
  nyitott lap címsorába illesztve. A Lobbi ablak **Belépés lobbiba**
  mezője is elfogad beillesztett linket. A saját lobbid nyitva marad,
  amíg a belépés meg nem történik. Bent a Lobbi ablak a **Lobbi**
  feliratot mutatja, és a **Kilép** gombja visszavisz egy friss saját
  lobbiba, új meghívó linkkel. Az a link, amelyet egy lobbi képernyőjén
  vagy meccs közben nyitsz meg, arra kér, hogy előbb menj vissza a
  menübe. Ha megszakad a kapcsolatod, vagy újratöltöd vagy újra
  megnyitod az oldalt, a helyedet 30 másodpercig megtartják, és
  visszakerülsz rá.
- **Valaki eltávolítása:** házigazdaként nyomd meg a Lobbi ablakban egy
  játékos neve melletti **×** gombot, meccsen kívül. Közlik vele, hogy a
  házigazda eltávolította, kap egy friss saját lobbit, és amíg a tiéd
  fennáll, nem léphet vissza.
- **Ha a házigazda kilép:** ha a házigazda a **Kilép** gombot nyomja, amíg a csapat a lobbiban van, nem keres meccset és nem játszik, a lista következő játékosa lesz a házigazda, ti pedig együtt maradtok ugyanazzal a móddal, pályával, csapatokkal és Nyitva/Zárva beállítással. A botok nem maradnak, és akiket a régi házigazda eltávolított, kint maradnak. Mindenki, aki marad, megtudja, ki ment el és ki most a házigazda. Az egyedül lévő házigazda egyszerűen kilép.
- **Oszd meg a relayedet:** egyes barátok csak egy TURN relayen keresztül
  érnek el. Amikor egy barátod, aki futtat ilyet, elküldi neked a relay
  linkjét, nyisd meg, és nyomd meg az **Igen** gombot: ez lesz a relayed,
  és minden lobbiban felajánlja a játék, ahol vagy, nem csak azokban,
  amelyeket te hoztál létre. Az a játékos, aki nem éri el közvetlenül a
  házigazdát, néhány másodperc után ezen keresztül lép be, beállítani
  semmit sem kell. Minden játékos saját belépést kap, amely 1 óráig
  érvényes, és megújul, amíg bent marad; lobbinként legfeljebb 8
  játékos. Az **Opciók → relay (TURN)** mutatja: az így relayen keresztül
  csatlakozó játékos ott ezt olvassa: **A relayt megosztotta:** és a
  megosztó nevét; amíg te osztod meg, ez áll: **A relayedet … játékossal
  osztod meg**, a játékosok számával. A leállításhoz vedd ki a pipát
  **A relayem megosztása a lobbijaimmal** elől az **Opciók → relay
  (TURN)** részben. Az a relay, amelyet ott kézzel írsz be, mindig csak a
  tiéd.
- **Az osztagod jön veled:** ha barátok voltak a lobbidban, a felső sáv
  előbb rákérdez (**Belép**, hogy menj, Esc, hogy maradj), és amint bent
  vagy, követnek a barátod lobbijába. Aki nem tud bejutni, mert megtelt,
  vagy közben bezárták, kap egy friss saját lobbit, és megtudja, miért.

**A házigazda választja a módot** a sávon, és mindenki képernyője
követi; a vendég módjai zárolva vannak. A **Karakterszerkesztő**, a
**Csapatszerkesztő** és a **Meccsek** mindenki számára nyitva áll, és
megnyitásuk nem hagyja el a lobbit. Egy mód képernyőjén lépj be egy
csapatba, és amikor mindenki bent van, a házigazda megnyomja az
**Indítás** gombot; minden helyet, amelyet senki sem foglal el, botok
töltenek be. A lobbi név szerint sorolja fel a játékosokat: azzal
játszol, amely karaktert a Csapatlobbiban magadnak foglalsz, így a
belépéshez nem kell saját karakter. A **Véletlen Aréna** csak akkor áll
sorba, ha egyedül vagy a lobbidban: hagyd el az osztagot, vagy játssz
egy Saját játékot. Az ott választott karakterrel játszik; ha másikat
választasz, a következő meccstől azzal játszol.

A **Csapataréna**, a **Hősök Útja** és a **GvG** csak az adott mód
pályáit kínálja: a **Csapataréna** a Megsemmisítés, az Ölésverseny és a
Papirtás pályáit, a **Hősök Útja** az Ereklyefutam, A domb ura és a
Pontfoglalás pályáit, a **GvG** pedig a Céhcsatáét. A **Saját játék**
minden pályát kínál, és a házigazdája a csapatok fölött választ egyet. A **Csapatbuildjeid** egyedül a
**Csapatszerkesztőben** vannak, és a lobbi előtt egyet sem választasz. A
**Saját játékban**, amikor a házigazda indít, a lobbi megnyitja a
[Csapatlobbit](modes.md#csapatlobbi): javasolj ott egy Csapatbuildet,
kattints egy kártyára, amely minden tag fegyvereit és készségeit
mutatja, hogy rá szavazz, vagy szavazz a **Véletlen**
kártyára, aztán kattints egy helyre, hogy elfoglald valamelyik karakterét.
Minden lépés megvárja, hogy minden játékos megtegye. A helyek a játékosokat és a kasztjaikat
sorolják fel; a meccsen a karakter neve látszik.

A **Csapatarénában** (oldalanként 2, 4 vagy 8, a házigazda
**Csapatmérete** szerint a sávon), a **Hősök Útján** és a **GvG**-ben
(oldalanként 8) a lobbid az egyik oldal, az osztagod, és nincs Indítás,
botszám vagy **Meccskeresés**: a Csapatlobbi abban a pillanatban
megnyílik az osztag minden játékosának, amikor a házigazda megnyitja a
módot, csak pontosan ilyen méretű Csapatbuildekkel; minden hely, amelyet
senki sem foglal el, bot. A sáv mellette marad, és ez a kiút: a sáv
bármely másik eleme elhagyja a lobbit, és megnyitja azt az elemet. A keresés magától indul,
amint a build ki van választva, és minden játékos elfoglalt egy helyet:
az osztag sorba áll, és
ugyanaz a forgó gyűrű mutatja a **Súgó**tól balra: az ablaka megnevezi a
sort (**Csapataréna 2v2**, **Hősök Útja · 3. kör**, **Céh a céh
ellen**) a várakozási idővel, a Csapatarénában pedig azt is, hány
csapat keres, a tiédet is beleértve: \`2 csapat keres\`. Ott csak a
házigazdának van **Sor elhagyása** gombja. Ha a házigazda bezárja a
lapját, az osztag azonnal kikerül a sorból. Amikor felbukkan egy másik,
ugyanabban a módban sorban álló csapat, a mód valamelyik pályáján
játszotok ellenük, mindkét oldal a saját buildjeivel, utána pedig
visszatértek a lobbitokba. A házigazda bármikor kiléphet a sorból a
gyűrű ablakából, és az osztag visszakerül a Csapatlobbija szavazásához;
a vendég, aki kilép, az egész osztagot kiveszi a
sorból. Amíg nem jön másik csapat, a gyűrű ablaka 30 mp-et
számol vissza egy **bemelegítésig** a **Bemelegítés indítása most** gombján: egy meccs a saját lobbidban egy
véletlen előre beállított botcsapat ellen. Semmibe nem számít, sem a
pontszámba, sem a Meccselőzményekbe, és végig sorban maradtok: a
meccs ☰ jele forgó gyűrűvé válik, amely ezt jelzi, a házigazda pedig a
listájában elsőként találja a **Sor elhagyása** gombot. Amikor egy
bemelegítés véget ér, az eredményén maradtok, és a következő 10 mp múlva
indul; a **Vissza az előtérbe** gomb addig is az osztag lobbijába visz,
továbbra is sorban. Egyik bemelegítés követi a másikat, amíg
csapat nem akad; akkor a bemelegítés azonnal véget ér, és mentek a
meccsetekre. A házigazda várakozás helyett megnyomhatja
a **Bemelegítés indítása most** gombot; a vendég szürkén látja. A
[Hősök Útján](modes.md#hősök-útja) nincs bemelegítés, az egy, a te
körödben lévő csapatra vár.

![Csapataréna: a csapatméret nyilai a sáv alján, és a lobbid csapata, amelyhez csatlakozhatsz](../img/team-arena-1.png)

## A neved, céhjeled és köpenyed

Nyisd meg az **Opciókat** a felső sáv ⚙ gombjával: a **játékos** része
azt tartalmazza, ami a tiéd, bármivel is játszol. A játék az első
látogatásodkor ad egy **Nevet**, például \`AshenWolf\`; írd felül, hogy
megváltoztasd. Üresen hagyva \`Játékos\` néven játszol. Írj mellé egy
2–4 betűből vagy számjegyből álló **Céhjelet**, és mindenki látja a
neved után, például \`Ente [VIBE]\`. Ha van céhjeled, alatta megjelenik a
**Céhköpeny** tervező: válassz bármilyen köpeny- és szegélyszínt,
rajzolj egy címert, és a tested minden meccsen viseli a köpenyt: álló helyzetben
a válladról lóg, és kicsit leng a szélben, mozgás közben mögötted lobog, annál
messzebbre, minél gyorsabban haladsz, forduláskor késve fordul utánad, megálláskor
pedig előrelendül.
A címere a köpeny hátán látszik, valahányszor a figurád elfordul a kamerától.
A menüben a karaktereid is mutatják. A **Nincs köpeny** leveszi. A csapatod kékjéhez vagy az ellenfeleid pirosához túl közeli szín rajzoláskor kicsit eltolódik tőle, hogy egyik köpeny se hasonlítson egy csapatra.

A módosítás azonnal érvényes abban a lobbiban, amelyikben vagy.

**Rajzold meg az emblémádat.** A 16×16-os emblémarács mindig a köpeny és a szegély színe alatt van. Válassz színt vagy **Üres** mezőt, majd rajzolj a **Ceruza** eszközzel, radírozz a **Radír** eszközzel, vagy színezz ki egy területet a **Kitöltés** eszközzel. A **Szín hozzáadása** újabb színt ad az emblémához, legfeljebb 15-öt, a mellettük lévő színválasztó pedig megváltoztatja a kiválasztott színt mindazzal együtt, ami vele van rajzolva. A **Kiindulás** nyolc forma egyikét teszi a rácsra a kiválasztott színnel. A **Tükrözés** egyszerre festi a bal és a jobb felet. A **Törlés** kiüríti a rácsot, a **Vissza** egy lépést visszalép. A rács melletti kis nézet akkorának mutatja az emblémát, mint egy meccsen. Minden vonás megmarad, amint befejezed. A nyilak és a szóköz billentyűzetről is rajzolnak.

A köpenytervező alatti **Céhlink másolása** egy linket másol, amely a céhjeledet és a köpenyedet viszi. Aki megnyitja, ezt a kérdést kapja: **Csatlakozol a(z) [VIBE] céhhez?**: a **Csatlakozás** megadja neki a céhjeledet és a köpenyedet, a **Nem** semmit sem változtat. Bárki küldhet ilyen linket, és senkié sem egy céhjel, ezért a játék mindig előbb kérdez.

## Nyelv

A játék a böngésződ nyelvén indul, ha megvan neki, különben angolul.
Válassz másikat az **Opciók → nyelv** alatt: az oldal azon a nyelven
töltődik újra, és onnantól megtartja. A készségek, pályák és tárgyak
nevei egyelőre angolul vannak. Amíg
másokkal vagy egy lobbiban, sorban állsz vagy meccsen vagy, a választás
zárolva van, mert az újratöltés kidobna. A játékosnevek úgy maradnak,
ahogy a játékosaik leírták őket.

## Meccs nézése

Egy olyan lobbiban, ahol éppen meccs folyik, bárki, aki nincs
csapatban, megnyomhatja a **Néz** gombot. Az egész meccset látod,
mindkét csapatot, mindent **10 másodperces késéssel**, így senki, aki
néz, nem tudja bemondani a másik csapat lépéseit. Nem tudsz mozogni,
célozni vagy varázsolni. A kamera egy játékost követ: a **Tab** a
következő élőt követi, a **Shift+Tab** az előzőt, és a célpontkeret
mutatja, kit követsz. Az **Esc** vagy a **Kilép** visszavisz a
lobbiba; a meccs nélküled megy tovább.

## Online játék

Az online játék peer to peer: a meccsed többi játékosa látja az IP-címedet.

## Meccs közben

- Kattints a talajra, hogy odasétálj, vagy mozogj a **W A S D** billentyűkkel
  vagy a nyílbillentyűkkel.
- Kattints jobb gombbal egy ellenségre, hogy célba vedd, vagy nyomd meg
  a **Tab** billentyűt a következőért. Nyomd meg a **Space** billentyűt,
  vagy kattints duplán az ellenségre, hogy megtámadd.
- A nyolc készséged az **1**–**8** billentyűkön van, az első hellyel kezdve. A
  sávon lévő készségre kattintva is használhatod.
- Az **Esc** megszakítja, amit éppen csinálsz. Minden billentyű átállítható az
  **Opciók** között, az irányítás részben; a VibeWars előbeállítás a Q W E R és
  A S D F billentyűkre teszi a készségeket, és a nyílbillentyűkkel mozog.
  Mindegyik megtalálható az [Irányítás](controls.md) oldalon.

A jobb felső sarokban lévő [?] gomb újra megnyitja ezt a Súgót; meccs
közben a **☰** mögött van, jobb fent.
`;export{e as default};
//# sourceMappingURL=getting-started-DniM1fNe.js.map