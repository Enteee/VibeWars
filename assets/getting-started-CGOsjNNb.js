var e=`# Aloittaminen

VibeWars on tiimitaistelu pienellä areenalla. Jokainen pelaaja tuo yhden
hahmon, jolla on kahdeksan taitoa. Taistelun voittava tiimi voittaa
ottelun. Et tarvitse tiliä etkä asenna mitään: peli toimii tässä
selaimen välilehdessä. Pelaa näppäimistöllä ja hiirellä tai kosketuksella
puhelimella tai tabletilla: katso [Kosketus](controls.md#kosketus).

Ilman grafiikan laitteistokiihdytystä areena piirretään ilman valojaan ja varjojaan, jotta se pysyy sujuvana.

## Opetus

Kun avaat VibeWarsin ensimmäistä kertaa, se tarjoaa lyhyen opetuksen: kävelyn kanjonin läpi, joka opettaa liikkumaan ja taistelemaan. Sen jälkeen opetus jatkuu valikossa askel kerrallaan: vaihda hahmosi erikoistumista, kokoa kahden hengen tiimi ja laita tiimi jonoon ensimmäiseen 2v2-otteluun Tiimiareenalla. Kun askel osoittaa jotain säädintä, muu valikko on himmennetty. Voit ohittaa opetuksen milloin tahansa painikkeella **Ohita opetus**. Voit pelata sen uudelleen milloin tahansa valikosta: **Ohje → Aloita opetus alusta**. Kanjonikävely päättyy viimeiseen taisteluun, joka kestää enintään kaksi minuuttia. Jos kukaan ei ole voittanut siihen mennessä, se päättyy tasapeliin. Kanjonin viimeinen pysäkki on pyhä sali: kanna pyhäinjäännös pyhäkölle aaveen siunausta varten, vedä sitten piilotetusta vivusta, jonka hän näyttää sinulle, ja astu teleportin kautta siihen viimeiseen taisteluun.

## Pelitilapalkki

Päänäkymän vasemmassa reunassa kulkeva palkki sisältää
[pelitilat](modes.md) ylhäältä alas: ![Satunnaisareena](../../../apps/web/public/icons/mode/random-arena.svg) **Satunnaisareena**, ![Tiimiareena](../../../apps/web/public/icons/mode/team-arena.svg) **Tiimiareena**,
![Sankarien nousu](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Sankarien nousu**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** ja ![Isännöity peli](../../../apps/web/public/icons/mode/hosted-game.svg) **Isännöity peli**. Pelitilojen alimpana on
**Tiimin koko**, \`‹ 4v4 ›\`: nuolet siirtyvät seuraavaan pienempään tai
suurempaan kokoon, jota näkymä pelaa. Jokainen näkymä muistaa oman
kokonsa ja avautuu koossa, jota se pelaa (GvG koossa 8v8). Sen alla ovat ![Hahmoeditori](../../../apps/web/public/icons/mode/characters.svg) **Hahmoeditori**, jossa
teet hahmosi, ja ![Tiimieditori](../../../apps/web/public/icons/mode/teams.svg) **Tiimieditori**, jossa teet
[tiimibuildisi](skills-and-builds.md#tiimibuildit), sitten
![Ottelut](../../../apps/web/public/icons/mode/matches.svg) **Ottelut**, [päättyneet ottelut](modes.md#ottelukirjaukset) sellaisina kuin
niiden isännät ne ilmoittavat, ja omasi. Peli avautuu siinä näkymässä, jota
käytit viimeksi.
Pystyasennossa pidetyssä puhelimessa palkki on piilossa näytön vasemman yläkulman painikkeen takana, joka näyttää nykyisen tilan kuvakkeen.

## Luo hahmo

Hahmosi ovat **Hahmoeditorin** kortteja, uusin ensin, ja ensimmäisellä
käynnistyskerralla arvottu hahmo on aina viimeisenä: PvX-buildi, joka on
nimetty sen mukaan.

1. Paina **Uusi hahmo**.
2. Valitse **pääammatti**, eli mitä hahmosi pääasiassa on, ja
   **sivuammatti**, joka lainaa sinulle taitonsa mutta ei
   pääominaisuuttaan.
   Missä tahansa hahmo näkyy, ottelussa, valikoissa tai käyttöliittymässä, sen ammattikuvake on sen pääammatin kuvake sen sivuammatin värissä, tai vaalea, jos sivuammattia ei ole.
3. Täytä **taitopalkki** kahdeksalla taidolla taitokirjastosta.
4. Käytä **ominaisuuspisteesi**. Ominaisuus vahvistaa taitoja, jotka
   käyttävät sitä; taidon kuvauksen luvut muuttuvat, kun käytät pisteitä.
5. Paina **Tallenna**.

Editori kertoo, jos buildia ei voi pelata, esimerkiksi kun samassa
palkissa on kaksi eliittitaitoa. Napsauta hahmon korttia tai sen
**Muokkaa**-painiketta muuttaaksesi sitä. Myös hahmo, jolla ei vielä ole
taitoja, kelpaa peliin, mutta vain automaattihyökkäyksellä.

Hahmossa, jonka alla pelin säännöt ovat muuttuneet, näkyy punaisia raitoja
ja **Virheellinen**. Et voi pelata sillä, ennen kuin **Muokkaat** siitä
sallitun buildin ja tallennat.

Etkö tiedä, mitä valita? Satunnainen aloitushahmo on merkitty
**Arvottu** ja sillä on katkoviivareunus. Sen **Arvo uusi** antaa sinulle
tuoreen satunnaisen buildin kokeiltavaksi. Satunnaiset buildit ovat
hyvin arvioituja PvP-buildeja [PvX-wikistä](https://gwpvx.fandom.com/), ja
jokainen on nimetty niin kuin wiki sen nimeää, ammatteineen: "Gust (E/Me)".

Myös **Tiimieditori** alkaa satunnaisella tiimibuildilla, valmiilla
tiimillä tiimiaulaan kutakin kokoa varten, 2v2, 4v4 ja 8v8, merkittynä
samalla tavalla ja aina viimeisenä. Tiimieditori luettelee sivupalkin
**Tiimin koko** -valinnan mukaiset tiimibuildit, joten näytetty satunnainen
tiimi on siellä valittua kokoa. **Arvo uusi** vaihtaa tilalle toisen
valmiin tiimin. Valmiit tiimit ovat PvX-wikin hyvin arvioituja
PvP-tiimibuildeja; koolle, jolle PvX:ssä ei ole yhtään, kootaan tiimi
PvX:n yksittäisistä buildeista. **Kloonaa** tallentaa näytetystä tiimistä
kopion omaksi tiimibuildiksesi ja avaa sen, jotta voit muuttaa sitä
mielesi mukaan.
Tiimibuildin koko vaihtuu sen editorissa: pienempi koko pudottaa viimeiset
jäsenet, suurempi lisää tyhjiä.

## Pelaa satunnaisareenaa

Nopein tie taisteluun. Napsauta **Satunnaisareena**-näkymässä sen hahmon
korttia, jolla pelaat, valitse tiimin koko, **1v1**, **2v2** tai **4v4**,
palkin **Tiimin koko** -nuolilla, paina sitten otsikkopalkin **Etsi ottelu**
ja odota: sinut laitetaan tiimiin muiden pelaajien kanssa toista tiimiä
vastaan satunnaisella kartalla. Jono odottaa taustalla: pysyt
Satunnaisareenalla ja voit sillä välin mennä minne tahansa, buildeihisi,
varusteisiin, Asetuksiin, Ohjeeseen tai musiikkieditoriin, mutta et voi
vaihtaa hahmoa, isännöidä aulaa tai liittyä aulaan etkä muuttaa
pelitilan tiimin kokoa. Tiimiareena ja muut aulanäkymät kertovat, että
olet jonossa; tiimin koko näyttää koon, jolla
jonotit, jokaisessa pelitilassa. Yläpalkissa **Ohjeen** vasemmalla puolella
pyörivä rengas näyttää, että olet jonossa; napsauta sitä nähdäksesi
jonon, odotusajan, montako hakee ja **Poistu jonosta**. Kun ottelu
löytyy, sinut viedään sen vastakkainasettelunäkymään, missä ikinä
oletkin. Välilehden sulkeminen odottaessa poistaa sinut jonosta heti.

Kun voitat, seuraava ottelu tulee itsestään. Voittanut joukkue pysyy yhdessä ja jonottaa uudelleen yhtenä, ellet paina **Poistu joukkueesta**; voittaja ilman koko joukkuetta jonottaa uudelleen yksin 10 sekunnin päästä, ellet paina **Pysäytä**. Häviön tai tasapelin jälkeen voit valita **Jonota uudelleen**.

Jokainen ottelu päättyy pisteisiinsä, jonosta, isännöitynä tai aulassa, ja
niiden vieressä kaksi kaaviota kertoo ottelun kulun ajan mittaan; jononäkymä
näyttää ne uudelleen jonotetun ottelun jälkeen. **Katso**, pisteiden
yläpuolella, poistuu ottelusta ja toistaa sen uudelleen; löydät sen
myöhemmin myös **Ottelut**-sivulta. **Sinä** piirtää tekemäsi vahingon,
saamasi vahingon, parannuksen ja Energian; **Joukkueet** piirtää kunkin
joukkueen terveysvarannon sen kokonaisvahingon yläpuolelle. Aika-akselin
alla olevat merkit näyttävät tapot, kuolemat, keskeytykset, valtaukset ja
herätykset: osoita merkkiä tai siirry siihen Tabilla lukeaksesi, mitä
tapahtui. Paina selitteen kohtaa piilottaaksesi tai näyttääksesi sen viivan.
Puhelimessa kaaviot ovat pisteiden alla, ja pisteet näyttävät sinut ja kaksi
muuta, kunnes painat **Näytä kaikki**.

**Omat ottelut** [Ottelut](modes.md#ottelukirjaukset)-sivulla näyttää viimeiset 50 otteluasi uusin ensin: avaa yksi nähdäksesi sen buildit ja kohdissa **Tilastot** ja **Kaavio** sen pisteet ja kaaviot uudelleen. Ne säilyvät vain tässä selaimessa, nykyiselle pelaaja-avaimellesi.

## Isännöi ottelu tai liity siihen

Olet aina aulassa: siitä hetkestä, kun sivu avautuu, se isännöi omaa
aulaasi. Aula on ryhmäsi: yläpalkin **Aula**, Tulostaulun ja Musiikin
välissä, avaa ikkunan, jossa ovat kutsulinkki, Avoin/Suljettu ja Poistu
sekä luettelo aulassa olevista; sen merkki laskee heidät.

- **Kutsu:** paina Aula-ikkunassa **Kopioi kutsulinkki** ja lähetä linkki
  ystävillesi. Siinä on aulasi salainen avain, joten jaa se vain niille,
  jotka haluat mukaan. Jos selaimesi kieltäytyy kopioimasta, linkki näkyy
  valittuna: kopioi se käsin.
- **Avaa aulasi**, ennen kuin ystävät liittyvät: aulasi alkaa tilassa
  **Suljettu** (kiinni oleva riippulukko), eikä kukaan voi liittyä siihen,
  ei edes linkillä. Avaa se painamalla Aula-ikkunassa **Suljettu**: siitä tulee
  korostettu avoin ovi, **Avoin**, ja kuka tahansa linkin saanut voi
  liittyä. Paina sitä uudelleen sulkeaksesi sen: jo mukana olevat ystävät
  pysyvät, eikä kukaan uusi pääse sisään. Vieras näkee Aula-ikkunassa
  riippulukon ja tekstin "Aula suljettu", kun aula on suljettu.
- **Liity:** avaa saamasi kutsulinkki uudessa välilehdessä tai liitä se jo
  avoimen välilehden osoiteriville. Myös Aula-ikkunan **Liity aulaan** ottaa vastaan liitetyn linkin. Oma aulasi pysyy auki,
  kunnes liittyminen on valmis. Kun olet sisällä, Aula-ikkunassa lukee
  **Aula**, ja sen **Poistu** vie sinut takaisin uuteen omaan aulaasi uudella
  kutsulinkillä. Aulan näkymässä tai ottelussa avattu linkki pyytää sinua
  ensin palaamaan valikkoon. Jos yhteytesi katkeaa tai lataat tai avaat sivun
  uudelleen, paikkaasi pidetään 30 sekuntia ja pääset takaisin siihen.
- **Poista joku:** paina isäntänä pelaajan nimen vieressä olevaa **×**
  Aula-ikkunassa ottelun ulkopuolella. Hänelle kerrotaan, että isäntä
  poisti hänet, hän saa uuden oman aulan eikä voi liittyä takaisin
  aulaasi niin kauan kuin se on olemassa.
- **Kun isäntä lähtee:** jos isäntä painaa **Poistu**, kun porukka on aulassa eikä hae ottelua tai pelaa sitä, listan seuraavasta pelaajasta tulee isäntä ja te muut pysytte yhdessä, samalla pelitilalla, kartalla, joukkueilla ja Avoin/Suljettu-asetuksella. Botit eivät jää, ja vanhan isännän poistamat pysyvät ulkona. Kaikille jääville kerrotaan, kuka lähti ja kuka on nyt isäntä. Yksin aulassa oleva isäntä vain poistuu.
- **Jaa relay-palvelimesi:** jotkut ystävät tavoittavat sinut vain
  TURN-relay-palvelimen kautta. Kun relay-palvelinta ylläpitävä ystävä
  lähettää sinulle sen relay-linkin, avaa se ja paina **Käytä**: siitä tulee
  relay-palvelimesi, ja sitä tarjotaan missä tahansa aulassa, jossa olet,
  ei vain isännöimissäsi. Pelaaja, joka ei tavoita isäntää suoraan,
  liittyy silloin sen kautta muutaman sekunnin kuluttua ilman mitään
  asetuksia. Jokainen pelaaja saa oman kirjautumisensa, joka on voimassa
  1 tunnin ja uusiutuu niin kauan kuin hän pysyy, enintään 8 pelaajaa
  aulaa kohden. **Asetukset → relay (TURN)** näyttää sen: näin välitetty
  pelaaja näkee siellä **Relay-palvelimen jakoi** ja jakajan nimen; kun
  jaat, siinä lukee **Jaat relay-palvelimesi** ja kuinka monelle pelaajalle. Lopettaaksesi
  poista valinta **Jaa relay-palvelimeni auloihini** kohdassa **Asetukset → relay (TURN)**. Sinne käsin
  kirjoittamasi relay-palvelin on aina vain sinun.
- **Ryhmäsi tulee mukaan:** jos aulassasi oli ystäviä, yläpalkki kysyy
  ensin (**Liity** lähteäksesi, Esc jäädäksesi), ja kun olet sisällä, he
  seuraavat sinua ystäväsi aulaan. Jokainen, joka ei pääse sisään, koska
  aula on täynnä tai se suljettiin sillä välin, saa uuden oman aulan, ja
  hänelle kerrotaan syy.

**Isäntä valitsee pelitilan** palkista, ja kaikkien näkymä seuraa
mukana; vieraan pelitilat on lukittu. **Hahmoeditori**, **Tiimieditori** ja
**Ottelut** ovat kaikkien käytössä, eikä niiden avaaminen poistu aulasta.
Liity pelitilan näkymässä tiimiin, ja kun kaikki ovat mukana, isäntä
painaa **Aloita ottelu**; botit pelaavat jokaisen paikan, jota kukaan ei
ota. Aula luettelee pelaajat nimeltä: pelaamasi hahmo on se, jonka
lunastat tiimiaulassa, joten et tarvitse omaa hahmoa liittyäksesi.
**Satunnaisareena** jonottaa vain, kun olet yksin aulassasi: poistu
ryhmästä tai pelaa isännöity peli. Se pelaa siellä valitulla hahmolla;
valitse toinen, ja pelaat sillä seuraavasta ottelusta alkaen.

**Tiimiareena**, **Sankarien nousu** ja **GvG** tarjoavat vain kyseisen
pelitilan karttoja: **Tiimiareena** Tuho-, Tappolaskenta- ja Pappituho-kartat,
**Sankarien nousu** Reliikkijuoksu-, Kukkulan kuningas- ja
Valtauspisteet-kartat, ja **GvG** Kiltataistelun kartat. **Isännöity peli**
tarjoaa kaikki kartat, ja sen isäntä valitsee yhden tiimien yläpuolelta. **Tiimibuildisi** ovat vain **Tiimieditorissa**, etkä
valitse mitään ennen aulaa. Kun isäntä aloittaa **Isännöidyssä pelissä**,
aula avaa [tiimiaulan](modes.md#tiimiaula): ehdota siellä tiimibuildia,
napsauta korttia, joka näyttää jokaisen jäsenen aseet ja taidot,
äänestääksesi sitä, tai äänestä **Arvottu**-korttia, ja
napsauta sitten paikkaa ottaaksesi yhden sen hahmoista. Jokainen vaihe
odottaa, kunnes jokainen pelaaja on tehnyt sen. Paikat luettelevat pelaajat ja heidän ammattinsa; hahmon nimi
näkyy ottelussa.

**Tiimiareenassa** (2, 4 tai 8 per puoli, isännän **Tiimin koko** palkissa),
**Sankarien nousussa** ja **GvG:ssä** (8 per puoli)
aulasi on yksi puoli, ryhmäsi, eikä siinä ole aloitusta, bottien
määrää eikä **Etsi ottelu**: tiimiaula avautuu heti, kun isäntä avaa
pelitilan, jokaiselle ryhmän pelaajalle, ja siinä on vain täsmälleen sen
kokoisia tiimibuildeja; jokainen paikka, jota kukaan ei lunasta, on botti.
Palkki pysyy sen vieressä ja on tie ulos: mikä tahansa muu
palkin kohta poistuu aulasta ja avaa sen kohdan. Haku
alkaa itsestään, kun build on valittu ja jokainen pelaaja on ottanut
paikan: ryhmä laitetaan jonoon, ja sama **Ohjeen**
vasemmalla puolella pyörivä rengas näyttää sen: sen ikkuna nimeää jonon
(**Tiimiareena 2v2**, **Sankarien nousu · kierros 3**, **Kilta vastaan
kilta**) ja odotusajan, ja Tiimiareenassa sen, montako tiimiä hakee,
omasi mukaan lukien: \`2 tiimiä etsii\`. Vain isännällä on siellä
**Poistu jonosta**. Isännän välilehden sulkeminen poistaa ryhmän jonosta
heti. Kun toinen saman pelitilan jonottava tiimi ilmaantuu, pelaatte sitä
vastaan yhdellä pelitilan kartoista, kumpikin puoli omilla
buildeillaan, ja palaatte sen jälkeen aulaasi. Isäntä voi poistua renkaan ikkunasta milloin tahansa, ja
ryhmä palaa tiimiaulansa äänestykseen; vieras, joka poistuu, vie koko
ryhmän pois jonosta. Niin kauan kuin muuta tiimiä ei tule, renkaan ikkuna
laskee 30 s **lämmittelyyn** **Aloita lämmittely nyt** -painikkeessaan: ottelu omassa aulassasi
satunnaista valmista bottitiimiä vastaan. Se ei vaikuta mihinkään, ei
luokitukseen eikä Otteluhistoriaan, ja pysytte jonossa koko ajan: ottelun
☰ muuttuu pyöriväksi renkaaksi, joka kertoo sen, ja isäntä löytää
**Poistu jonosta** sen luettelon ensimmäisenä. Kun lämmittely
päättyy, jäätte sen tulokseen, ja seuraava alkaa 10 s myöhemmin; **Takaisin aulaan**
vie teidät sillä välin ryhmän aulaan, yhä jonossa. Lämmittelyt seuraavat toisiaan, kunnes tiimi löytyy;
silloin lämmittely päättyy heti ja siirrytte otteluunne. Isäntä voi painaa
**Aloita lämmittely nyt** odottamisen sijaan; vieras näkee painikkeen harmaana.
[Sankarien nousussa](modes.md#sankarien-nousu) ei ole lämmittelyjä, koska
se odottaa tiimiä sinun kierrokseltasi.

![Tiimiareena: tiimin koon nuolet palkin alaosassa ja aulasi tiimi, johon liittyä](../img/team-arena-1.png)

## Nimesi, kiltatunnuksesi ja viittasi

Avaa **Asetukset** yläpalkin ⚙-painikkeella: sen **pelaaja**-osio sisältää
sen, mikä on sinun, pelasitpa mitä tahansa. Peli antaa sinulle
ensimmäisellä käynnillä **Nimen**, kuten \`AshenWolf\`; kirjoita sen päälle
vaihtaaksesi sen. Tyhjänä pelaat nimellä \`Player\`. Kirjoita viereen
**Kiltatunnus**, 2–4 kirjainta tai numeroa, ja kaikki näkevät sen nimesi
perässä, kuten \`Ente [VIBE]\`. Kun tunnus on asetettu, sen alle ilmestyy
**Kiltaviitta**-suunnittelija: valitse mikä tahansa viitan ja reunuksen väri,
piirrä tunnus, ja hahmosi kantaa viittaa jokaisessa ottelussa: se roikkuu
olkapäiltäsi, kun seisot, ja heiluu hieman tuulessa, liehuu perässäsi, kun
liikut, sitä kauempana mitä nopeammin kuljet, kääntyy viiveellä, kun käännyt, ja
heilahtaa eteenpäin, kun pysähdyt. Sen tunnus näkyy viitan selkäpuolella aina, kun hahmosi kääntyy
poispäin kamerasta. Myös valikon hahmosi näyttävät sen. **Ei viittaa** riisuu sen. Väriä, joka on liian lähellä joukkueesi sinistä tai vastustajiesi punaista, käännetään piirrettäessä hieman siitä poispäin, jotta mikään viitta ei näytä joukkueelta.

Muutos tulee voimaan heti siinä aulassa, jossa olet.

**Piirrä tunnuksesi.** Tunnuksen 16×16-ruudukko on aina viitan ja reunuksen värien alla. Valitse väri tai **Tyhjä**, ja piirrä työkalulla **Kynä**, pyyhi työkalulla **Pyyhekumi** tai täytä alue työkalulla **Täyttö**. **Lisää väri** antaa tunnukselle uuden värin, enintään 15, ja niiden vieressä oleva värinvalitsin muuttaa valitun värin ja kaiken sillä piirretyn. **Aloita mallista** asettaa ruudukolle yhden kahdeksasta muodosta valitulla värillä. **Peilaus** maalaa vasemman ja oikean puolen yhtä aikaa. **Tyhjennä** tyhjentää ruudukon ja **Kumoa** palaa askeleen taaksepäin. Pieni näkymä ruudukon vieressä näyttää tunnuksen yhtä suurena kuin ottelussa. Jokainen veto tallentuu, kun lopetat sen. Nuolinäppäimet ja välilyönti piirtävät myös näppäimistöllä.

Viittasuunnittelijan alla oleva **Kopioi kiltalinkki** kopioi linkin, jossa on tunnuksesi ja viittasi. Sen avaajalta kysytään **Liitytäänkö kiltaan [VIBE]?**: **Liity** antaa hänelle tunnuksesi ja viittasi, **Ei** ei muuta mitään. Kuka tahansa voi lähettää tällaisen linkin, eikä kukaan omista tunnusta, joten peli kysyy aina ensin.

## Kieli

Peli käynnistyy selaimesi kielellä, jos se on saatavilla, muuten
englanniksi. Valitse toinen kohdassa **Asetukset → Kieli**: sivu latautuu
uudelleen sillä kielellä ja säilyttää sen siitä eteenpäin. Taitojen,
karttojen ja esineiden nimet ovat toistaiseksi englanniksi. Kun olet
aulassa muiden kanssa, jonossa tai ottelussa, valinta on lukittu, koska
uudelleenlataus pudottaisi sinut pois. Pelaajien nimet pysyvät sellaisina
kuin pelaajat ne kirjoittivat.

## Ottelun katsominen

Aulassa, jonka ottelu on käynnissä, kuka tahansa tiimiin kuulumaton voi
painaa **Katso**. Näet koko ottelun, molemmat tiimit, kaiken **10 sekuntia
myöhässä**, jotta kukaan katsoja ei voi kertoa toisen tiimin siirroista.
Et voi liikkua, kohdistaa etkä käyttää taitoja. Kamera seuraa yhtä
pelaajaa: **Tab** seuraa seuraavaa elossa olevaa, **Shift+Tab** edellistä,
ja kohdekehys näyttää, ketä seuraat. **Esc** tai **Poistu** vie sinut
takaisin aulaan; ottelu jatkuu ilman sinua.

## Verkkopeli

Verkkopeli on vertaisverkkopohjaista: ottelusi muut pelaajat näkevät
IP-osoitteesi.

## Ottelussa

- Napsauta maata kävelläksesi sinne, tai liiku näppäimillä **W A S D** tai
  nuolinäppäimillä.
- Napsauta vihollista hiiren oikealla kohdistaaksesi siihen, tai paina
  **Tab** seuraavaa varten. Paina **Space** tai kaksoisnapsauta vihollista
  hyökätäksesi sen kimppuun.
- Kahdeksan taitoasi ovat näppäimissä **1**–**8**, paikka 1 ensin. Voit myös
  napsauttaa taitoa palkissa käyttääksesi sitä.
- **Esc** peruu sen, mitä olet tekemässä. Jokaisen näppäimen voi vaihtaa
  **Asetuksissa** kohdassa ohjaus; VibeWars-esiasetus laittaa taidot näppäimiin
  Q W E R ja A S D F ja liikkeen nuolinäppäimiin. Kaikki ne löytyvät sivulta
  [Ohjaus](controls.md).

[?]-painike oikeassa yläkulmassa avaa tämän Ohjeen uudelleen; ottelussa se
on **☰**-valikossa oikeassa yläkulmassa.
`;export{e as default};
//# sourceMappingURL=getting-started-CGOsjNNb.js.map