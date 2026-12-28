var e=`# Začíname

VibeWars je tímový boj v malej aréne. Každý hráč si prinesie jednu
postavu s ôsmimi schopnosťami. Tím, ktorý vyhrá boj, vyhrá zápas.
Nepotrebuješ účet a nič neinštaluješ: hra beží v tejto karte prehliadača.
Hraj ju s klávesnicou a myšou alebo dotykom na telefóne či tablete: pozri
[Dotyk](controls.md#dotyk).

Bez hardvérovej akcelerácie grafiky sa aréna kreslí bez svojich svetiel a tieňov, aby zostala plynulá.

## Výučba

Keď VibeWars otvoríš prvýkrát, ponúkne ti krátku výučbu: prechádzku kaňonom, ktorá ťa naučí pohybovať sa a bojovať. Potom pokračuje v menu, krok za krokom: zmeň zameranie svojej postavy, zostav tím pre dvoch a zaraď ten tím do radu na prvý zápas 2v2 v Tímovej aréne. Kým krok ukazuje na ovládací prvok, zvyšok menu je stmavený. Výučbu môžeš kedykoľvek preskočiť tlačidlom **Preskočiť výučbu**. V menu si ju môžeš kedykoľvek zahrať znova cez **Pomoc → Spustiť výučbu znova**. Prechádzka kaňonom končí posledným bojom, ktorý trvá najviac dve minúty. Ak dovtedy nikto nevyhrá, končí remízou. Poslednou zastávkou v kaňone je svätá sieň: odnes relikviu k svätyni pre požehnanie ducha, potom potiahni skrytú páku, ktorú ti ukáže, a vstúp teleportom do toho posledného boja.

## Lišta režimov

Lišta na ľavej strane hlavnej obrazovky obsahuje
[režimy](modes.md), zhora nadol: ![Náhodná aréna](../../../apps/web/public/icons/mode/random-arena.svg) **Náhodná aréna**, ![Tímová aréna](../../../apps/web/public/icons/mode/team-arena.svg) **Tímová aréna**,
![Výstup hrdinov](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Výstup hrdinov**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** a ![Vlastná hra](../../../apps/web/public/icons/mode/hosted-game.svg) **Vlastná hra**. Pod režimami je
**Veľkosť tímu**, \`‹ 4v4 ›\`: šípky prepínajú na najbližšiu menšiu alebo
väčšiu veľkosť, ktorú obrazovka hrá. Každá obrazovka si pamätá svoju
a otvorí sa vo veľkosti, ktorú hrá (GvG v 8v8). Pod tým je ![Tvorba postáv](../../../apps/web/public/icons/mode/characters.svg) **Tvorba postáv**,
kde si vytváraš postavy, a ![Tvorba tímov](../../../apps/web/public/icons/mode/teams.svg) **Tvorba tímov**, kde si vytváraš
[tímové buildy](skills-and-builds.md#tímové-buildy), a potom
![Zápasy](../../../apps/web/public/icons/mode/matches.svg) **Zápasy**, [odohrané zápasy](modes.md#záznamy-zápasov) tak, ako ich
nahlásili ich hostitelia, a aj tvoje vlastné. Hra sa otvorí na tej
položke, ktorú si použil naposledy.
Na telefóne drženom na výšku je lišta schovaná za tlačidlom vľavo hore na obrazovke, ktoré ukazuje ikonu aktuálneho režimu.

## Vytvor si postavu

Tvoje postavy sú karty na obrazovke **Tvorba postáv**, najnovšie ako prvé.
Postava, ktorú ti vylosovalo prvé spustenie, je vždy posledná: je to build
PvX a nesie jeho názov.

1. Stlač **Nová postava**.
2. Vyber **hlavné povolanie**, teda to, čím tvoja postava predovšetkým je,
   a **vedľajšie povolanie**, ktoré ti požičia svoje schopnosti, ale nie
   svoj hlavný atribút.
   Kdekoľvek sa postava ukazuje, v zápase, v ponukách aj v rozhraní, je ikonou jej povolania ikona jej hlavného povolania vo farbe jej vedľajšieho povolania, bez vedľajšieho bledá.
3. Naplň **lištu schopností** ôsmimi schopnosťami z knižnice schopností.
4. Rozdeľ **body atribútov**. Atribút posilňuje schopnosti, ktoré ho
   používajú; čísla v popise schopnosti sa menia podľa toho, ako body
   rozdeľuješ.
5. Stlač **Uložiť**.

Editor ti povie, keď sa build nedá hrať, napríklad keď sú na jednej lište
dve elitné schopnosti. Postavu zmeníš kliknutím na jej kartu alebo na jej
**Upraviť**. Hrať sa dá aj s postavou, ktorá ešte nemá žiadne schopnosti,
len so základným útokom.

Postava, pod ktorou sa zmenili pravidlá hry, má červené pruhy a označenie
**Neplatné**. Nemôžeš s ňou hrať, kým ju cez **Upraviť** neupravíš na
povolený build a neuložíš.

Nevieš, čo si vziať? Náhodná štartovacia postava je označená
**Náhodná** a má čiarkovaný obrys. Tlačidlo **Znova** na nej ti dá nový
náhodný build na vyskúšanie. Náhodné buildy sú dobre hodnotené PvP buildy
z [PvX wiki](https://gwpvx.fandom.com/), každý s názvom, aký má na wiki,
a so svojimi povolaniami: „Gust (E/Me)“.

Aj **Tvorba tímov** začína náhodným tímovým buildom, hotovým tímom
pre tímové lobby v každej veľkosti, 2v2, 4v4 a 8v8, označeným rovnako
a vždy posledným. **Tvorba tímov** zobrazuje tímové buildy podľa **Veľkosti
tímu** v bočnej lište, takže zobrazený náhodný build má veľkosť, ktorá je tam
vybraná. **Znova** naň dosadí iný hotový tím. Hotové tímy sú dobre hodnotené
PvP tímové buildy z PvX wiki; pre veľkosť, ktorú PvX nemá, sa zostavia zo
sólových buildov PvX. **Klonovať** uloží kópiu zobrazeného tímu ako tvoj
vlastný tímový build a otvorí ju, aby si ju mohol zmeniť podľa seba.
Veľkosť tímového buildu zmeníš v jeho editore: menšia veľkosť odoberie
posledných členov, väčšia pridá prázdnych.

## Zahraj si Náhodnú arénu

Najrýchlejšia cesta do boja. Na obrazovke **Náhodná aréna** klikni na kartu
postavy, za ktorú hráš, vyber veľkosť tímu, **1v1**, **2v2** alebo
**4v4**, šípkami **Veľkosti tímu** v lište, potom stlač **Nájsť zápas** v
záhlaví a čakaj: dostaneš sa do tímu s inými hráčmi, proti inému tímu, na
náhodnej mape. Fronta čaká na pozadí: zostávaš v Náhodnej aréne a medzitým
môžeš ísť kamkoľvek, k svojim buildom, výbave, do Nastavení, Pomoci alebo
hudobného editora, ale nemôžeš zmeniť postavu, hostiť lobby ani sa k nejakému
pripojiť, ani zmeniť veľkosť tímu režimu. Tímová aréna a ostatné obrazovky
lobby povedia, že si vo fronte; veľkosť tímu
ukazuje vo všetkých režimoch veľkosť, s ktorou si vo fronte. Točiaci sa
krúžok vľavo od **Pomoc** v hornej lište ukazuje, že si vo fronte; kliknutím
naň uvidíš frontu, čas čakania, koľko hráčov hľadá a **Opustiť frontu**.
Keď sa zápas nájde, odkiaľkoľvek ťa prenesie na jeho úvodnú obrazovku.
Zatvorením karty počas čakania okamžite opustíš frontu.

Keď vyhráš, ďalší zápas príde sám. Víťazný tím zostane spolu a znova sa zaradí do fronty ako jeden, ak nestlačíš **Opustiť tím**; víťaz bez celého tímu sa po 10 sekundách zaradí znova sám, ak nestlačíš **Zastaviť**. Po prehre alebo remíze môžeš zvoliť **Znova do fronty**.

Každý zápas končí svojím skóre, či už z frontu, hostený, alebo v lobby, a vedľa
neho rozprávajú dva grafy priebeh zápasu v čase; obrazovka frontu ich po zápase
z frontu ukáže znova. **Sledovať** nad skóre opustí zápas a prehrá ho znova;
neskôr ho nájdeš aj na stránke **Zápasy**. **Ty** kreslí tvoje spôsobené
poškodenie, prijaté poškodenie, liečenie a Energiu; **Tímy** kreslí zásobu
zdravia každého tímu nad jeho celkovým poškodením. Značky pod časovou osou
ukazujú zabitia, smrti, prerušenia, obsadenia a oživenia: ukáž na jednu alebo
na ňu prejdi klávesom Tab a prečítaš si, čo sa stalo. Stlačením položky legendy
skryješ alebo zobrazíš jej čiaru. Na telefóne sú grafy pod skóre, ktoré ukazuje
teba a dvoch ďalších, kým nestlačíš **Zobraziť všetko**.

**Moje zápasy** na stránke [Zápasy](modes.md#záznamy-zápasov) ukazujú tvojich posledných 50 zápasov, najnovšie prvé: otvor jeden a uvidíš jeho buildy a pod **Štatistiky** a **Diagram** znova jeho skóre a grafy. Uchovávajú sa len v tomto prehliadači, pre tvoj súčasný kľúč hráča.

## Hostiť zápas alebo sa pripojiť

Vždy si v lobby: od chvíle, keď sa stránka otvorí, hostí jedno
vlastné. Lobby je tvoja družina: **Lobby** v hornej lište, medzi
Rebríčkom a Hudbou, otvorí okno s pozývacím odkazom, voľbami
Otvorené/Zatvorené a Odísť a zoznamom toho, kto v ňom je; odznak ich
spočíta.

- **Pozvanie:** stlač **Kopírovať pozvánku** v okne Lobby a pošli odkaz
  priateľom. Obsahuje tajný kľúč tvojho lobby, takže ho zdieľaj len s ľuďmi,
  ktorých tam chceš. Ak prehliadač kopírovanie odmietne, odkaz sa zobrazí
  označený: skopíruj ho ručne.
- **Otvor svoje lobby** skôr, než sa priatelia pripoja: tvoje lobby začína
  **Zatvorené** (zamknutý zámok) a nikto sa doň nedostane, ani s odkazom.
  Stlačením **Zatvorené** v okne Lobby ho otvoríš: zmení sa na zvýraznené
  otvorené dvere, **Otvorené**, a každý s odkazom sa potom môže pripojiť.
  Ďalším stlačením ho zatvoríš: priatelia, ktorí už sú dnu, zostanú a nikto
  nový sa nedostane dnu. Hosť vidí zámok a „Lobby zatvorené“ v okne Lobby,
  kým je zatvorené.
- **Pripojenie:** otvor pozývací odkaz, ktorý ti poslali, v novej karte alebo
  ho vlož do adresného riadku už otvorenej. **Pripojiť sa k lobby** v okne Lobby prijme aj vložený odkaz. Tvoje vlastné lobby zostane otvorené,
  kým sa pripojenie nedokončí. Keď si dnu, okno Lobby ukazuje **Lobby**
  a jeho **Odísť** ťa vráti do nového vlastného lobby s novým pozývacím
  odkazom. Odkaz otvorený na obrazovke lobby alebo v zápase ťa požiada, aby si
  sa najprv vrátil do menu. Ak ti vypadne spojenie alebo stránku znova načítaš
  či otvoríš, tvoje miesto sa drží 30 sekúnd a vrátiš sa späť naň.
- **Odstránenie hráča:** ako hostiteľ stlač **×** vedľa mena hráča v okne
  Lobby, mimo zápasu. Hráč sa dozvie, že ho hostiteľ odstránil, dostane nové
  vlastné lobby a do tvojho sa už nemôže vrátiť, kým trvá.
- **Keď hostiteľ odíde:** ak hostiteľ stlačí **Odísť**, kým je partia v lobby, nehľadá zápas a nehrá ho, hostiteľom sa stane ďalší hráč v zozname a ostatní zostanete spolu, s rovnakým režimom, mapou, tímami aj nastavením Otvorené/Zatvorené. Boti nezostanú a hráči, ktorých starý hostiteľ odstránil, zostanú vonku. Všetci, čo zostanú, sa dozvedia, kto odišiel a kto je teraz hostiteľ. Hostiteľ sám v lobby ho jednoducho opustí.
- **Zdieľaj svoje relé:** niektorí priatelia sa k tebe dostanú len cez relé
  TURN. Keď ti priateľ, ktorý nejaké prevádzkuje, pošle odkaz na svoje relé,
  otvor ho a stlač **Použiť**: stane sa tvojím relé a ponúka sa v každom
  lobby, v ktorom si, nielen v tých, ktoré hostíš. Hráč, ktorý sa k hostiteľovi
  nedostane priamo, sa potom po niekoľkých sekundách pripojí cez neho, bez
  akéhokoľvek nastavovania. Každý hráč dostane vlastné prihlásenie, platné
  1 hodinu a obnovované, kým zostáva, najviac 8 hráčov na lobby. Ukazuje to
  **Nastavenia → relé (TURN)**: hráč pripojený týmto spôsobom tam číta **Relé
  zdieľa** a meno toho, kto ho zdieľa; kým zdieľaš, píše sa tam **Zdieľaš
  svoje relé s** a počet hráčov.
  Ak chceš prestať, zruš zaškrtnutie **Zdieľať moje relé v mojich lobby** v
  **Nastavenia → relé (TURN)**. Relé, ktoré tam zadáš ručne, je vždy len tvoje.
- **Družina ide s tebou:** ak si mal v lobby priateľov, horná lišta sa najprv
  opýta (**Pripojiť** na odchod, Esc na zostanie), a keď si dnu, nasledujú
  ťa do lobby tvojho priateľa. Kto sa dnu nedostane, lebo je plné alebo sa
  medzitým zatvorilo, dostane nové vlastné lobby a dozvie sa prečo.

**Hostiteľ vyberá režim** na lište a obrazovka všetkých sa prispôsobí;
hosťom sú režimy zamknuté. **Tvorba postáv**, **Tvorba tímov** a
**Zápasy** sú otvorené pre všetkých a ich otvorením lobby neopustíš. Na
obrazovke režimu sa pridaj k tímu a keď sú všetci dnu, hostiteľ stlačí
**Spustiť zápas**; boti hrajú každé miesto, ktoré nikto nezaberie. Lobby
uvádza hráčov podľa mena: to, za koho hráš, je postava, ktorú si zaberieš v
tímovom lobby, takže na pripojenie nepotrebuješ vlastnú postavu. **Náhodná
aréna** ťa zaradí do fronty, len keď si v lobby sám: opusti družinu alebo
si zahraj Vlastnú hru. Hrá sa s postavou, ktorá je tam vybraná; ak vyberieš
inú, hráš s ňou od ďalšieho zápasu.

**Tímová aréna**, **Výstup hrdinov** a **GvG** ponúkajú len mapy daného
režimu: **Tímová aréna** mapy Anihilácie, Počtu zabití a Anihilácie kňaza,
**Výstup hrdinov** mapy Behu s relikviou, Kráľa kopca a Dobývania bodov
a **GvG** mapy Cechovej bitky. **Vlastná hra** ponúka každú mapu a jej hostiteľ jednu vyberie nad tímami. Tvoje
**Tímové buildy** sú len na obrazovke **Tvorba tímov** a pred lobby žiadny
nevyberáš. Vo **Vlastnej hre** sa po spustení hostiteľom otvorí
[tímové lobby](modes.md#tímové-lobby): tam navrhni tímový build, klikni na
kartu, ktorá ukazuje zbrane a schopnosti každého člena, aby si zaň
hlasoval, alebo hlasuj za kartu **Náhodný**, a potom klikni na
miesto, aby si si zabral jednu z jeho postáv. Každý krok čaká, kým ho
neurobia všetci hráči.
Miesta uvádzajú hráčov a ich povolania; meno postavy sa zobrazí v zápase.

V **Tímovej aréne** (2, 4 alebo 8 na stranu, podľa **Veľkosti tímu**
hostiteľa na lište),
vo **Výstupe hrdinov** a v **GvG** (8 na stranu)
je tvoje lobby jedna strana, tvoja družina, a nie je tu Spustiť, počet
botov ani **Nájsť zápas**: tímové lobby sa otvorí hneď, ako hostiteľ otvorí
režim, každému hráčovi v družine, len s tímovými buildmi presne tej
veľkosti; každé miesto, ktoré nikto nezaberie, je bot. Lišta zostáva vedľa neho a je cestou
von: ktorákoľvek iná položka na nej opustí lobby a otvorí tú položku. Hľadanie sa začne
samo, keď je build vybraný a každý hráč si zabral miesto: družina sa
zaradí do fronty a ten istý točiaci sa krúžok
vľavo od **Pomoc** to ukazuje: jeho okno pomenúva frontu (**Tímová aréna 2v2**,
**Výstup hrdinov · kolo 3**, **Cech proti cechu**) s časom čakania a v
Tímovej aréne aj počtom hľadajúcich tímov vrátane tvojho: \`2 tímy hľadajú\`.
**Opustiť frontu** tam má len hostiteľ. Zatvorením karty hostiteľa družina
okamžite opustí frontu. Keď sa objaví iný tím vo fronte toho istého režimu,
hráte proti nemu na jednej z máp režimu, každá strana so svojimi buildmi, a
potom sa vrátite do svojho lobby. Hostiteľ môže kedykoľvek opustiť frontu v okne krúžku a družina je späť v hlasovaní svojho tímového lobby; hosť, ktorý odíde, vyradí z fronty celú družinu. Kým
nepríde žiadny iný tím, okno krúžku odpočítava 30 s do
**rozcvičky** na svojom tlačidle **Začať rozcvičku hneď**: zápasu vo vlastnom lobby proti náhodnému prednastavenému
tímu botov. Nič sa za ňu nezapočítava, žiadne hodnotenie ani História
zápasov, a celý čas zostávate vo fronte: ☰ zápasu sa zmení na točiaci sa
krúžok, ktorý to hovorí, a hostiteľ nájde **Opustiť frontu** v jeho zozname
ako prvé.
Keď rozcvička skončí, zostávate na jej výsledku a ďalšia začne o 10 s neskôr;
**Späť do lobby** vás medzitým vráti do lobby družiny, stále vo fronte.
Rozcvičky idú jedna za druhou, kým sa nenájde tím; potom sa rozcvička
okamžite skončí a idete do svojho zápasu. Hostiteľ môže
stlačiť **Začať rozcvičku hneď** a nečakať; hosť vidí tlačidlo sivé. Vo
[Výstupe hrdinov](modes.md#výstup-hrdinov), ktorý čaká na tím vo vašom
kole, rozcvičky nie sú.

![Tímová aréna: šípky veľkosti tímu dole na lište a tím tvojho lobby, ku ktorému sa pridáš](../img/team-arena-1.png)

## Tvoje meno, značka cechu a plášť

Otvor **Nastavenia** cez ⚙ v hornej lište: sekcia **hráč** obsahuje to, čo
je tvoje bez ohľadu na to, čo hráš. Hra ti pri prvej návšteve dá
**Meno**, napríklad \`AshenWolf\`; prepíš ho, ak ho chceš zmeniť. Ak zostane
prázdne, hráš ako \`Hráč\`. Vedľa zadaj **Značku cechu** s 2 až 4 písmenami
alebo číslicami a každý ju uvidí za tvojím menom, napríklad
\`Ente [VIBE]\`. So zadanou značkou sa pod ňou objaví návrhár **Cechový plášť**:
vyber ľubovoľnú farbu plášťa a lemu, nakresli znak a tvoje telo bude plášť nosiť v každom
zápase: keď stojíš, visí ti z pliec a trochu sa hojdá vo vetre,
keď sa pohybuješ, veje za tebou, a čím rýchlejšie ideš, tým ďalej, keď sa otáčaš,
stočí sa s oneskorením, a keď zastaneš, švihne dopredu. Jeho znak je vidno na chrbte plášťa vždy, keď sa tvoja postava otočí
od kamery. Ukazujú ho aj tvoje postavy v menu. **Bez plášťa** ho zloží. Farba príliš blízka modrej tvojho tímu alebo červenej tvojich nepriateľov sa pri kreslení trochu odkloní, aby žiadny plášť nevyzeral ako tím.

Zmena platí okamžite pre lobby, v ktorom si.

**Nakresli si znak.** Mriežka znaku 16×16 je vždy pod farbami plášťa a lemu. Vyber farbu alebo **Prázdne** a kresli nástrojom **Ceruzka**, gumuj nástrojom **Guma** alebo vyfarbi plochu nástrojom **Výplň**. **Pridať farbu** dá znaku ďalšiu farbu, až 15, a výber farby vedľa nich zmení zvolenú farbu aj so všetkým, čo je ňou nakreslené. **Začať od** položí na mriežku jeden z ôsmich tvarov vo zvolenej farbe. **Zrkadliť** maľuje ľavú a pravú polovicu naraz. **Vymazať** mriežku vyprázdni a **Späť** vráti krok. Malý náhľad vedľa mriežky ukazuje znak taký veľký ako v zápase. Každý ťah sa uloží, hneď ako ho dokončíš. Šípky a medzerník kreslia aj z klávesnice.

**Kopírovať odkaz na cech** pod návrhárom plášťa skopíruje odkaz s tvojou značkou a plášťom. Kto ho otvorí, dostane otázku **Pridať sa do cechu [VIBE]?**: **Pridať sa** mu dá tvoju značku a plášť, **Nie** nič nezmení. Taký odkaz môže poslať ktokoľvek a značku nikto nevlastní, preto sa hra vždy najprv opýta.

## Jazyk

Hra sa spustí v jazyku tvojho prehliadača, ak ho má, inak v
angličtine. Iný vyberieš v **Nastavenia → jazyk**: stránka sa v ňom znova
načíta a odvtedy si ho ponechá. Názvy schopností, máp a predmetov sú zatiaľ
v angličtine. Kým si v lobby s ostatnými, vo fronte alebo v zápase, je voľba
zamknutá, pretože opätovné načítanie by ťa vyhodilo. Mená hráčov zostávajú
tak, ako ich hráči napísali.

## Sledovanie zápasu

V lobby, ktorého zápas práve prebieha, môže ktokoľvek mimo tímu stlačiť
**Sledovať**. Vidíš celý zápas, oba tímy, všetko s **10-sekundovým
oneskorením**, takže nikto, kto sleduje, nemôže prezradiť ťahy druhého tímu.
Nemôžeš sa hýbať, zameriavať ani zosielať. Kamera sleduje jedného hráča:
**Tab** sleduje ďalšieho živého, **Shift+Tab** predchádzajúceho a rámik cieľa
ukazuje, koho sleduješ. **Esc** alebo **Odísť** ťa vráti do lobby; zápas
pokračuje bez teba.

## Online hra

Online hra je peer-to-peer: ostatní hráči v tvojom zápase vidia tvoju
IP adresu.

## V zápase

- Klikni na zem, aby si tam došiel, alebo sa pohybuj **W A S D** alebo šípkami.
- Pravým kliknutím na nepriateľa ho zameriaš alebo stlač **Tab** pre
  ďalšieho. Stlačením **Space** alebo dvojklikom naňho zaútočíš.
- Tvojich osem schopností je na **1** až **8**, od pozície 1. Schopnosť použiješ
  aj kliknutím na ňu na lište.
- **Esc** zruší to, čo práve robíš. Každý kláves sa dá zmeniť v **Nastaveniach**
  v sekcii ovládanie; predvoľba VibeWars dáva schopnosti na Q W E R a A S D F a
  pohyb na šípky. Všetky sú v [Ovládaní](controls.md).

Tlačidlo [?] vpravo hore znova otvorí túto Pomoc; v zápase je v **☰**, vpravo hore.
`;export{e as default};
//# sourceMappingURL=getting-started-BCtfMat6.js.map