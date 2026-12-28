var e=`# Načini

Svaka karta igra jedan način.
Načini su stavke trake s lijeve strane glavnog zaslona.
Nitko ne bira način karte, ali stavka trake iz koje vodiš sobu bira
načine koje igraju karte te sobe: ![Timska arena](../../../apps/web/public/icons/mode/team-arena.svg) **Timska arena** Uništenje, Broj ubojstava i
Uništenje sa svećenikom, ![Uspon heroja](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Uspon heroja** Utrku za relikvijom, Kralja brda i
Zauzimanje točaka, a ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Bitku cehova. ![Igra s domaćinom](../../../apps/web/public/icons/mode/hosted-game.svg) **Igra s domaćinom** nudi
svaku kartu. ![Nasumična arena](../../../apps/web/public/icons/mode/random-arena.svg) **Nasumična arena** bira kartu umjesto tebe, a s njom i način,
ali nikad Bitku cehova, Utrku za relikvijom, Kralja brda ili Zauzimanje
točaka. Timska arena za svaki meč izvlači jednu od svojih karata, Uspon heroja
počinje na svojoj prvoj karti, a samo Igra s domaćinom dopušta domaćinu da bira, na popisu Karta iznad timova.
Zaslon nijednog drugog načina ne kaže koja karta slijedi: meč je prikazuje
dok se učitava.

Dva igrača iza strogih mreža ne mogu se upariti jedan s drugim u redu, pa red broji samo igrače s kojima se možete upariti i to kaže. Pomaže relej u **Opcije → relej (TURN)**.

Svaka je karta napravljena za neke veličine timova, a način igra samo kartu napravljenu
za svoju veličinu: 8v8 se nikad ne gura u arenu izrađenu za 1v1. **Veličina
tima** na traci prolazi samo kroz veličine koje prikazani način igra.

| Način            | Veličine timova | Karta                                          |
| ---------------- | --------------- | ---------------------------------------------- |
| Nasumična arena  | 1v1, 2v2, 4v4   | izvučena za tebe, napravljena za tu veličinu   |
| Timska arena     | 2v2, 4v4, 8v8   | izvučena za svaki meč, napravljena za veličinu |
| Uspon heroja     | 8v8             | njegove karte redom, do Hall of Heroes         |
| GvG              | 8v8             | Guild Hall Isle                                |
| Igra s domaćinom | bilo koja       | domaćin bira jednu napravljenu za veličinu     |

U Bitki cehova, Utrci za relikvijom, Kralju brda ili Zauzimanju točaka
cilj izvan zaslona ili pod HUD-om dobiva obrubljenu strelicu na
rubu zaslona: stalak ili svetište u boji vlasnika, sivo za
ničije, oltar zlatan. Ispunjena strelica igrača crta se preko nje.

Na terenu svaki cilj pokazuje svoje stanje. Zastava je barjak u boji
svog tima s oblikom svog tima na sebi; relikvija je kamena urna čiji
dragulj svijetli u boji nositelja, s oblikom tog tima na urni. Nositelj
ispod sebe ima prsten u boji svog tima, a ispuštena zastava ili relikvija
leži na boku u pulsirajućem prstenu. Stalak za zastavu je od sivog kamena
dok je prazan; kad ga netko drži, njegova ležišta svijetle u boji onoga
tko ga drži, a luk oko njega puni se u smjeru kazaljke na satu prema
pojačanju svake 2 minute. Vrh oltara je siv dok ga nitko ne drži, a
svijetli u boji onoga tko ga drži, s njegovim oblikom sprijeda. Svetište
uskrsnuća svakog tima svijetli u njegovoj boji i obliku. Prsten bljesne
iz stalka kad mu se luk napuni, iz oltara kad se promijeni tko ga drži i
iz svetišta kad vrati svoje mrtve. Ako je u tvom sustavu uključeno
smanjeno kretanje, ništa se ne njiše, ne diše niti bljeska.

Meč počinje sa svakim timom zadržanim zajedno u njegovu početnom području: možeš hodati bilo kamo unutar njega i koristiti bilo koju vještinu, pa pripremi začaranja, stavove, duhove ili zaštite prije nego što se vrata otvore; drugi tim zadržan je daleko, u svom početnom području. Energija i zdravlje obnavljaju se dok čekaš, a i botovi se pripremaju. Svjetlucavi zid oko početnog područja tvog tima pokazuje dokle možeš ići. Redak na vrhu broji igrače koji su učitali meč. Kad ga svi učitaju, odbrojava 10 sekundi i meč počinje, a s njim i njegov sat. Na igrača koji ga nije učitao nakon 20 sekundi ne čeka se: odbrojavanje počinje bez njega, a on se i dalje može pridružiti kasnije.

## Uništenje

**Porazi sve neprijatelje.** Mrtvi ostaju ležati dok ih saveznik ne uskrsne,
a svaka smrt stoji morala. Zbriši drugi tim da pobijediš. Nakon 8 minuta
pobjeđuje tim kojem je ostalo najviše morala.

Canyon, Crossroads i Long Hall igraju ga, kao i dvije male arene otprilike
veličine Canyona: **Sandstone Steps** (1v1, 2600x1940), terasasti pustinjski
gradić s udubljenim dvorištem oko bunara, krovovima iznad ulica i prolazom
ispod njih koji otvara poluga; i **Frozen Crossing** (2v2, 2600x1940),
zaleđena rijeka između dviju povišenih obala, koja se prelazi preko kamenja
za prijelaz ili preko mosta od debala čiju srednju dasku podiže poluga. Za
veće timove: **Ashen Courtyard** (4v4, 5120x3840), spaljeno dvorište opasano
zidom, sa zidnim stazama i kulama gore i udubljenim dvorištem oko bunara
dolje, a rešetkom na ulaznoj kuli upravlja se sa zidina; i **Moss Vale** (8v8,
5000x2600), terasasta dolina koju duboki mlinski kanal reže na dva dijela,
a prelazi se samo na pokretnom mostu, kod mlina i kroz prolaz ispod njega.
**Canthan Terraces** (1v1, 2400x2100) mala je, ali strma: rižina polja
koja se penju uz padinu do srušene pagode, a ispod njih poplavljeni propust
koji poluga ustave otvara kao treći put do sredine.
**Sunken Bastion** (2v2, 2700x1900) mala je, ali visoka: napola
poplavljena utvrda čiji opkop dijeli dvorište; prelazi se pokretnim mostom
kojim upravlja poluga na svakoj obali, bedemskom stazom uz sjeverni zid ili
kroz poplavljeni podrum ispod.
A za veće timove: **Shiverpeak Pass** (4v4, 5100x3450),
zasnježeni planinski prijevoj koji presijeca ponor, a prelazi se mostom od
užadi između dviju stjenovitih izbočina, koji povlači poluga na svakoj
izbočini, kroz špilju ispod njega ili oko njegova vrha kad se tamo
razbije ledeni zid; i **Elonian Plateau** (8v8, 5520x3360), pustinjska
visoravan s četiri mese oko suhog korita kanjona: dizala na vremenski pogon
voze na tri od njih, prirodni luk spaja dvije sjeverne, a ispod središnjeg
grebena vodi prolaz čija se rešetka otvara polugom na vrhu.

## Broj ubojstava

**Najviše ubojstava u 3 minute.** Mrtvi se vraćaju na svoje polazište nakon
8 sekundi, a umiranje ne stoji morala. Prvi tim s 15 ubojstava odmah
pobjeđuje. Na isteku vremena pobjeđuje više ubojstava; jednak broj vodi u iznenadnu
smrt: bez sata, i sljedeće ubojstvo pobjeđuje.

Ember Pits ga igra: potočići lave preko kojih vode kameni mostovi, tunel od
lave, dizalo na polugu uz bazaltni stup i parni otvori, za svaku veličinu tima.

## Uništenje sa svećenikom

**Porazi sve neprijatelje i njihova svećenika.** Svaki tim ima svećenika na
svetištu iza svog polazišta. Nikad se ne pomiče ni ne napada, ali liječi sve
oko sebe, i neprijatelje. Svake 2 minute tim čiji je svećenik živ dobiva
svoje mrtve natrag na svetište, s punim zdravljem i energijom. Prvo ubij svećenika
i drugi tim ostaje ležati.

Tim gubi kad su mrtvi svi njegovi igrači i njegov svećenik. Nakon 12
minuta pobjeđuje najviše morala.

Jungle Ruins (od 2v2 do 8v8, 5400x2800) ga igra: obrasle ruševine
hrama koje dijeli rijeka u džungli. Pregazi rijeku na gazu, prijeđi
most od trupaca, popni se na stepenastu piramidu u sredini ili uđi u
skriveni prolaz ispod nje kad poluga u jednom dvorištu otvori njegova
vrata; zidovi od lijana mogu se posjeći.

## Bitka cehova

**Ubij neprijateljskog Gospodara ceha**, 8 protiv 8. Svaka baza stoji iza zida
s dvoja vrata; Gospodar ceha stoji na stražnjem dijelu svoje dvorane i
lukom gađa svakog neprijatelja kojeg vidi. Stražari drže svaku bazu: Vitezovi i
Tjelohranitelj uz gospodara, Strijelac na stražnjem dijelu dvorane, Pješak
i Strijelac na svakim vratima. Bore se s neprijateljima blizu svog položaja i vraćaju
mu se. Dok je Tjelohranitelj živ, njegov gospodar prima 20% manje štete, pa ga
ubij prvog. Svake 2 minute svetište svakog tima vraća njegove mrtve.

Svaki tim ima **zastavu** u svojoj bazi, a **stalak za zastavu** je u
središtu. Ciljaj svoju zastavu i pritisni **Space** da je podigneš; nosi je do
stalka, ciljaj stalak i pritisni **Space** da je postaviš. Nositelj hoda
četvrtinu sporije i ne može napadati ni koristiti vještine napada. Prolazi kroz
svoj tim, ali ga neprijatelj i dalje blokira. Ispušta zastavu kad umre, zamijeni
oružje ili pritisne **Ispusti zastavu** iznad trake zdravlja, a zastava ostaje
gdje je pala dok netko ne dođe do nje. Tvoj je tim odatle podiže. Neprijatelj
koji dođe do nje, šalje je kući. Postavljanje tvoje na stalak
šalje neprijateljsku koja je tamo natrag kući. Svake 2 minute dok tvoja zastava
drži stalak, tvoj tim dobiva 10% morala.

Tim čiji Gospodar ceha umre odmah gubi, kao i tim čiji su
igrači svi mrtvi na najnižem moralu. Nakon 28 minuta pobjeđuje tim
koji je nanio najviše štete neprijateljskom Gospodaru ceha; izjednačenje je
poraz za oba, jer neriješenih nema.

Semafor prikazuje zdravlje svakog Gospodara ceha, tvog prvog, i
sat. Ispod njega redak navodi tko nosi zastavu. Pojačanje iskače kao
"Podizanje morala! +10%" ili "Neprijateljsko podizanje morala". Na kompasu ♛ označava
svakog Gospodara ceha, ⚑ svaku zastavu, a ◎ stalak.

Guild Hall Isle (8v8, 6000x2600) ga igra: otok u moru. Svaki Guild Lord stoji na vrhu dvorane, iza bedema; van se ide kroz kulu s vratima, preko bedema ili duž mola. Vrata kule otvara poluga na neprijateljskom bedemu. Stalak za zastavu je na podiju u sredini.

## Utrka za relikvijom

**Odnesi svoju relikviju na oltar.** Svaki tim ima **relikviju** u svojoj
bazi, a **oltar** je u središtu, jednako udaljen od obje baze,
sjevernim ili južnim putem; oltar se na kompasu prikazuje kao ◆.
Ciljaj svoju relikviju i pritisni **Space** da je podigneš. Odnesi je na
oltar i odmah osvajaš bod, a relikvija se vraća u tvoju bazu.
Svaki se bod najavljuje, uz fanfaru koja raste za tvoje, a pada
za njihove. Nositelj hoda četvrtinu sporije i ne može napadati ni koristiti
vještine napada. Prolazi kroz svoj tim, ali ga neprijatelj i dalje blokira.
Ispušta relikviju kad umre ili pritisne **Ispusti relikviju** iznad trake
zdravlja, a relikvija ostaje gdje je pala dok netko ne dođe do nje. Tvoj je tim
odatle podiže. Neprijatelj koji dođe do nje, šalje je kući.
Neprijateljska relikvija u njegovoj bazi nije tvoja da je diraš.

Mrtvi ostaju ležati dok ih saveznik ne uskrsne, a svaka smrt stoji
morala. Zbriši drugi tim da odmah pobijediš. Nakon 8 minuta pobjeđuje tim
s više bodova; jednak broj bodova je neriješeno. Ubojstva ne donose bodove.

Semafor prikazuje bodove, tvoje prve, i sat. Ispod njega redak
za svaku relikviju kaže gdje je: \`✦ Ime\` na nositelju,
\`✦ ispušteno\` na tlu ili \`✦ u bazi\`.

I botovi nose relikviju: onaj najbliži tvojoj relikviji donosi je, osim ako
je sam ne kaniš podići. Prvi ide bot izvan borbe;
kad su svi u njoj, najbliži je napušta zbog relikvije, pa zastoj
na oltaru nikad ne zaustavlja bodovanje. Iscjelitelj ili teško ranjen bot ide
samo kad nitko drugi ne može, i nikad iz borbe. Onaj najbliži
ispuštenoj neprijateljskoj relikviji šalje je kući, a ostali čekaju kod oltara. Bot
koji nosi tvoju relikviju nosi je ravno na oltar; ostali napuštaju
relikviju samo da se bore s neprijateljem koji dođe u domet čarolije.

Broken Tower ga igra (4v4 i 8v8, 5400x2800): srušena kula na brdu u visoravni. Popni se stubama terasa od ruševina do oltara na batrljku kule ili idi podrumom ispod brda kad poluga na terasi otvori njegova vrata; zidovi od ruševina mogu se razbiti. Uz svaki zid od ruševina stoje rešetkasta vrata koja su otvorena dok netko stoji na njihovoj ploči na pritisak.

### Cinder Sanctum

Utrka za relikvijom Uspona heroja ovdje se igra obrnuto. Svaka baza
drži relikviju svog tima i njegova Sablasnog heroja, a oltara nema. **Uzmi
neprijateljsku relikviju iz njegove baze i odnesi je svom Sablasnom heroju**
za bod. Sablast mora biti živa i ostaje na svom položaju. Svoju relikviju ne možeš
nositi: podizanje tamo gdje je pala šalje je kući. Tim koji vodi
s **3 boda odmah pobjeđuje**. Na 8 minuta pobjeđuje najviše bodova, a
izjednačenje ide timu koji je zadnji bodovao. Svaka baza uskrsava svoje mrtve i svoju
sablast svake 2 minute. Botovi zajedno idu po neprijateljsku relikviju i donose je
kući.

Cinder Sanctum (8v8, 5600x2800) ga igra: hram na obronku vulkana između dviju rijeka lave. Prijeđi mostom ili nasipom do svetišta na njegovu predvorju; poluga na predvorju otvara skriveni prolaz ispod svetišta, a zidovi od pepela mogu se razbiti. Lava peče.

## Kralj brda

**Odvedi svog Sablasnog heroja na oltar i drži ga.** Svaki tim ima
**Sablasnog heroja** u svojoj bazi, sablast koja se bori sjekirom i koju
nitko ne igra. **Oltar** je u središtu, jednako udaljen od obje
baze. Na **Threefold Keepu** tri tima (dva kad treći nije slobodan) bore se za njega
na kuli ograđene utvrde. Najviše 12 bodova po timu, a ako svi neprijatelji
stoje na -60% morala, odmah pobjeđuješ. **Hall of
Heroes** (8v8, 5000x4400), karta koja završava Uspon heroja, zlatna je dvorana
za tri tima: oltar stoji na podiju sa stupovima i šest stubišta, na postolju s galerijom
između svakog para baza, a iz svake baze ispod poda vodi kripta gore u postolje.
Vrata kripti na početku su zatvorena, a poluga bilo kojeg tima otvara sva troja. Ciljaj svoju sablast
**desnim klikom** i pritisni **Space** da joj kažeš da te slijedi: hoda
s tobom i bori se s onim s čime se boriš. Ponovno pritisni Space na njoj i
ostaje gdje stoji, boreći se sa svakim neprijateljem koji priđe. Ako umreš ili
odeš, ostaje. Kad ciljaš svoju sablast, njezin okvir kaže koga
slijedi ili da ostaje. Obavijest kaže koga tvoj Sablasni heroj slijedi
kad god se to promijeni, a ime iznad glave pokazuje vođu.

Tvoja sablast ima 640 zdravlja i maše sjekirom s **Cyclone Axe**,
**Disrupting Chop** i **Swift Chop**, slijedila ili ostajala. Jača
je što si više u Usponu: razina 24 na Threefold Keepu,
28 u Hall of Heroes. **Ubij sablast drugog tima** i svaki
član tvog tima dobiva **+10% morala**, što najprije briše
kaznu smrti i nikad ne ide iznad +10%. Ubij je ponovno kad ustane
i dobivaš ga opet.

Odvedi je na oltar ili mimo njega i ona stupa na oltar i ostaje
na njemu. Tamo se bori sa svakim neprijateljem pokraj sebe, ali nikad ne silazi
za njim. Sablast na oltaru sama ga zauzima: 5 sekundi stoji
mirno, puni joj se traka bacanja, ne bori se ni s kim. Prekid ili obaranje prekidaju zauzimanje, a
počinje iznova čim može. Oltar smije zauzeti samo dok ga nitko ne
drži ili dok je sablast onoga koji ga drži mrtva. Kad zauzimanje završi,
oltar je tvog tima.

Tim koji drži oltar osvaja bod za svakih 30 sekundi koje ga
zadrži, čak i dok mu je sablast mrtva, dok ga drugi tim ne zauzme.
Svaki se bod najavljuje, kao i donesena relikvija. Mrtva sablast ustaje
u svojoj bazi 2 minute kasnije, ostajući na mjestu, ovdje i u Utrci za relikvijom. U Zauzimanju točaka ustaje sa sljedećim valom baze. Na
karti sa svećenicima ustaje umjesto toga sa sljedećim valom svećenika, ali samo
dok je svećenik njezina tima živ. Na svakoj drugoj karti mrtva sablast ostaje mrtva,
a njezinih se +10% može dobiti samo jednom. Nije
igrač: njezina smrt ne stoji morala i ne računa se u
zbrisan tim.

Mrtvi ostaju ležati dok ih saveznik ne uskrsne, a svaka smrt stoji
morala. Zbriši drugi tim da odmah pobijediš. Nakon 8 minuta pobjeđuje tim
s više bodova; jednak broj bodova je neriješeno. Ubojstva ne donose bodove.

Semafor prikazuje bodove, tvoje prve, i sat.

I botovi idu za oltarom: dok ga tvoj tim ne drži, onaj
najbliži tvom Sablasnom heroju preuzima ga, osim ako ga sam ne kaniš
preuzeti; iscjelitelj ili teško ranjen bot ide samo kad nitko drugi ne može.
Vodi sablast na oltar i govori joj da ostane tamo, a
ostali čekaju kod oltara. Bot koji vodi sablast ne staje se boriti
usput; ostali napuštaju oltar samo da se bore s neprijateljem koji dođe u
domet čarolije. Dok tvoj tim ne drži oltar, svaki bot prvo ubija Sablasnog heroja
drugog tima kad stoji na oltaru u njihovu dometu:
on je jedini neprijatelj koji sprečava tvoju sablast da ga zauzme.

Threefold Keep ga igra (4v4 i 8v8, 5000x4400): utvrda na brdu u visoravni, za tri tima. Popni se na bedemsku stazu stubama pokraj svojih vrata i prijeđi nasip do brda, zatim se popni do oltara na kuli. Poluga u svakom dvorištu otvara sva troja vrata, prolaze ispod zida.

## Zauzimanje točaka

**Drži svetišta.** Karta ima pet **svetišta**: po jedno uz svaku bazu
i tri između, središnje na otvorenom. Stani na svetište da ga
zauzmeš. Svaki član tvog tima na njemu je jedan **pip**, tvoj Sablasni heroj
četiri; ljubimci, sluge i duhovi ne računaju se. S četiri pipa neutralno
svetište je tvoje za 8 sekundi, s dva za 16, sam za 32; više od četiri
ne ide brže. Neprijatelji na njemu poništavaju tvoje pipove jedan za jedan: troje vas
protiv dvoje njih zauzima ga s jednim pipom, za 32 sekunde, osmero protiv
dvoje s četiri, a jednaki pipovi ga drže na mjestu. S tri tima
najjači ga pomiče svojim pipovima umanjenima za zbroj pipova druga dva; ako
ga druga dva nadjačaju, nitko ne zauzima, a svetište koje netko posjeduje
samo se prazni natrag u neutralno. Svetište koje posjeduje drugi tim najprije se prazni do
neutralnog, a zatim puni za tebe, pa zauzimanje traje dvostruko dulje. Odeš li,
njegov napredak ostaje gdje je bio; svetište koje posjeduješ ostaje tvoje
dok ga neprijatelj ne zauzme. Svetišta se na kompasu prikazuju kao □ u boji vlasnika, a
trepću u boji osvajača dok se neko zauzima. Izvan zaslona strelica na rubu pokazuje na
svako, s oznakom vlasnika i koliko je zauzeto.

Svakih 30 sekundi svako svetište koje tvoj tim posjeduje osvaja bod, a obavijest
i zvuk najavljuju koliko je koja strana osvojila. Svakih 60 sekundi sata meča mrtvi tvog tima ustaju na svetištu tvoje baze s punim zdravljem i energijom, čak i ako tamo stoji neprijatelj, osim ako im je moral na dnu. Svaka smrt stoji morala, a sablast ustaje s istim valom, na svom mjestu.
Stekni **20 bodova prednosti** pred svakim drugim timom da
odmah pobijediš. Zbrisani tim ne završava meč, ali tim čiji su svi igrači otišli ispada. Nakon 8 minuta pobjeđuje tim s više bodova; pri jednakim
bodovima onaj koji drži više svetišta, zatim tim koji je zadnji sam vodio,
a ako nikad nijedan nije, neriješeno je. Ubojstva ne donose bodove.

Svako svetište je kameno postolje koje nosi kristalnu posudu, u
prstenu na tlu koji pokazuje gdje se stajanje računa. Ničije
svetište je neosvijetljeno sivo u blijedom kamenom prstenu. Dok ga
tim zauzima, posuda se puni odozdo u boji tog tima, iz nje se diže
snop svjetla, a luk oko prstena pokazuje koliko je daleko;
pražnjenje ga prazni na isti način. Kad se timovi na njemu
međusobno ponište, ništa se ne miče: rub posude i prsten postaju pruge
njihovih boja ispod ✕. Svetište koje netko posjeduje svijetli u
boji vlasnika, polako dišući, s blagim sjajem unutar prstena, i
bukne kad promijeni vlasnika. Boja nikad nije jedini znak: oznaka
tvog tima je ●, neprijateljeva ▲, a trećeg tima ◆, na prednjoj
strani svetišta koje tim posjeduje i iznad onoga koje zauzima.
Semafor prikazuje bodove, tvoje prve, i sat.

Botovi se raspoređuju po svetištima koja tvoj tim još ne posjeduje i stoje
na njima dok se ne zauzmu. Neprijatelj u dometu čarolije ne odvlači
ih: stupaju na svetište u dosegu i bore se s njega.

Scarred Earth (4v4 i 8v8, 5400x2800) ga igra: bojište puno kratera u sumrak. Svetišta stoje na razrušenim opsadnim tornjevima, srednje na palubi velikog tornja, svako pokraj kratera; poluge na tornjevima otvaraju dva rova ispod polja, a razrušene palisade mogu se razbiti.

U Usponu heroja igra ga The Warden's Gallery (8v8, 5200x2500): sunčana galerija skulptura pod krovnim prozorima. Srednje svetište stoji na vrhu velikog postolja, a svaki tim ima tri blizu svog predvorja, jedno na postolju; poluge na velikom postolju otvaraju dvije kripte ispod poda, a srušeni kipovi mogu se razbiti.

## Timska soba

Soba s domaćinom ne pokreće meč kad su svi spremni. Najprije otvara Timsku sobu, u kojoj svaka strana zajedno bira jedan timski
sastav i zatim dijeli njegove likove. U Usponu heroja i
GvG-u strana je velika kao tim tog načina (8), što prikazuje **Veličina
tima** na bočnoj traci, zaključana. U Timskoj areni vođa grupe bira 2v2, 4v4 ili
8v8 njezinim strelicama dok grupa nije u redu, a ostatak
grupe je vidi zaključanu. Počinje na veličini koju je vođa zadnji odabrao
u Timskoj areni, isprva 4v4. Grupa nikad ne bira veličinu manju od broja svojih igrača,
a grupa s onoliko igrača kolika joj je veličina ne prima više nikoga ("Grupa
je puna."). Dvije grupe susreću se samo u istoj veličini, a prozor ikone
reda na gornjoj traci je imenuje: "Timska arena 2v2". U Igri s domaćinom domaćin
strelicama postavlja veličinu tima, od 1v1 do 8v8, prije Timske sobe,
a obje strane igraju točno toliko; Timska soba ne prikazuje Veličinu tima. Gost vidi domaćinovu, zaključanu. Popis karata domaćina,
iznad timova, prikazuje samo karte napravljene za tu veličinu, a veličina koja ne odgovara karti
premješta sobu na prvu kartu koja joj odgovara. Nikad ne ide ispod broja igrača
neke strane, a strana s onoliko igrača kolika je veličina tima ne prima
više nikoga. 1v1 navodi sve tvoje likove, članove timova označene s
njihovim timom, a tvog aktivnog označenog: klikni jednog da ga igraš.
**Izađi** na tvom timu
miče te s njega bez napuštanja sobe.
Grupa u Timskoj areni, Usponu heroja ili GvG-u ([Budi domaćin ili se
pridruži meču](getting-started.md#budi-domaćin-ili-se-pridruži-meču)) dobiva
Timsku sobu samo svoje strane, veliku kao tim tog načina (odabrana veličina
Timske arene, 8 za ostale), koliko god ih je u grupi, čim njezin domaćin otvori
način; botovi igraju mjesta koja nitko ne uzme, a grupa ulazi u red kad soba završi.
Traka ostaje uz nju, s veličinom tima: svaka druga stavka na njoj napušta
Timsku sobu i otvara tu stavku.
Dok je u redu, možeš pregledavati druge načine: grupa zadržava svoj
način i veličinu dok ne napusti red.
U Timskoj areni i GvG-u grupa koja je čekala 30 s igra zagrijavanja protiv
botova, još u redu, dok se ne pronađe tim
([zagrijavanja](getting-started.md#budi-domaćin-ili-se-pridruži-meču)).
Kad svi u grupi napuste zagrijavanje, ono završava i novo ne počinje samo:
domaćin pritisne **Započni zagrijavanje odmah** da bi se igralo još jedno.
Svaka faza završava kad su svi u Timskoj sobi spremni, koliko god
to trajalo: sata nema. Glasanje i uzimanje mjesta označavaju te kao spremnog.

![Timska arena: strelice veličine tima na dnu trake i tim tvoje sobe kojem se pridružuješ](../img/team-arena-1.png)

![Nakon pridruživanja: u svom si timu kao domaćin, još nisi spreman](../img/team-arena-2.png)

**Glasaj.** Svatko na strani može predložiti timski sastav točno te
veličine strane, po jedan prijedlog. Tvoji se timski sastavi otvaraju s kartice **Tvoji
timski sastavi** desno: pretražuj ih po imenu i klikni jedan da ga predložiš, ili ponovno
svoj predloženi da ga povučeš. **Uredi**, pokraj svakoga, otvara ga u Uređivaču timova dok
zadržavaš svoje mjesto: Spremi ili Natrag vraća te u sobu, a spremanje tvog predloženog
sastava ponovno ga predlaže onakvog kakav je sada. Esc zatvara ladicu. Navedeni su samo tvoji timski sastavi te veličine i
bez problema; ladica kaže koliko ih je drugih veličina
izostavila. Svatko može glasati za jedan od prijedloga
svoje strane, uključujući vlastiti, ili za karticu **Nasumično**,
uvijek zadnju, čak i kad nitko ništa nije predložio. Iza nje kartica **Nisu glasali**
navodi tko na tvojoj strani još nije glasao. Svaki je prijedlog kartica
koja prikazuje njegov naziv, tko ga je predložio, svakog člana s njegovim oružjem, s njegovim vještinama, i
inicijale onih koji su glasali za njega: klikni karticu da glasaš ili drugu da
promijeniš glas; glas se ne može povući. Ništa se ne predlaže umjesto tebe: izbornik samo
stvara i uređuje timske sastave. Novi prijedlog zamjenjuje tvoj stari, a
glasovi za njega vraćaju se na nulu. Pobjeđuje najviše glasova. Pri izjednačenju odlučuje
glas kapetana: domaćin na domaćinovoj strani, a na drugoj onaj koji je
najranije ušao. Inače se jedan od izjednačenih bira nasumično.
Ako pobijedi kartica Nasumično ili strana nema nijednog igrača, strana igra nasumični unaprijed zadani tim svoje veličine,
one vrste s kojom te počinje Uređivač timova; strana od jednog igra nasumični početni
sastav. Grupa u redu čiji timski plan nije prihvaćen (nedostaje mjesto,
nedopušten sastav) također igra nasumični unaprijed zadani tim i o tome dobiva obavijest pri
otvaranju meča. Svaka strana izvlači svoj, pa oba mogu igrati isti.
Nijedna strana ne vidi tuđe prijedloge, glasove ili izbor.

**Uzimanje.** Likovi odabranog sastava su mjesta, svaki lik
drži svoje oružje iznad svojih vještina: klikni slobodno mjesto
da ga uzmeš ili drugo slobodno da se premjestiš, tko prvi njegov, svakome jedno. Kartica **Nisu odabrali** iza mjesta navodi tko još nema mjesto. Uzimanje čeka dok svaki igrač ne dobije mjesto, a
botovi igraju ostala, pod imenom svog lika. Zatim meč počinje ili grupa u redu
ulazi u red.

Tko napusti Timsku sobu, ostavlja svog lika botu,
pa strana zadržava svoju veličinu, a faza ga više ne čeka.
Na onoga tko izgubi vezu čeka se 30 sekundi, a zatim se smatra
da je otišao. Tko tada uđe, samo gleda.

Nakon timskog meča iz reda pobjednici se sami vraćaju u red nakon
20 sekundi, a poraženi (i neriješeno) vraćaju se na izbornik; meč
sobe s kôdom vraća sve u sobu. Gumb ispod rezultata
preskače čekanje ili, za pobjednike, izlazi bez ulaska u red.
Pobjednici Timske arene zadržavaju svoj timski build i mjesto svakog igrača za sljedeći meč, bez timskog predvorja, osim ako se skupina u međuvremenu promijenila: netko je otišao, odsutan je ili se pridružio. Tada ponovno biraju tim.
Ako tvoj tim nije pobijedio, Zaustavi zaustavlja to odbrojavanje da možeš pročitati rezultat; gumb te zatim vodi dalje kad budeš spreman.

## Uspon heroja

Uspon heroja iz reda je uspon po kartama iz GW1, njihovim redom: Elite
Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy
Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber,
(The Vault,) zatim Hall of Heroes. Unutra su samo dosad izgrađene karte,
pa danas ima devet rundi: The Hollow Deep (Uništenje), Blackwater Ford (Uništenje sa svećenikom), Barrow Field (Uništenje sa svećenikom), Cinder Sanctum (Utrka za relikvijom, umjesto Unholy
Temples), Mosslit Cairns (Zauzimanje točaka, umjesto Forgotten Shrines),
The Brazen Causeway (Uništenje sa svećenikom), Threefold Keep (Kralj brda), The Warden's Gallery (Zauzimanje točaka, umjesto Antechamber), zatim Hall of Heroes. Dok tražiš tim, ikona reda u gornjoj traci kaže gdje si, \`Uspon heroja · runda 2\`, a prozor Sobe prikazuje kartu te runde.
Uvijek susrećeš tim u istoj rundi, a čekaš ga koliko god
treba: botovi ne popunjavaju. Jedina iznimka: od runde 2 nadalje tim
sam u svojoj rundi 60 sekundi može preskočiti naprijed. Susreće tim koji čeka u
bilo kojoj kasnijoj rundi prije Hall of Heroes, oba igraju kartu kasnijeg tima, a
pobjednik nastavlja odatle. Runda na karti napravljenoj za tri
tima čeka tri; dva tima koja su čekala treći 30 sekundi
igraju međusobno, kao i dva čiji se treći nikad ne pojavi u
sobi. Pobijedi i tvoja se grupa sama penje na sljedeću kartu nakon 20
sekundi; pobijedi u Hall of Heroes i ostaješ ga braniti. Izgubi ili napusti meč prije kraja i tvoj sljedeći Uspon
počinje opet od runde 1; isto vrijedi za napuštanje reda ili grupe. Meč
izgubljen zato što je domaćin otišao zadržava tvoju rundu.

Hall of Heroes za svaki meč izvlači jedan od tri načina: Kralj brda, Utrka za relikvijom ili Zauzimanje točaka, za dva ili tri tima. S dva tima treća baza ostaje zatvorena, a s njom i točke za zauzimanje na njezinim dvjema galerijama. Meč u Hall of Heroes traje 11 minuta i pobjeđuje najviše bodova; Zauzimanje točaka završava i ranije pri vodstvu od 20. Smrt ne stoji morala. Mrtvi se zajedno vraćaju u svoju bazu svake pune minute sata meča, pa zbrisani tim nije poražen, ali tim čiji su svi igrači otišli ispada. U Kralju brda tim koji drži oltar nastavlja bodovati i nakon što mu sablast umre, dok ga drugi tim ne zauzme, a njegovi se mrtvi vraćaju na oltar. Izjednačenje ide timu koji je zadnji bodovao, a u Zauzimanju točaka timu s najnovijim ubojstvom.

**Trezor.** Hall of Heroes otvara se samo svakih 12 minuta po UTC satu, u :00, :12, :24, :36 i :48. Do tada tvoja grupa čeka u Trezoru: ikona reda prikazuje vrijeme do sljedećeg otvaranja i tko drži Hall of Heroes. Pri svakom otvaranju držač se susreće s najviše dva izazivača, a ako ga nitko ne drži, susreću se najviše tri izazivača. Sudjeluju samo grupe koje su čekale prije otvaranja, a sve izvan tih mjesta čekaju sljedeće. Držač bez protivnika zadržava Hall of Heroes i čeka, bez računanja pobjede, a čeka i usamljeni izazivač. Kad grupa osvoji Hall of Heroes, svaka otvorena igra kaže tko ga sad drži: njezin vođa ili oznaka ceha kad je dijeli više od pola grupe.

Svaki uspon počinje s **Elite Zaishen Battle**, bez reda: tvoja grupa protiv šest Zaishena koje igraju botovi (2 Monka, Elementalist i 3 druga). Bori se u svečanoj areni (8v8, 5400x2400): stepenaste tribine na sjeveru i jugu, kipovi na postoljima na udubljenom tlu i podzemlje ispod svake tribine, čiju rešetku otvara poluga na suprotnoj tribini. Sat kreće kad netko od vas prijeđe početnu crtu u sredini arene ili kad prvi Zaishen umre, što god bude prije. Ubij svih šest za manje od 30 sekundi i grupa počinje uspon s +10% morala; ispod 60, +8%; ispod 80, +6%; ispod 100, +4%; ispod 120, +2%; sporije, ništa. Pobijedi i tvoja grupa sama ulazi u red za svoju prvu kartu. Zbrisani ste ili je Zaishen još živ kad istekne ograničenje od 8 minuta, i uspon je gotov.

Svaka pobjeda u usponu donosi **slavu**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 za prvih trinaest, zatim po 40, najviše 300 dnevno (dan se mijenja u 15:00 UTC). Elite Zaishen Battle ne donosi slavu. Tvoja ukupna slava određuje tvoj **herojski čin**, od 1 pri 25 slave do 15 pri 100.000, prikazan kao ★ i broj pokraj tvog imena. Opcije > igrač prikazuje oboje. Oboje se čuva na tvom uređaju.

Tvoj se moral prenosi kroz uspon: kazna smrti ili pojačanje s kojim završiš
dobivenu kartu ono je s čime počinješ sljedeću, od −60% do +10%.
Uspon koji završi ili igrač koji uđe usred uspona počinje na 0. Tvoja ga
kartica pamti, dok je ne zatvoriš.

Tim bira jednom, u Timskoj sobi svoje prve karte, i zadržava svoj
timski sastav i mjesta do kraja uspona: nakon pobjede ponovno ulazi u
red bez glasanja i uzimanja. Tko ode usred uspona oslobađa svoje
mjesto, ali ne i njegov sastav. Pridošlica u grupu između karata dobiva
uzimanje samo praznih mjesta (**Slobodno: sastav Redovnik**) i igra sastav tog
mjesta; prazno mjesto koje nitko ne uzme pripada botu. Poraz počinje
iznova: sljedeći uspon opet glasa. Isto vrijedi za slijeđenje domaćina u drugu
grupu, čiji domaćin ne može jamčiti za stari uspon. Rundu pamti
domaćin tvoje grupe, i to samo dok ne zatvoriš karticu. Soba Uspona
heroja u koju se uđe kôdom igra kartu runde 1.

Grupa manja od 8 ulazi u red s botovima na praznim mjestima, koristeći svoj timski sastav, ali strana uvijek ima barem jednog čovjeka i tim samih botova nikad nije protivnik. Ako zadnji čovjek neke strane napusti meč, ta strana predaje i njezin uspon završava.

**Barrow Field** (8v8, 5400x2600) je arena Uspona, a može je odabrati i Igra s domaćinom: Uništenje sa svećenikom
na vrištini punoj grobnih humaka u sumrak, svećenik diže svoje mrtve svake 2 minute.
Popni se na humak za višu poziciju ili prođi prolazom humaka ispod njega kad poluga na
dalekom humku otvori njegova vrata. Nosi svoju zastavu
na **Olujni svjetionik** u sredini i on svake 2,5 sekunde udara jednog nasumičnog neprijatelja u
dosegu s 50 štete od munje, dok drugi tim ne
postavi svoju zastavu tamo. Svaki udarac je munja od svjetionika do onoga koga je pogodila,
vidljiva obama timovima.

Tri arene Uspona može odabrati i Igra s domaćinom: **The Hollow Deep** (8v8 Uništenje, 6200x2400, u mračnoj špilji: prijeđi viseći most preko ponora, popni se preko srednje izbočine ili prođi podzemnim hodnikom ispod nje kad poluga na stjenovitoj polici otvori njegova vrata),
**Blackwater Ford** (8v8, 5200x2800, Uništenje sa
svećenikom na tamnom riječnom gazu: prelazi se gazeći plitki gaz, slomljenim mostom na stupovima iznad mlina
ili kroz propust ispod mosta kad poluga na mlinu otvori njegovu rešetku; svećenik diže
svoje mrtve svake 2 minute) i
**Mosslit Cairns** (8v8, 5400x3000, Zauzimanje točaka na pet brežuljaka s kamenim gomilama koje u sumrak svijetle od mahovine: na gomilu se penje njezinim stepenicama, drži se velika gomila u sredini ili se ide tunelom od korijenja ispod južnih brežuljaka kad poluga na sjevernoj gomili otvori njegova vrata; zidovi od korijenja mogu se razbiti). Četvrta je **The Brazen Causeway** (8v8, 5600x2800, Uništenje sa svećenikom na uzdignutom kamenom nasipu iznad močvare u sumrak: maršira se nasipom kad poluga u dalekoj ulaznoj kuli otvori njegova brončana vrata, prelazi se močvara do stepenica na njegovoj sredini ili se provlači kroz propust ispod njega; svećenik diže svoje mrtve svake 2 minute).

Karta može imati **vrata**: zidove koji zaustavljaju tijela, hice i pogled dok su
zatvoreni. Stani na ploču vrata da ih otvoriš. Zatvaraju se kad
na ploči nitko ne ostane, gurajući svakoga na vratima na bližu
stranu i zaustavljajući hice koji još prolaze kroz njih, a ne mogu se
ponovno otvoriti pola sekunde. Ploča u boji tima odgovara samo tom
timu. Botovi stoje na ploči svog tima kad nijedan neprijatelj nije blizu.

## Tri tima

U meču s tri tima treći tim crta se limun-zeleno, pokraj plave
tvoje strane i crvene druge, i nosi ◆ ispred svojih oznaka s imenom,
redaka rezultata i tablice na kraju meča, pa se nikad ne razlikuje samo po boji.
Semafor navodi prvo tvoj tim, zatim ostale redom, a tablice na kraju meča stavljaju tvoj
tim prvi, zatim pobjednika.

## Zapisi mečeva

Svaki meč odigran do kraja, u bilo kojem načinu i s botovima,
njegov domaćin objavljuje kao javni zapis meča na Nostr relejima
koje igra koristi. Svatko ga može pročitati i nema isključivanja. Zapis
sadrži način, kartu, kada je meč završio i koliko je trajao, tko je
pobijedio i zašto te ime u igri, oznaku ceha i sastav svakog igrača (njegov
GW1 kôd predloška: profesije, atributi i traka vještina, bez
opreme), s botovima označenima kao botovi. Javni igrački ključ svakog čovjeka
također je u njemu i crta njegov pečat, štit pokraj imena; pečat
je samo ključ koji je domaćin meča prijavio. Tvoje ime u igri i ključ
nalaze se u svakom zapisu meča koji igraš, pa svatko može povezati te mečeve
međusobno. Ništa drugo što bi te moglo identificirati nije: ni adresa, ni
ID peera, ni soba. Meč koji završi jer je domaćin otišao ili jer su svi
otišli ne objavljuje se. Zapise prijavljuje domaćin, pa domaćin može
jedan pogriješiti; ništa ih ne provjerava u odnosu na meč.

Vidi ih na stranici **Mečevi**, ispod Uređivača timova: 50 najnovijih iz zadnjih 7 dana,
najnoviji prvi, a novi se pojavljuju kako se igraju. Redak je jedan
red: ljudi koji su igrali, svaki kao svoj pečat i ikona primarne profesije,
bez imena i bez botova. Pobjednici dolaze prvi, podcrtani, zatim razdjelnik
i poraženi, prigušeni; kod neriješenog svaki se tim prikazuje redom. Strana
s više igrača nego što stane završava s **+N** za ostale: jedan po strani
na mobitelu, više kako se redak širi, do osam. Zatim karta, trajanje i kada; na mobitelu
trajanje ostaje za otvoreni redak, a kada se skraćuje na 5 min ili 2 h. Svaki je redak označen s **prijavio domaćin**. Klikni jedan da
vidiš timove, po jedna kartica za svaki, pobjednikov prvi: kartica tima. **Kloniraj** kopira tim iz
završenog meča u tvoje timske sastave, sastav svakog igrača pod
njegovim imenom, i otvara ga. Na strani 1v1 Kloniraj sprema sastav igrača kao novog lika i otvara njega, jer timski sastav ima 2, 4 ili 8.

Svaki redak počinje ikonom svog načina, a ikona i lijevi rub
retka u boji su načina: narančasto Nasumično, plavo Timski, zlatno Uspon,
ljubičasto GvG, zeleno Domaćin. Iznad popisa oznake ga filtriraju po **Vrsti**
(Nasumično, Timski, Uspon, GvG, Domaćin) i **Veličini** (1v1, 2v2, 4v4, 8v8):
pritisni bilo koliko njih, a meč se prikazuje ako odgovara jednoj pritisnutoj vrsti i jednoj
pritisnutoj veličini; skupina bez pritisnutih pušta sve. Veličina je
najveći tim, s botovima, pa Igra s domaćinom 3v2 ne odgovara nijednoj veličini.
Oznake ostaju kako si ih ostavio dok se stranica ponovno ne učita.

**Moji mečevi**, iza oznaka, umjesto toga prikazuje tvoje vlastite
mečeve: zadnjih 50 koje je ovaj preglednik sačuvao za tvoj trenutni
ključ igrača, najnovije prvo, bilo koje starosti, objavljene ili ne, i
Elite Zaishen Battle. Vrsta i Veličina i dalje ih filtriraju, a tvoj tim
je označen s **Ti**. Otvori jedan za tri kartice: **Buildovi**, njegovi
timovi s Kloniraj kao gore; **Statistika**, tablica bodova koju je
pokazala njegova završna ploča; i **Dijagram**, njegovi grafikoni.
Čuvaju se samo u ovom pregledniku.

**Gledaj**, pokraj tih kartica, ponovno pušta meč, sa strane tvog lika.
Pritisni **Pauza** ili razmaknicu za zaustavljanje i nastavak, i odaberi
brzinu: 0.5x, 1x, 2x ili 4x. Klikni vremensku crtu ili povuci po njoj za
skok na bilo koji trenutak; svaka oznaka na njoj je smrt, a one tvog
tima su u njegovoj boji. Skok natrag u dugom meču može potrajati. Tab
prati sljedećeg igrača. Na kraju ga **Gledaj ponovno** pokreće
ispočetka, a **Natrag na mečeve** izlazi; izbornik ☰ izlazi u bilo kojem
trenutku. Ovaj preglednik čuva reprize tvojih zadnjih 50 mečeva. Meč bez
reprize ne prikazuje **Gledaj**: izašao si prije kraja ili njegove
reprize više nema. Repriza radi samo na verziji igre na kojoj je
snimljena, pa nakon ažuriranja meč umjesto toga navodi koju verziju
treba. Plaštevi i kozmetika se ne snimaju.

Iznad filtara traka **Dvorana junaka** prikazuje zadnjih 20 nizova, od najnovijeg: držatelja (oznaka ceha ili ime vođe), ljude iz pobjedničkog tima, kada je završila najnovija pobjeda i, od dvije pobjede, koliko ih je zaredom. Niz je neprekinuti slijed pobjeda u Dvorani jednog držatelja. Traka čita zapise s ove stranice, zanemaruje filtre i skrivena je kada nijedan od njih nije pobjeda u Dvorani. Kao i svaki zapis, to je ono što je prijavio domaćin svakog meča, i ništa to ne provjerava.

## Rangirani

Meč iz reda bez botova je rangiran: vidi [Rangiranje](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-BtR6mpmI.js.map