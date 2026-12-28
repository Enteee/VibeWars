var e=`# Pelitilat

Jokainen kartta pelaa yhtä pelitilaa. Pelitilat ovat päänäkymän vasemmassa reunassa olevan palkin
kohdat. Kukaan ei valitse kartan pelitilaa, mutta palkin kohta, josta
isännöit, valitsee pelitilat, joita sen aulan kartat pelaavat:
![Tiimiareena](../../../apps/web/public/icons/mode/team-arena.svg) **Tiimiareena** Tuho, Tappolaskenta ja Pappituho, ![Sankarien nousu](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Sankarien nousu**
Reliikkijuoksu, Kukkulan kuningas ja Valtauspisteet, ja ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG**
Kiltataistelu. ![Isännöity peli](../../../apps/web/public/icons/mode/hosted-game.svg) **Isännöity peli** tarjoaa kaikki kartat.
![Satunnaisareena](../../../apps/web/public/icons/mode/random-arena.svg) **Satunnaisareena** valitsee sinulle kartan ja sen mukana pelitilan,
mutta ei koskaan Kiltataistelua, Reliikkijuoksua, Kukkulan kuningasta
eikä Valtauspisteitä. Tiimiareena arpoo jokaiseen otteluun yhden
kartoistaan, Sankarien nousu alkaa ensimmäiseltä kartaltaan, ja vain
Isännöity peli antaa isännän valita, tiimien yläpuolella olevasta Kartta-luettelosta. Minkään muun pelitilan näkymä ei
kerro, mikä kartta on seuraavana: ottelu näyttää sen latautuessaan.

Kahta tiukkojen verkkojen takana olevaa pelaajaa ei voi yhdistää toisiinsa jonossa, joten jono laskee vain pelaajat, joiden kanssa sinut voi yhdistää, ja kertoo sen. Relay kohdassa **Asetukset → relay (TURN)** auttaa.

Jokainen kartta on tehty tietyille tiimikoille, ja pelitila pelaa vain
sen koolle tehtyä karttaa: 8v8 ei koskaan ahtaudu 1v1:lle rakennetulle
areenalle. Palkin **Tiimin koko** käy läpi vain ne koot, joita näytetty
pelitila pelaa.

| Pelitila        | Tiimikoot     | Kartta                                 |
| --------------- | ------------- | -------------------------------------- |
| Satunnaisareena | 1v1, 2v2, 4v4 | arvotaan sinulle, koolle tehty         |
| Tiimiareena     | 2v2, 4v4, 8v8 | arvotaan joka otteluun, koolle tehty   |
| Sankarien nousu | 8v8           | sen kartat järjestyksessä, Saliin asti |
| GvG             | 8v8           | Guild Hall Isle                        |
| Isännöity peli  | mikä tahansa  | isäntä valitsee koolle tehdyn          |

Kiltataistelussa, Reliikkijuoksussa, Kukkulan kuninkaassa tai
Valtauspisteissä tavoite, joka on näytön ulkopuolella tai HUDin alla,
saa ääriviivoitetun nuolen näytön reunaan: teline tai pyhäkkö omistajansa
värissä, harmaana, jos se ei ole kenenkään, alttari kultaisena. Pelaajan
täytetty nuoli piirtyy sen päälle.

Kentällä jokainen tavoite näyttää tilansa. Lippu on viiri tiiminsä
värissä tiiminsä muoto päällään; reliikki on kiviuurna, jonka jalokivi
hehkuu kantajansa värissä, ja uurnassa on tämän tiimin muoto. Kantajan
alla on rengas sen tiimin värissä, ja pudotettu lippu tai reliikki
makaa kyljellään sykkivässä renkaassa. Lipputeline on harmaata kiveä,
kun se on tyhjä; pidettynä sen kannat hehkuvat pitäjän värissä, ja
kaari sen ympärillä täyttyy myötäpäivään kohti 2 minuutin
moraalinnousua. Alttarin yläosa on harmaa, kun kukaan ei pidä sitä, ja
hehkuu pitäjän värissä pitäjän muoto edessään. Tiimin
ylösnousemuspyhäkkö hehkuu sen värissä ja muodossa. Rengas välähtää
telineestä, kun sen kaari täyttyy, alttarista, kun sen pitäjä vaihtuu,
ja pyhäköstä, kun se tuo kuolleensa takaisin. Jos järjestelmässäsi on
vähennetty liike päällä, mikään ei huoju, hengitä eikä välähdä.

Ottelu alkaa jokainen joukkue pidettynä yhdessä lähtöalueellaan: voit kävellä missä tahansa sen sisällä ja käyttää mitä tahansa taitoa, joten valmistele lumoukset, asennot, henget tai suojat ennen kuin portit aukeavat; toinen joukkue pidetään kaukana omalla lähtöalueellaan. Energia ja terveys palautuvat odottaessasi, ja myös botit valmistautuvat. Joukkueesi lähtöalueen ympärillä hohtava seinä näyttää, kuinka pitkälle voit kävellä. Ylhäällä oleva rivi laskee pelaajat, jotka ovat ladanneet ottelun. Kun kaikki ovat ladanneet, se laskee 10 sekuntia ja ottelu alkaa, ja sen kello sen mukana. Pelaajaa, joka ei ole ladannut 20 sekunnin jälkeen, ei odoteta: lähtölaskenta alkaa ilman häntä, ja hän voi silti liittyä myöhemmin.

## Tuho

**Kukista kaikki viholliset.** Kuolleet pysyvät maassa, kunnes
liittolainen herättää heidät henkiin, ja jokainen kuolema vie moraalia.
Pyyhi toinen tiimi pois voittaaksesi. 8 minuutin jälkeen voittaa tiimi,
jolla on eniten moraalia jäljellä.

Sitä pelaavat Canyon, Crossroads ja Long Hall sekä kaksi pientä, suunnilleen
Canyonin kokoista areenaa: **Sandstone Steps** (1v1, 2600x1940), porrastettu
aavikkokaupunki, jossa on upotettu kaivopiha, katot katujen yllä ja niiden
alla vivulla suljettava alikulku; ja **Frozen Crossing** (2v2, 2600x1940),
jäätynyt joki kahden korotetun rannan välissä, ja sen yli pääsee astinkiviä
pitkin tai tukkisiltaa, jonka keskimmäisen lankun vipu nostaa. Isommille
tiimeille: **Ashen Courtyard** (4v4, 5120x3840), palanut muurien ympäröimä
piha, jonka yllä on vallikäytäviä ja torneja ja alla upotettu kaivopiha ja
jonka porttirakennuksen laskuristikkoa käytetään muureilta; ja **Moss Vale**
(8v8, 5000x2600), porrastettu laakso, jonka syvä myllykouru halkaisee kahtia
ja jonka yli pääsee vain laskusillalla, myllyn kautta ja sen alta kulkevaa
alikulkua pitkin. **Canthan Terraces** (1v1, 2400x2100) on pieni mutta jyrkkä:
riisipeltoja, jotka nousevat rinnettä ylös raunioituneelle pagodille, ja
niiden alla tulvinut rumpu, jonka sulkuluukun vipu avaa kolmanneksi
reitiksi keskelle. **Sunken Bastion**
(2v2, 2700x1900) on pieni mutta korkea: puoliksi tulvinut linnoitus,
jonka vallihauta halkaisee pihan. Sen yli pääsee laskusiltaa pitkin,
jota ohjataan vivulla kummaltakin rannalta, pohjoisen ulkomuurin
vallikäytävää pitkin tai alla olevan tulvineen kellarin kautta.
Ja isommille tiimeille: **Shiverpeak Pass** (4v4, 5100x3450),
luminen vuorisola, jonka halkaisee rotko ja jonka yli pääsee köysisiltaa
pitkin kahden kallionkielekkeen välillä, jota vipu kummallakin
kielekkeellä vetää, alla olevan luolan kautta tai rotkon kärjen ympäri,
kun siellä oleva jääseinä on rikottu; ja **Elonian Plateau** (8v8,
5520x3360), aavikkoylänkö, jonka neljä pöytävuorta ympäröi kuivaa
kanjoninuomaa: ajastetut hissit nousevat kolmelle niistä, luonnonkaari
yhdistää kaksi pohjoista, ja keskiharjanteen alitse kulkee käytävä, jonka
portin avaa vipu harjanteen päällä.

## Tappolaskenta

**Eniten tappoja 3 minuutissa.** Kuolleet palaavat aloituspaikalleen
8 sekunnin kuluttua, eikä kuoleminen vie moraalia. Ensimmäinen 15
tappoon yltävä tiimi voittaa heti. Ajan loppuessa enemmän tappoja
voittaa; yhtä monta tappoa vie äkkikuolemaan: ei kelloa, ja seuraava
tappo voittaa.

Sitä pelaa Ember Pits: laavapuroja kivisiltojen alla, laavatunneli,
vivulla toimiva hissi basalttipylvään päälle ja höyryaukkoja, kaikille tiimikoille.

## Pappituho

**Kukista kaikki viholliset ja heidän pappinsa.** Jokaisella tiimillä on
pappi pyhäköllä aloituspaikkansa takana. Se ei koskaan liiku eikä
hyökkää, mutta parantaa kaikkia vieressään, myös vihollisia. Joka 2. minuutti tiimi, jonka pappi elää, saa kuolleensa takaisin pyhäkölle
täydellä terveydellä ja energialla. Tapa pappi ensin, niin toinen tiimi
pysyy maassa.

Tiimi häviää, kun kaikki sen pelaajat ja sen pappi ovat kuolleet.
12 minuutin jälkeen eniten moraalia voittaa.

Sitä pelaa Jungle Ruins (2v2–8v8, 5400x2800): umpeen kasvaneet
temppelin rauniot, joita halkoo viidakkojoki. Kahlaa joen yli
kahlaamosta, kulje tukkisiltaa pitkin, kiipeä keskellä olevalle
porraspyramidille tai käytä sen alla kulkevaa salakäytävää, kun
jonkin pihan vipu avaa sen ovet; köynnösseinät voi hakata alas.

## Kiltataistelu

**Surmaa vihollisen killanherra**, 8 vastaan 8. Jokainen tukikohta on
muurin takana, jossa on kaksi porttia; killanherra seisoo
herrahuoneensa perällä ja ampuu jousella jokaista näkemäänsä vihollista.
Vartijat pitävät kutakin tukikohtaa: ritarit ja henkivartija herran
luona, jousiampuja herrahuoneen perällä, jalkamies ja jousiampuja
kummallakin portilla. Ne taistelevat vartiopaikkansa lähellä olevia
vihollisia vastaan ja kävelevät takaisin sinne. Niin kauan kuin
henkivartija elää, sen herra ottaa 20 % vähemmän vahinkoa, joten tapa se
ensin. Joka 2. minuutti kunkin tiimin pyhäkkö tuo sen kuolleet takaisin.

Jokaisella tiimillä on **lippu** tukikohdassaan, ja **lipputeline** on
keskellä. Kohdista lippuusi ja paina **Space** nostaaksesi sen; kanna se
telineelle, kohdista telineeseen ja paina **Space** pystyttääksesi sen.
Kantaja kävelee neljänneksen hitaammin eikä voi hyökätä tai käyttää
hyökkäystaitoja. Se kävelee oman tiiminsä läpi, mutta vihollinen estää
sen yhä. Se pudottaa lipun, kun se kuolee, vaihtaa asetta tai painaa
terveyspalkkinsa yläpuolella olevaa **Pudota lippu**, ja lippu pysyy
siellä, minne se putosi, kunnes joku saavuttaa sen. Tiimisi nostaa sen
sieltä. Vihollinen, joka saavuttaa sen, lähettää sen kotiin.
Oman lippusi pystyttäminen telineelle lähettää siellä olevan vihollisen
lipun kotiin. Jokaista 2 minuuttia kohden, jonka lippusi pitää telinettä,
tiimisi saa 10 % moraalia.

Tiimi, jonka killanherra kuolee, häviää heti, samoin tiimi, jonka
pelaajat ovat kaikki kuolleet alimmalla moraalilla. 28 minuutin jälkeen
voittaa tiimi, joka teki eniten vahinkoa vihollisen killanherraan; tasan
siinä on tappio molemmille, koska tasapelejä ei ole.

Tulostaulu näyttää kunkin killanherran terveyden, omasi ensin, ja
kellon. Sen alla oleva rivi
nimeää jokaisen lipun kantajan. Moraalinnousu ponnahtaa esiin tekstinä
"Moraalinnousu! +10%" tai "Vihollisen moraalinnousu". Kompassissa ♛
merkitsee kumpaakin killanherraa, ⚑ kumpaakin lippua ja ◎ telinettä.

Sitä pelaa Guild Hall Isle (8v8, 6000x2600): saari meressä. Kukin Guild Lord seisoo salin päällä vallin takana; ulos pääsee porttitornin läpi, vallin yli tai laituria pitkin. Porttitornin oven avaa vipu vihollisen vallilla. Lipputeline on korokkeella keskellä.

## Reliikkijuoksu

**Kanna reliikkisi alttarille.** Jokaisella tiimillä on **reliikki**
tukikohdassaan, ja **alttari** on keskellä, yhtä pitkän juoksun päässä
kummastakin tukikohdasta, pohjoista tai eteläistä reittiä; alttari näkyy
kompassissa merkillä ◆. Kohdista reliikkiisi ja paina **Space**
nostaaksesi sen. Kanna se alttarille, niin saat heti pisteen, ja
reliikki palaa tukikohtaasi. Jokainen piste ilmoitetaan fanfaarilla, joka
nousee omillesi ja laskee heidän pisteilleen. Kantaja kävelee
neljänneksen hitaammin eikä voi hyökätä tai käyttää hyökkäystaitoja. Se
kävelee oman tiiminsä läpi, mutta vihollinen estää sen yhä. Se pudottaa
reliikin, kun se kuolee tai painaa terveyspalkkinsa yläpuolella olevaa
**Pudota reliikki**, ja reliikki pysyy siellä, minne se putosi, kunnes
joku saavuttaa sen. Tiimisi nostaa sen sieltä. Vihollinen, joka saavuttaa
sen, lähettää sen kotiin. Vihollisen reliikkiin sen
tukikohdassa et saa koskea.

Kuolleet pysyvät maassa, kunnes liittolainen herättää heidät henkiin,
ja jokainen kuolema vie moraalia. Pyyhi toinen tiimi pois voittaaksesi
heti. 8 minuutin jälkeen voittaa tiimi, jolla on enemmän pisteitä; yhtä
monta pistettä on tasapeli. Tapoista ei saa pisteitä.

Tulostaulu näyttää pisteet, omasi ensin, ja kellon. Sen alla on rivi
kullekin reliikille, joka kertoo, missä se on: \`✦ Nimi\` kantajallaan,
\`✦ pudotettu\` maassa tai \`✦ tukikohdassa\`.

Myös botit juoksuttavat reliikkiä: reliikkiäsi lähimpänä oleva hakee
sen, ellet ole juuri itse nostamassa sitä. Taistelun ulkopuolella oleva
botti lähtee ensin; kun kaikki ovat taistelussa, lähin jättää sen
reliikin vuoksi, joten alttarilla jumiutunut tilanne ei koskaan pysäytä
pisteiden tekoa. Parantaja tai pahasti haavoittunut botti lähtee vain,
kun kukaan muu ei voi, eikä koskaan kesken taistelun. Pudotettua
vihollisreliikkiä lähimpänä oleva lähettää sen kotiin, ja muut odottavat
alttarin luona. Reliikkiäsi kantava botti vie sen suoraan alttarille;
muut jättävät reliikin vain taistellakseen loitsukantaman sisälle
tulevaa vihollista vastaan.

Sitä pelaa Broken Tower (4v4 ja 8v8, 5400x2800): kaatunut torni kukkulalla ylängöllä. Kiipeä raunioterassien portaita alttarille tornin tyngän päälle tai kulje kukkulan alla olevan kellarin kautta, kun terassin vipu avaa sen ovet; raunioseinät voi rikkoa. Jokaisen raunioseinän vieressä on laskuportti, joka aukeaa, kun joku seisoo sen painelaatalla.

### Cinder Sanctum

Sankarien nousun Reliikkijuoksua pelataan täällä toisin päin. Jokaisessa
tukikohdassa on sen tiimin reliikki ja aavesankari, eikä alttaria ole.
**Vie vihollisen reliikki heidän tukikohdastaan omalle
aavesankarillesi** saadaksesi pisteen. Aaveen on oltava elossa, ja se
pysyy paikallaan. Et voi kantaa omaa reliikkiäsi: sen nostaminen sieltä,
minne se putosi, lähettää sen kotiin. Tiimi, joka on **3 pistettä
edellä, voittaa heti**. 8 minuutin kohdalla eniten pisteitä voittaa, ja
tasatilanteessa voittaa tiimi, joka teki pisteen viimeisenä. Jokainen
tukikohta herättää kuolleensa ja aaveensa joka 2. minuutti. Botit
lähtevät yhdessä vihollisen reliikin perään ja tuovat sen kotiin.

Cinder Sanctum (8v8, 5600x2800) pelaa sitä: temppeli tulivuoren rinteellä kahden laavavirran välissä. Ylitä ne sillalla tai pengertiellä esipihalla seisovaan pyhäkköön; esipihan vipu avaa pyhäkön alla kulkevan salakäytävän, ja tuhkaseinät voi rikkoa. Laava polttaa.

## Kukkulan kuningas

**Johda aavesankarisi alttarille ja pidä se.** Jokaisella tiimillä on
**aavesankari** tukikohdassaan, aave, joka taistelee kirveellä ja jota
kukaan ei pelaa. **Alttari** on keskellä, yhtä pitkän kävelyn päässä
kummastakin tukikohdasta. **Threefold Keepissä** kolme tiimiä (kaksi, jos
kolmatta ei ole vapaana) taistelee siitä muurien ympäröimän linnakkeen
tornilla. Enintään 12 pistettä
tiimiä kohden, ja jos jokaisen vihollisen moraali on -60 %, voitat heti.
**Sankarien sali** (8v8, 5000x4400), kartta, joka päättää Sankarien
nousun, on kultainen sali kolmelle tiimille: alttari seisoo pylväin
reunustetulla kuusiportaisella korokkeella, jalustalla, josta lähtee
galleria jokaisen tukikohtaparin väliin, ja jokaisesta tukikohdasta kulkee
krypta lattian alta ylös jalustaan. Kryptojen ovet ovat alussa kiinni, ja
minkä tahansa tiimin vipu avaa ne kaikki kolme. Kohdista aaveeseesi
**oikealla napsautuksella** ja paina **Space** käskeäksesi sitä seuraamaan
sinua: se kävelee kanssasi ja taistelee sitä vastaan, mitä sinä
taistelet. Paina siihen uudelleen Space, niin se jää paikalleen ja
taistelee jokaista lähelle tulevaa vihollista vastaan. Jos kuolet tai
poistut, se jää paikalleen. Kun aaveesi on kohteena, sen kehys kertoo,
ketä se seuraa tai että se pysyy paikallaan. Ilmoitus kertoo, ketä
aavesankarisi seuraa, aina kun se muuttuu, ja sen pään yläpuolella oleva
nimi näyttää sen johtajan.

Aaveellasi on 640 terveyttä, ja se heiluttaa kirvestään taidoilla
**Cyclone Axe**, **Disrupting Chop** ja **Swift Chop**, seuratessaan tai
paikallaan. Se on sitä vahvempi, mitä korkeammalla Nousussa olet: taso
24 Threefold Keepissä, 28 Sankarien salissa. **Tapa toisen tiimin
aave**, niin jokainen tiimisi jäsen saa **+10 % moraalinnousun**, joka
ensin pyyhkii pois kuolemarangaistuksen eikä koskaan nouse yli +10 %:n.
Tapa se uudelleen sen noustua, niin saat sen uudelleen.

Johda se alttarille tai sen ohi, niin se astuu alttarille ja pysyy
siellä. Siellä se taistelee jokaista vieressään olevaa vihollista
vastaan, mutta ei koskaan astu alas sellaisen perään. Alttarilla oleva
aave valtaa sen itsestään: 5 sekuntia paikallaan seisten, käyttöpalkki
täyttyen, taistelematta ketään vastaan. Keskeytys tai kaato katkaisee
valtauksen, ja se alkaa uudelleen heti kun mahdollista. Se voi vallata
alttarin vain, kun kukaan ei pidä sitä tai kun pitäjän aave on kuollut.
Kun valtaus valmistuu, alttari on tiimisi.

Alttaria pitävä tiimi saa pisteen jokaista 30 sekuntia kohden, jonka se
pitää alttaria, vaikka sen oma aave olisi kuollut, kunnes toinen tiimi
valtaa sen. Jokainen piste ilmoitetaan, kuten reliikkipistekin. Kuollut
aave nousee tukikohdassaan 2 minuuttia myöhemmin ja pysyy paikallaan,
täällä ja Reliikkijuoksussa. Valtauspisteissä se nousee tukikohdan seuraavan aallon mukana.
Kartalla, jolla on pappeja, se nousee sen sijaan papin seuraavan aallon
mukana, mutta vain niin kauan kuin sen tiimin pappi elää. Kaikilla
muilla kartoilla kuollut aave pysyy kuolleena, ja sen +10 % voi saada
vain kerran. Se ei ole pelaaja: sen kuolema ei vie moraalia, eikä sitä
lasketa tiimin pyyhkimiseen.

Kuolleet pysyvät maassa, kunnes liittolainen herättää heidät henkiin,
ja jokainen kuolema vie moraalia. Pyyhi toinen tiimi pois voittaaksesi
heti. 8 minuutin jälkeen voittaa tiimi, jolla on enemmän pisteitä; yhtä
monta pistettä on tasapeli. Tapoista ei saa pisteitä.

Tulostaulu näyttää pisteet, omasi ensin, ja kellon.

Myös botit tavoittelevat alttaria: kun tiimisi ei pidä sitä,
aavesankariasi lähimpänä oleva ottaa sen mukaansa, ellet ole juuri
itse tekemässä niin; parantaja tai pahasti haavoittunut botti lähtee vain,
kun kukaan muu ei voi. Se johtaa aaveen alttarille ja käskee sen pysyä
siellä, ja muut odottavat alttarin luona. Aavetta johtava botti ei
pysähdy taistelemaan matkalla; muut jättävät alttarin vain taistellakseen
loitsukantaman sisälle tulevaa vihollista vastaan. Kun tiimisi ei pidä
alttaria, jokainen botti tappaa ensin toisen tiimin aavesankarin, kun
se seisoo alttarilla niiden kantaman sisällä: se on se yksi vihollinen,
joka estää aavettasi valtaamasta sitä.

Sitä pelaa Threefold Keep (4v4 ja 8v8, 5000x4400): linnake kukkulalla ylängöllä, kolmelle tiimille. Nouse muurikäytävälle porttisi vieressä olevia portaita ja ylitä pengertie kukkulalle, kiipeä sitten alttarille tornin huipulle. Vipu jokaisella pihalla avaa kaikki kolme porttia, porttikäytävät muurin alla.

## Valtauspisteet

**Pidä pyhäköt.** Kartalla on viisi **pyhäkköä**: yksi kunkin tukikohdan
luona ja kolme niiden välissä, keskimmäinen aukealla. Seiso pyhäköllä
vallataksesi sen. Jokainen sillä oleva tiimisi jäsen on yksi **pip**,
aavesankarisi neljä; lemmikit, kätyrit ja henget eivät ole yhtään.
Neljällä pipillä neutraali pyhäkkö on sinun 8 sekunnissa, kahdella 16:ssa,
yksin 32:ssa; yli neljä ei nopeuta. Sillä olevat viholliset kumoavat
pippisi yksi yhteen: kolme teistä kahta heistä vastaan valtaa sen yhdellä
pipillä 32 sekunnissa, kahdeksan kahta vastaan neljällä, ja yhtä monta
pippiä pitää sen paikallaan. Kolmen tiimin kesken vahvin siirtää sitä
pipeillään, joista vähennetään kahden muun pipit yhteensä; jos kaksi
muuta ovat sitä enemmän, kukaan ei valtaa, ja jonkun omistama pyhäkkö
vain tyhjennetään takaisin neutraaliksi. Toisen tiimin omistama pyhäkkö
tyhjennetään ensin neutraaliksi ja täytetään sitten sinulle, joten sen
valtaaminen kestää kaksi kertaa kauemmin. Kävele pois, niin sen edistys
jää siihen, mihin se jäi; omistamasi pyhäkkö pysyy sinun, kunnes
vihollinen valtaa sen. Pyhäköt näkyvät kompassissa merkillä □ omistajansa
värissä, ja valtaajan värissä vilkkuen, kun jotakin vallataan. Ruudun
ulkopuolella reunan nuoli osoittaa kuhunkin, ja siinä on omistajan merkki
ja se, kuinka pitkälle valtaus on edennyt.

Joka 30. sekunti jokainen tiimisi omistama pyhäkkö tuo pisteen, ja ilmoitus
ja ääni kertovat, mitä kumpikin puoli sai. Ottelukellon joka 60. sekunti tiimisi kuolleet nousevat tukikohtasi pyhäköllä täydellä terveydellä ja energialla, vaikka vihollinen seisoisi siellä, ellei heidän moraalinsa ole pohjalla. Jokainen kuolema vie moraalia, ja aave nousee samassa aallossa omalla paikallaan.
Pääse **20 pistettä edelle** kaikista muista tiimeistä voittaaksesi
heti. Tiimin pyyhkiminen ei päätä ottelua, mutta tiimi, jonka kaikki pelaajat ovat poistuneet, on ulkona. 8 minuutin jälkeen voittaa tiimi, jolla on enemmän pisteitä; tasapisteissä
se, jolla on enemmän pyhäkköjä, sitten tiimi, joka oli viimeksi yksin
johdossa, ja jos kukaan ei koskaan ollut, tulos on tasapeli. Tapoista ei
saa pisteitä.

Jokainen pyhäkkö on kivijalusta, jonka päällä on kristalliastia, maassa
olevan renkaan sisällä, joka näyttää, missä seisominen lasketaan.
Pyhäkkö, jota kukaan ei omista, on valaisematon harmaa haalean
kivirenkaan sisällä. Kun joukkue valtaa sitä, astia täyttyy pohjasta
alkaen joukkueen värillä, siitä nousee valonsäde ja renkaan ympärillä
oleva kaari näyttää, kuinka pitkällä se on; tyhjentäminen tyhjentää sen
samalla tavalla. Kun sen päällä olevat joukkueet kumoavat toisensa, mikään
ei liiku: astian reuna ja rengas muuttuvat niiden värien raidoiksi
✕-merkin alla. Omistettu pyhäkkö hehkuu omistajansa värissä hitaasti
hengittäen, renkaansa sisällä pehmeä hehku, ja leimahtaa, kun se vaihtaa
omistajaa. Väri ei ole koskaan ainoa vihje: joukkueesi merkki on ●,
vihollisen ▲ ja kolmannen joukkueen ◆, joukkueen omistaman pyhäkön
etupuolella ja sen pyhäkön yläpuolella, jota se valtaa. Tulostaulu
näyttää pisteet, omasi ensin, ja kellon.

Botit levittäytyvät pyhäköille, joita tiimisi ei vielä omista, ja
seisovat niillä, kunnes ne on vallattu. Loitsukantaman sisällä oleva
vihollinen ei houkuttele niitä pois: ne astuvat ulottuvilla olevalle
pyhäkölle ja taistelevat siltä.

Sitä pelaa Scarred Earth (4v4 ja 8v8, 5400x2800): kraatterien täplittämä taistelukenttä hämärässä. Pyhäköt seisovat tuhoutuneilla piiritystorneilla, keskimmäinen suuren tornin kannella, kukin kraatterin vieressä; tornien vivut avaavat kaksi juoksuhautaa kentän alla, ja tuhoutuneet paalutukset voi murskata.

Sankarien nousussa sitä pelaa The Warden's Gallery (8v8, 5200x2500): aurinkoinen veistosgalleria kattoikkunoiden alla. Keskimmäinen pyhäkkö seisoo suuren jalustan huipulla, ja kullakin joukkueella on kolme eteishallinsa lähellä, yksi jalustalla; suuren jalustan vivut avaavat kaksi holvikellaria lattian alla, ja kaatuneet patsaat voi murskata.

## Tiimiaula

Isännöity aula ei aloita ottelua, kun kaikki ovat valmiita. Se avaa ensin tiimiaulan, jossa kumpikin puoli valitsee yhdessä yhden
tiimibuildin ja jakaa sitten sen hahmot. Sankarien nousussa ja
GvG:ssä puoli on yhtä suuri kuin pelitilan tiimi (8), minkä sivupalkin
**Tiimin koko** näyttää lukittuna. Tiimiareenassa ryhmän johtaja valitsee
2v2:n, 4v4:n tai 8v8:n sen nuolilla, kun ryhmä ei ole jonossa, ja muu
ryhmä näkee sen lukittuna. Se alkaa koosta, jonka johtaja viimeksi
valitsi Tiimiareenassa, aluksi 4v4. Ryhmä ei koskaan valitse kokoa, joka on pienempi kuin sen pelaajamäärä,
eikä ryhmä, jossa on yhtä monta pelaajaa kuin sen koko, ota ketään
lisää ("Ryhmä on täynnä."). Kaksi ryhmää kohtaa vain saman koon kesken, ja
yläpalkin jonokuvakkeen ikkuna nimeää sen: "Tiimiareena 2v2". Isännöidyssä pelissä isäntä asettaa
tiimin koon sen nuolilla, 1v1:stä 8v8:aan, ennen tiimiaulaa,
ja kumpikin puoli pelaa täsmälleen niin monella; tiimiaula ei näytä tiimin kokoa. Vieras näkee isännän koon lukittuna. Isännän karttaluettelo
tiimien yläpuolella näyttää vain sille koolle tehdyt kartat, ja koko, jolle kartta ei sovi,
siirtää aulan ensimmäiseen sopivaan karttaan. Se ei koskaan mene puolen
pelaajamäärän alle, eikä puoli, jolla on yhtä monta pelaajaa kuin tiimin
koko, ota ketään lisää. 1v1 luettelee kaikki hahmosi, tiimien jäsenet
tiiminsä nimellä merkittyinä ja aktiivisen hahmosi merkittynä: napsauta
yhtä pelataksesi sillä.
Tiimisi **Poistu** vie sinut pois tiimistä poistumatta aulasta.
Ryhmä Tiimiareenassa, Sankarien nousussa tai GvG:ssä ([Isännöi ottelu tai
liity siihen](getting-started.md#isännöi-ottelu-tai-liity-siihen)) saa
tiimiaulan vain omalle puolelleen, pelitilan tiimin kokoisena (Tiimiareenan
valittu koko, muissa 8) riippumatta siitä, montako ryhmässä on, heti kun sen
isäntä avaa pelitilan; botit pelaavat paikat, joita kukaan ei lunasta, ja
ryhmä laitetaan jonoon, kun aula päättyy. Palkki pysyy sen vieressä
tiimin koon kanssa: mikä tahansa muu palkin kohta poistuu tiimiaulasta
ja avaa sen kohdan.
Kun ryhmä on jonossa, voit selata muita pelitiloja: ryhmä säilyttää
pelitilansa ja kokonsa, kunnes se poistuu jonosta.
Tiimiareenassa ja GvG:ssä ryhmä, joka on odottanut 30 s, pelaa lämmittelyjä
botteja vastaan, yhä jonossa, kunnes tiimi löytyy
([lämmittelyt](getting-started.md#isännöi-ottelu-tai-liity-siihen)).
Kun kaikki ryhmässä ovat poistuneet lämmittelystä, se päättyy eikä uutta ala
itsestään: isäntä painaa **Aloita lämmittely nyt** pelatakseen toisen.
Jokainen vaihe päättyy, kun kaikki tiimiaulassa ovat valmiita, kesti se
kuinka kauan tahansa: kelloa ei ole. Äänestäminen ja paikan ottaminen merkitsevät
sinut valmiiksi.

![Tiimiareena: tiimin koon nuolet palkin alaosassa ja aulasi tiimi, johon liittyä](../img/team-arena-1.png)

![Liittymisen jälkeen: olet tiimissäsi isäntänä, et vielä valmis](../img/team-arena-2.png)

**Äänestä.** Kuka tahansa puolella voi ehdottaa tiimibuildia, joka on
täsmälleen puolen kokoinen, yhden ehdotuksen kukin. Tiimibuildisi
aukeavat oikealla olevalta **Omat tiimibuildit** -välilehdeltä: hae niitä
nimellä ja napsauta yhtä ehdottaaksesi sitä tai ehdottamaasi uudelleen
peruaksesi sen. Kunkin vieressä oleva **Muokkaa** avaa sen
Tiimieditorissa, ja paikkasi säilyy: Tallenna tai Takaisin palauttaa sinut
aulaan, ja ehdottamasi buildin tallentaminen ehdottaa sitä uudelleen
sellaisena kuin se nyt on. Esc sulkee laatikon. Vain sen kokoiset ja
ongelmattomat tiimibuildisi luetellaan; laatikko kertoo, montako muun
kokoista se jättää pois. Kuka tahansa voi äänestää yhtä oman puolensa
ehdotuksista, omansa mukaan lukien, tai **Arvottu**-korttia,
joka on aina viimeinen, vaikka kukaan ei olisi ehdottanut mitään. Sen jälkeen
**Ei äänestänyt** -kortti luettelee, ketkä puolellasi eivät ole vielä äänestäneet.
Jokainen ehdotus on kortti, joka
näyttää sen nimen, sen ehdottajan ja jokaisen jäsenen aseineen ja taitoineen sekä sitä äänestäneiden
nimikirjaimet: napsauta korttia äänestääksesi tai toista vaihtaaksesi
ääntäsi; ääntä ei voi perua. Mitään ei ehdoteta puolestasi: valikko
vain luo ja muokkaa tiimibuildeja. Uusi ehdotus korvaa vanhan, ja sen
äänet palaavat nollaan. Eniten ääniä voittaa. Tasatilanteessa kapteenin
ääni ratkaisee: isännän puolella isäntä, toisella puolella ensimmäisenä
liittynyt. Muuten yksi tasatilanteen ehdotuksista valitaan
satunnaisesti. Jos Arvottu-kortti voittaa tai puolella ei ole
pelaajaa, puoli pelaa satunnaisella oman
kokoisellaan valmiilla tiimillä, sellaisella, jolla Tiimieditori
aloittaa; yhden hengen puoli pelaa satunnaisella aloitusbuildilla.
Jonossa oleva ryhmä, jonka tiimisuunnitelmaa ei hyväksytä (paikka
puuttuu, buildi on sääntöjenvastainen), pelaa myös satunnaisella
valmiilla tiimillä, ja sille kerrotaan siitä ottelun alkaessa. Kumpikin
puoli arpoo omansa, joten molemmat voivat pelata samalla. Kumpikaan puoli
ei näe toisen ehdotuksia, ääniä eikä valintaa.

**Lunasta.** Valitun buildin hahmot ovat paikkoja, joista kukin näyttää
hahmon aseineen taitojensa yllä: napsauta vapaata paikkaa
ottaaksesi sen tai toista vapaata siirtyäksesi, ensin tullutta palvellaan
ensin, yksi kullekin. Paikkojen jälkeinen **Ei valinnut** -kortti
luettelee, keillä ei ole vielä paikkaa. Lunastus odottaa, kunnes jokaisella pelaajalla on
paikka, ja botit pelaavat loput hahmonsa nimellä. Sitten ottelu alkaa,
tai jonossa oleva ryhmä liittyy jonoon.

Jokainen, joka poistuu tiimiaulan aikana, jättää hahmonsa botille, joten
puoli säilyttää kokonsa, eikä vaihe enää odota häntä. Yhteyden
menettänyttä odotetaan 30 sekuntia, minkä jälkeen hänet lasketaan
poistuneeksi. Silloin liittyvä vain katsoo.

Jonotetun tiimiottelun jälkeen sen voittajat jonottavat uudelleen
itsestään 20 sekunnin kuluttua, ja sen häviäjät (myös tasapelissä)
palaavat valikkoon; koodilla avatun aulan ottelu palauttaa kaikki aulaan.
Tuloksen alla oleva painike ohittaa odotuksen tai, voittajille, poistuu
jonottamatta.
Tiimiareenan voittajat pitävät seuraavaan otteluun joukkuebuildinsa ja jokaisen pelaajan paikan ilman joukkueaulaa, ellei ryhmä ole sen jälkeen muuttunut: joku lähti, on poissa tai liittyi. Silloin he valitsevat joukkueensa uudelleen.
Jos joukkueesi ei voittanut, Pysäytä pysäyttää lähtölaskennan, jotta voit lukea tuloksen; painike vie sinut sitten eteenpäin, kun olet valmis.

## Sankarien nousu

Jonotettu Sankarien nousu on nousu GW1:n karttojen läpi niiden
järjestyksessä: Elite Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy
Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber,
(The Vault,) ja sitten Sankarien sali. Siinä ovat vain tähän mennessä
rakennetut kartat, joten nykyään se on yhdeksän kierrosta: The Hollow Deep (Tuho), Blackwater Ford (Pappituho), Barrow Field (Pappituho), Cinder Sanctum (Reliikkijuoksu, Unholy
Templesin paikalla), Mosslit Cairns (Valtauspisteet, Forgotten Shrinesin paikalla),
The Brazen Causeway (Pappituho), Threefold Keep (Kukkulan kuningas), The Warden's Gallery (Valtauspisteet, Antechamberin paikalla), ja sitten Sankarien sali. Kun etsit tiimiä, yläpalkin jonokuvake kertoo, missä olet, \`Sankarien nousu · kierros 2\`, ja Aula-ikkuna näyttää sen kierroksen kartan.
Kohtaat aina vain saman kierroksen tiimin, ja odotat sellaista niin
kauan kuin tarvitaan: botit eivät täytä paikkaa. Ainoa poikkeus: kierroksesta 2 alkaen tiimi,
joka on ollut kierroksellaan yksin 60 sekuntia, voi hypätä eteenpäin. Se kohtaa tiimin,
joka odottaa millä tahansa myöhemmällä kierroksella ennen Salia, molemmat pelaavat myöhemmän tiimin kartalla, ja
voittaja jatkaa sieltä. Kolmelle tiimille tehdyn kartan kierros odottaa
kolmea; kaksi tiimiä, jotka ovat odottaneet kolmatta 30 sekuntia, pelaavat
sen sijaan toisiaan vastaan, ja samoin kaksi, joiden kolmas ei koskaan
ilmesty aulaan. Voita, niin ryhmäsi nousee itsestään seuraavalle kartalle
20 sekunnin kuluttua; voita Salissa, niin jäät puolustamaan sitä. Häviä tai poistu ottelusta ennen sen päättymistä, niin seuraava Nousu
alkaa uudelleen kierrokselta 1; samoin käy, jos poistut jonosta tai ryhmästä. Ottelu,
joka hävittiin isännän poistumisen vuoksi, säilyttää kierroksesi.

Sali arpoo jokaiseen otteluun yhden kolmesta pelitilasta: Kukkulan kuningas, Reliikkijuoksu tai Valtauspisteet, kahdelle tai kolmelle tiimille. Kahdella tiimillä kolmas tukikohta pysyy suljettuna ja sen mukana sen kahden gallerian valtauspisteet. Salin ottelu kestää 11 minuuttia ja eniten pisteitä voittaa; Valtauspisteet päättyy myös aikaisemmin 20 pisteen johtoon. Kuolema ei vie moraalia. Kuolleet palaavat yhdessä tukikohtaansa ottelukellon jokaisella täydellä minuutilla, joten pyyhitty tiimi ei ole lyöty, mutta tiimi, jonka kaikki pelaajat ovat poistuneet, on ulkona. Kukkulan kuninkaassa alttaria pitävä tiimi saa yhä pisteitä aaveensa kuoltua, kunnes toinen tiimi valtaa sen, ja sen kuolleet palaavat alttarille. Tasatilanteessa voittaa tiimi, joka teki pisteen viimeisenä, tai Valtauspisteissä tiimi, jolla on tuorein tappo.

**Holvi.** Sali muodostuu vain joka 12. minuutti UTC-kellon mukaan, kello :00, :12, :24, :36 ja :48. Siihen asti ryhmäsi odottaa Holvissa: jonokuvake näyttää ajan seuraavaan avautumiseen ja sen, kuka hallitsee Salia. Jokaisessa avautumisessa hallitsija kohtaa enintään kaksi haastajaa, tai enintään kolme haastajaa kohtaa toisensa, jos kukaan ei hallitse sitä. Vain ennen avautumista odottaneet ryhmät osallistuvat, ja paikkojen ulkopuolelle jäävät odottavat seuraavaa. Hallitsija, jolla ei ole ketään vastustajaa, pitää Salin ja odottaa ilman laskettua voittoa, ja yksinäinen haastaja odottaa myös. Kun ryhmä voittaa Salin, jokainen avoin peli kertoo, kuka sitä nyt hallitsee: sen johtaja tai sen kiltatunnus, kun yli puolella ryhmästä on sama.

Jokainen nousu alkaa **Elite Zaishen Battlella** ilman jonoa: ryhmäsi kuutta bottien pelaamaa Zaishenia vastaan (2 Monkia, Elementalist ja 3 muuta). Se käydään seremoniallisella areenalla (8v8, 5400x2400): porrastetut katsomot pohjoisessa ja etelässä, patsaita jalustoilla upotetulla pohjalla ja jokaisen katsomon alla holvi, jonka laskuristikon avaa vipu vastakkaisella katsomolla. Kello käynnistyy, kun joku teistä ylittää lähtöviivan areenan keskellä tai ensimmäinen Zaishen kuolee, kumpi tahansa tapahtuu ensin. Tapa kaikki kuusi alle 30 sekunnissa, niin ryhmä aloittaa nousun +10 %:n moraalilla; alle 60, +8 %; alle 80, +6 %; alle 100, +4 %; alle 120, +2 %; hitaammin ei mitään. Voita, niin ryhmäsi jonottaa itsestään ensimmäiselle kartalleen. Jos teidät pyyhitään tai jokin Zaishen on yhä elossa 8 minuutin rajan täyttyessä, nousu on ohi.

Jokainen voitto nousussa ansaitsee **mainetta**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 ensimmäisestä kolmestatoista, sitten 40 kustakin, enintään 300 päivässä (päivä vaihtuu klo 15:00 UTC). Elite Zaishen Battle ei ansaitse mitään. Kokonaismaineesi määrää **sankariarvosi**, 1:stä 25 maineella 15:een 100 000 maineella, ja se näkyy merkkinä ★ ja numerona nimesi vieressä. Asetukset > pelaaja näyttää molemmat. Molemmat säilytetään laitteellasi.

Moraalisi kulkee mukana nousun läpi: kuolemarangaistus tai moraalinnousu,
jolla päätät voitetun kartan, on se, jolla aloitat seuraavan, −60 %:sta
+10 %:iin. Päättyvä nousu tai kesken nousun liittyvä pelaaja aloittaa
0:sta. Oma välilehtesi muistaa sen, kunnes suljet sen.

Tiimi valitsee kerran, ensimmäisen karttansa tiimiaulassa, ja pitää
tiimibuildinsa ja paikkansa koko loppunousun ajan: voiton jälkeen se
jonottaa uudelleen ilman äänestystä ja lunastusta. Kesken nousun
poistuva vapauttaa paikkansa mutta ei sen buildia. Karttojen välillä
ryhmään tuleva uusi pelaaja saa lunastaa vain vapaat paikat (**Vapaa:
Monk-buildi**) ja pelaa sen paikan buildilla; vapaa paikka, jota kukaan
ei lunasta, on botin. Tappio aloittaa alusta: seuraava nousu äänestää
uudelleen. Samoin käy, jos seuraat isäntääsi toiseen ryhmään, jonka
isäntä ei voi taata vanhaa nousua. Kierroksen muistaa ryhmäsi isäntä, ja
vain kunnes suljet välilehden. Koodilla liitytty Sankarien nousu -aula
pelaa kierroksen 1 karttaa.

Alle 8 hengen ryhmä jonottaa botit tyhjillä paikoillaan tiimibuildinsa mukaisesti, mutta puolella on aina vähintään yksi ihminen, eikä pelkkien bottien tiimi ole koskaan vastustaja. Jos puolen viimeinen ihminen poistuu ottelusta, se puoli luovuttaa ja sen nousu päättyy.

**Barrow Field** (8v8, 5400x2600) on Nousun areena ja myös Isännöidyn pelin valinta: Pappituho
hautakumpujen nummella hämärässä, pappi herättää kuolleensa joka 2. minuutti. Kiipeä
kummulle korkealle maalle, tai kulje sen alta kumpukäytävää, kun kaukaisen kummun vipu
avaa sen portin. Kanna lippusi
keskellä olevalle **Myrskymajakalle**, niin se iskee yhteen satunnaiseen
kuuloetäisyydellä olevaan viholliseen 50 salamavahinkoa 2,5 sekunnin välein,
kunnes toinen tiimi pystyttää lippunsa sinne. Jokainen isku on salama
majakasta osumakohteeseen, ja se näkyy molemmille tiimeille.

Kolme Nousun areenaa on myös Isännöidyn pelin valintoja: **The Hollow Deep** (8v8-Tuho, 6200x2400, pimeässä luolassa: ylitä köysisilta rotkon yli, kiipeä keskimmäisen kielekkeen yli tai kulje sen alla olevan holvikäytävän läpi, kun kalliohyllyn vipu avaa sen portin),
**Blackwater Ford** (8v8, 5200x2800, Pappituho
tummalla joen kahlaamolla: yli pääsee kahlaamalla matalan kahlaamon, myllyn yllä pilareillaan seisovaa
rikkinäistä siltaa pitkin tai sillan alla olevan rummun kautta, kun myllyn vipu avaa sen portin; pappi herättää
kuolleensa joka 2. minuutti) ja
**Mosslit Cairns** (8v8, 5400x3000, Valtauspisteet viidellä kiviröykkiökukkulalla, jotka hehkuvat sammalesta hämärässä: röykkiölle voi kiivetä sen portaita, suuren keskiröykkiön voi pitää hallussaan tai eteläisten kukkuloiden alla olevan juuritunnelin voi ottaa, kun pohjoisen röykkiön vipu avaa sen portit; juurimuurit voi rikkoa). Neljäs on **The Brazen Causeway** (8v8, 5600x2800, Pappituho kohotetulla kivipengertiellä suon yllä hämärässä: pengertietä voi marssia pitkin, kun kaukaisen porttitornin vipu avaa sen pronssiportin, suon yli voi kulkea pengertien keskellä oleville portaille tai livahtaa sen alla olevan rummun kautta; pappi herättää kuolleensa joka 2. minuutti).

Kartalla voi olla **portteja**: muureja, jotka pysäyttävät vartalot,
ammukset ja näkyvyyden suljettuina. Seiso portin painelaatalla avataksesi
sen. Se sulkeutuu, kun laatalle ei jää ketään, työntää oviaukossa olevat
lähemmälle puolelle ja pysäyttää vielä matkalla olevat ammukset, eikä
sitä voi avata uudelleen puoleen sekuntiin. Tiimin värinen laatta reagoi vain
siihen tiimiin. Botit seisovat oman tiiminsä laatalla, kun vihollisia ei
ole lähellä.

## Kolme tiimiä

Kolmen tiimin ottelussa kolmas tiimi piirretään limenvihreänä oman puolesi
sinisen ja toisen puolen punaisen rinnalla, ja sen nimitunnisteiden,
tulostaulun rivien ja ottelun lopputaulukon edessä on ◆, joten sitä ei
koskaan erotella pelkän värin perusteella.
Tulostaulu näyttää ensin oman tiimisi ja sitten muut järjestyksessä, ja ottelun lopputaulukot laittavat oman
tiimisi ensin ja sitten voittajan.

## Ottelukirjaukset

Jokainen loppuun asti pelattu ottelu, missä tahansa pelitilassa ja botit
mukaan lukien, julkaistaan sen isännän toimesta julkisena
ottelukirjauksena pelin käyttämillä Nostr-välittimillä. Kuka tahansa voi
lukea sen, eikä siitä voi kieltäytyä. Kirjaus sisältää pelitilan,
kartan, ottelun päättymisajan ja keston, voittajan ja syyn sekä jokaisen
pelaajan pelinsisäisen nimen, kiltatunnuksen ja buildin (sen
GW1-mallikoodin: ammatit, ominaisuudet ja taitopalkki, ei varusteita),
ja botit on merkitty botteina. Jokaisen ihmisen julkinen pelaaja-avain on
myös siinä, ja se piirtää hänen sinettinsä, kilven hänen nimensä vieressä;
sinetti on vain se avain, jonka ottelun isäntä ilmoitti. Pelinsisäinen
nimesi ja avaimesi ovat jokaisessa pelaamasi ottelun kirjauksessa, joten
kuka tahansa voi yhdistää nuo ottelut toisiinsa. Mitään muuta, mikä
voisi tunnistaa sinut, ei ole: ei osoitetta, ei vertaistunnistetta, ei
aulaa. Ottelua, joka päättyy isännän poistumiseen tai josta kaikki
poistuivat, ei julkaista. Kirjaukset ilmoittaa isäntä, joten isäntä voi
ilmoittaa jonkin väärin; mikään ei tarkista niitä ottelua vasten.

Näet ne **Ottelut**-sivulla Tiimieditorin alla: 50 uusinta viimeisen 7 päivän ajalta, uusin
ensin, ja uudet ilmestyvät sitä mukaa kuin niitä pelataan. Rivi on yksi
rivi: pelanneet ihmiset, kukin sinettinään ja pääammattinsa kuvakkeena,
ilman nimiä ja ilman botteja. Voittajat tulevat ensin alleviivattuina,
sitten erotin ja häviäjät himmennettyinä; tasapelissä kukin tiimi näkyy
vuorollaan. Puoli, jossa on enemmän kuin mahtuu, päättyy merkintään
**+N** lopuista: yksi puolta kohden puhelimessa, enemmän rivin levetessä,
enintään kahdeksan. Sitten kartta, kesto ja ajankohta; puhelimessa
kesto jää avatulle riville ja ajankohta lyhenee muotoon 5min tai 2t. Jokainen rivi on merkitty **isännän
ilmoittama**. Napsauta yhtä nähdäksesi tiimit, yksi välilehti kullekin,
voittajan ensin: tiimikortti. **Kloonaa** kopioi päättyneen ottelun
tiimin tiimibuildeihisi, jokaisen pelaajan buildin hänen nimellään, ja
avaa sen. 1v1-puolella Kloonaa tallentaa pelaajan buildin uutena hahmona ja avaa sen, koska tiimibuildi on 2, 4 tai 8.

Jokainen rivi alkaa pelitilansa kuvakkeella, ja kuvake ja rivin vasen
reuna ovat pelitilan värissä: oranssi Arvottu, sininen Tiimi, kultainen
Nousu, violetti GvG, vihreä Isännöity. Luettelon yläpuolella olevat sirut
suodattavat sitä **Lajin** (Arvottu, Tiimi, Nousu, GvG, Isännöity) ja
**Koon** (1v1, 2v2, 4v4, 8v8) mukaan: paina mitä tahansa määrää, ja ottelu
näkyy, jos se sopii yhteen painettuun lajiin ja yhteen painettuun kokoon;
ryhmä, josta mitään ei ole painettu, päästää kaikki läpi. Koko on suurin
tiimi botit mukaan lukien, joten 3v2-Isännöity peli ei sovi mihinkään
kokoon. Sirut pysyvät sellaisina kuin jätit ne, kunnes sivu ladataan
uudelleen.

**Omat ottelut**, sirujen jälkeen, näyttää sen sijaan omat ottelusi:
viimeiset 50, jotka tämä selain on säilyttänyt nykyiselle
pelaaja-avaimellesi, uusin ensin, minkä ikäisinä tahansa ja julkaistuina
tai ei, myös Elite Zaishen Battlen. Laji ja Koko suodattavat niitä yhä,
ja oma tiimisi on merkitty **Sinä**. Avaa yksi, niin saat kolme
välilehteä: **Buildit**, sen tiimit ja Kloonaa kuten yllä; **Tilastot**,
pistetaulukko, jonka sen loppupaneeli näytti; ja **Kaavio**, sen
kaaviot. Ne säilyvät vain tässä selaimessa.

**Katso**, noiden välilehtien vieressä, toistaa ottelun uudelleen
hahmosi puolelta. Pysäytä ja jatka painamalla **Tauko** tai välilyöntiä,
ja valitse nopeus: 0.5x, 1x, 2x tai 4x. Napsauta aikajanaa tai vedä sitä
pitkin, niin pääset mihin tahansa hetkeen; jokainen merkki siinä on
kuolema, oman joukkueesi kuolemat sen värillä. Taaksepäin hyppääminen
pitkässä ottelussa voi kestää hetken. Tab siirtyy seuraamaan seuraavaa
pelaajaa. Lopussa **Katso uudelleen** aloittaa sen alusta ja **Takaisin
otteluihin** poistuu; ☰-valikosta voi poistua milloin tahansa. Tämä
selain säilyttää 50 viimeisimmän ottelusi uusinnat. Ottelussa, jolla ei
ole uusintaa, ei näy painiketta **Katso**: poistuit ennen sen loppua,
tai sen uusinta on poissa. Uusinta toimii vain sillä pelin versiolla,
jolla se tallennettiin, joten päivityksen jälkeen ottelu kertoo sen
sijaan, minkä version se tarvitsee. Viittoja ja kosmeettisia esineitä ei
tallenneta.

Sirujen yläpuolella **Sankarien sali** -nauha luettelee viimeiset 20 hallintakautta, uusin ensin: hallitsija (kiltatunnus tai johtajan nimi), voittaneen tiimin pelaajat, milloin uusin voitto päättyi ja, kahdesta voitosta alkaen, montako peräkkäin. Hallintakausi on yhden hallitsijan katkeamaton Salin voittojen sarja. Nauha lukee tämän sivun kirjaukset, ei välitä siruista, ja on piilossa, kun mikään niistä ei ole Salin voitto. Kuten jokainen kirjaus, se on sitä, mitä kunkin ottelun isäntä ilmoitti, eikä mikään tarkista sitä.

## Rankatut

Jonosta tuleva ottelu ilman botteja on rankattu: katso [Rankkaus](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-DlgWm3-D.js.map