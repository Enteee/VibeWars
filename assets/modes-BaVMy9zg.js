var e=`# Spiltilstande

Hver bane spiller én spiltilstand. Spiltilstandene er punkterne i skinnen til venstre på
hovedskærmen. Ingen vælger en banes spiltilstand, men det punkt i
skinnen, du er vært fra, vælger de spiltilstande, dens lobbys baner
spiller: ![Holdarena](../../../apps/web/public/icons/mode/team-arena.svg) **Holdarena** Udslettelse, Drabstælling og Præsteudslettelse,
![Heltenes opstigning](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Heltenes opstigning** Relikvieløb, Kongen af bakken og Erobring, og
![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Laugskampen. ![Værtsspil](../../../apps/web/public/icons/mode/hosted-game.svg) **Værtsspil** tilbyder alle baner. En ![Tilfældig arena](../../../apps/web/public/icons/mode/random-arena.svg) **Tilfældig
arena** vælger en bane for dig, og dermed spiltilstanden, men aldrig en
Laugskamp, et Relikvieløb, Kongen af bakken eller Erobring. Holdarena
trækker en af sine baner til hver kamp, Heltenes opstigning starter på
sin første bane, og kun et Værtsspil lader værten vælge, i listen Bane over holdene.
Ingen anden spiltilstands skærm siger, hvilken bane der står for tur: kampen
viser den, mens den indlæses.

To spillere bag strenge netværk kan ikke sættes sammen i en kø, så køen tæller kun de spillere, du kan sættes sammen med, og siger det. Et relay under **Valg → Relay (TURN)** hjælper.

Hver bane er lavet til bestemte holdstørrelser, og en spiltilstand
spiller kun en bane, der er lavet til dens størrelse: en 8v8 bliver aldrig
klemt ind på en arena bygget til 1v1. Skinnens **Holdstørrelse** går kun
gennem de størrelser, den viste spiltilstand spiller.

| Spiltilstand        | Holdstørrelser | Bane                                        |
| ------------------- | -------------- | ------------------------------------------- |
| Tilfældig arena     | 1v1, 2v2, 4v4  | trukket for dig, en lavet til størrelsen    |
| Holdarena           | 2v2, 4v4, 8v8  | trukket til hver kamp, lavet til størrelsen |
| Heltenes opstigning | 8v8            | dens baner i rækkefølge, op til Hallen      |
| GvG                 | 8v8            | Guild Hall Isle                             |
| Værtsspil           | alle           | værten vælger en lavet til størrelsen       |

I en Laugskamp, et Relikvieløb, Kongen af bakken eller Erobring får et
mål uden for skærmen eller under HUD'en en pil med omrids ved
skærmkanten: standen eller en helligdom i ejerens farve, grå hvis ingen
ejer den, alteret i guld. En spillers udfyldte pil tegnes oven på den.

På banen viser hvert mål sin tilstand. Et flag er et banner i sit holds
farve med sit holds form på; en relikvie er en stenurne, hvis ædelsten
lyser i bærerens farve, med det holds form på urnen. En bærer har en
ring i sit holds farve under sig, og et tabt flag eller en tabt relikvie
ligger på siden i en pulserende ring. Standen er grå sten, mens den er
tom; holdt lyser dens fatninger i holderens farve, og en bue rundt om den
fyldes med uret hen mod løftet hvert 2. minut. Alterets top er grå, mens
ingen holder det, og lyser i holderens farve med holderens form på
forsiden. Et holds genopstandelseshelligdom lyser i dets farve og form.
En ring blinker ud fra standen, når dens bue er fyldt, fra alteret, når
dets holder skifter, og fra en helligdom, når den bringer sine døde
tilbage. Har du slået reduceret bevægelse til i dit system, er der intet,
der svajer, ånder eller blinker.

En kamp åbner med hvert hold holdt samlet i sit startområde: du kan gå overalt inden for det og bruge enhver færdighed, så forbered fortryllelser, kampstillinger, ånder eller værn, før portene åbner; det andet hold holdes langt væk i sit eget startområde. Energi og liv regenererer, mens du venter, og bots forbereder sig også. En glitrende væg omkring dit holds startområde viser, hvor langt du kan gå. En linje øverst tæller de spillere, der har indlæst kampen. Når alle har indlæst den, tæller den 10 sekunder ned, og kampen starter, og dens ur med den. Der ventes ikke på en spiller, der ikke har indlæst kampen efter 20 sekunder: nedtællingen starter uden dem, og de kan stadig komme med senere.

## Udslettelse

**Besejr alle fjender.** De døde bliver liggende, indtil en allieret
genopliver dem, og hver død koster moral. Udslet det andet hold for at
vinde. Efter 8 minutter vinder det hold, der har mest moral tilbage.

Canyon, Crossroads og Long Hall spiller den, og to små arenaer på
størrelse med Canyon: **Sandstone Steps** (1v1, 2600x1940), en terrasseret
ørkenby med en nedsænket brøndgård, tage over gaderne og en underføring
under dem, spærret af et håndtag; og **Frozen Crossing** (2v2, 2600x1940),
en frossen flod mellem to hævede bredder, som krydses på trædesten eller
ad en stammebro, hvis midterste planke hæves med et håndtag. Til de større
hold: **Ashen Courtyard** (4v4, 5120x3840), en brændt, indmuret gård med
vægtergange og tårne foroven og en nedsænket brøndgård forneden, hvis
faldgitter i porthuset betjenes fra murene; og **Moss Vale** (8v8,
5000x2600), en terrasseret dal skåret i to af et dybt mølleløb, som kun
kan krydses ved vindebroen, ved møllen og ad underføringen under den.
**Canthan Terraces** (1v1, 2400x2100) er lille, men stejl: rismarker, der
trapper op ad en skråning til en ruineret pagode, med en oversvømmet
kulvert nedenunder, som et slusehåndtag åbner som en tredje vej til midten.
**Sunken Bastion** (2v2, 2700x1900) er lille, men høj: en
halvt oversvømmet fæstning, hvis voldgrav deler borggården; den krydses ad
en vindebro, der betjenes med et håndtag på hver bred, ad skyttegangen
langs den nordlige ringmur eller gennem den oversvømmede kælder nedenunder.
Og til de større hold: **Shiverpeak Pass** (4v4, 5100x3450),
et snedækket bjergpas delt af en kløft, som krydses ad en rebbro mellem
to klippehylder, der trækkes med et håndtag på hver hylde, gennem en hule
under den eller rundt om dens spids, når isvæggen dér er slået i stykker;
og **Elonian Plateau** (8v8, 5520x3360), et
ørkenplateau med fire mesaer rundt om et udtørret kløftleje: tidsstyrede
elevatorer kører op på tre af dem, en naturlig bue forbinder de to nordlige,
og en gang løber under midterkammen med en port, som et håndtag oppe på
kammen åbner.

## Drabstælling

**Flest drab på 3 minutter.** De døde vender tilbage ved deres
startområde efter 8 sekunder, og at dø koster ingen moral. Det første
hold med 15 drab vinder med det samme. Når tiden er gået, vinder flest
drab; lige mange drab går til sudden death: intet ur, og næste drab
vinder.

Ember Pits spiller den: lavastrømme med stenbroer over, en lavatunnel, en
løftebane med håndtag op ad en basaltsøjle og dampventiler, til alle holdstørrelser.

## Præsteudslettelse

**Besejr alle fjender og deres præst.** Hvert hold har en Præst på en
helligdom bag sit startområde. Den bevæger sig aldrig og angriber aldrig,
men helbreder alle ved siden af sig, også fjender. Hvert 2. minut får et
hold, hvis præst lever, sine døde tilbage på helligdommen med fuldt liv
og fuld energi. Dræb præsten først, så bliver det andet hold liggende.

Et hold taber, når alle dets spillere og dets præst er døde. Efter 12
minutter vinder mest moral.

Jungle Ruins (2v2 til 8v8, 5400x2800) spiller den: tilgroede
tempelruiner, delt af en flod gennem junglen. Vad over ved et vadested,
gå over en bro af træstammer, klatr op ad trappepyramiden i midten, eller
tag den skjulte gang under den, når et håndtag i en gård har åbnet dens
døre; lianvægge kan hugges ned.

## Laugskamp

**Dræb fjendens Laugsherre**, 8 mod 8. Hver base ligger bag en mur med to
porte; Laugsherren står bagerst i sit herrekammer og skyder med bue på
enhver fjende, den ser. Vagter holder hver base: Riddere og en Livvagt
ved herren, en Bueskytte bagerst i herrekammeret, en Fodsoldat og en
Bueskytte ved hver port. De kæmper mod fjender nær deres post og går
tilbage til den. Mens Livvagten lever, tager dens herre 20 % mindre
skade, så dræb den først. Hvert 2. minut bringer hvert holds helligdom
dets døde tilbage.

Hvert hold har et **flag** i sin base, og **flagstanden** står i midten.
Vælg dit flag som mål, og tryk på **Mellemrum** for at tage det op; bær
det hen til standen, vælg standen som mål, og tryk på **Mellemrum** for
at plante det. En bærer går en fjerdedel langsommere og kan ikke angribe
eller bruge angrebsevner. Den går gennem sit eget hold, men en fjende
spærrer stadig vejen. Den taber flaget, når den dør, skifter våben eller
trykker på **Slip flag** over sin livbjælke, og flaget bliver liggende,
hvor det faldt, indtil nogen når det. Dit hold tager det op derfra. En
fjende, der når det, sender det hjem. Planter du dit på
standen, sendes en fjendes flag dér hjem. For hvert 2. minut dit flag
holder standen, får dit hold 10 % moral.

Det hold, hvis Laugsherre dør, taber med det samme, og det samme gør et
hold, hvis spillere alle er døde på laveste moral. Efter 28 minutter
vinder det hold, der gjorde mest skade på fjendens Laugsherre; står det
lige dér, er det et nederlag for begge, for der findes ingen uafgjorte.

Resultattavlen viser hver Laugsherres liv, din først, og
uret. Under den nævner en linje den, der bærer et flag. Et
løft dukker op som "Moralløft! +10%" eller "Fjendens moralløft". På
kompasset markerer ♛ hver Laugsherre, ⚑ hvert flag og ◎ standen.

Guild Hall Isle (8v8, 6000x2600) spiller den: en ø i havet. Hver Guild Lord står oven på en hal bag en ringmur; vejen ud går gennem porthuset, over muren eller langs en mole. En portdør åbnes med et håndtag på fjendens mur. Flagstanden står på en forhøjning i midten.

## Relikvieløb

**Bær din relikvie til alteret.** Hvert hold har en **relikvie** i sin
base, og **alteret** står i midten, samme løb fra begge baser, ad en
nordlig eller en sydlig rute; alteret vises på kompasset som ◆.
Vælg din relikvie som mål, og tryk på **Mellemrum** for at tage den op.
Bær den op på alteret, så scorer du et point med det samme, og relikvien
vender tilbage til din base. Hvert point annonceres med en fanfare, der
stiger for jeres og falder for deres. En bærer går en fjerdedel
langsommere og kan ikke angribe eller bruge angrebsevner. Den går gennem
sit eget hold, men en fjende spærrer stadig vejen. Den taber relikvien,
når den dør eller trykker på **Slip relikvie** over sin livbjælke, og
relikvien bliver liggende, hvor den faldt, indtil nogen når den. Dit
hold tager den op derfra. En fjende, der når den,
sender den hjem. En fjendes relikvie i dens base er ikke din at røre.

De døde bliver liggende, indtil en allieret genopliver dem, og hver død
koster moral. Udslet det andet hold for at vinde med det samme. Efter 8
minutter vinder holdet med flest point; lige mange point er uafgjort.
Drab giver ingen point.

Resultattavlen viser pointene, jeres først, og uret. Under den siger en
linje for hver relikvie, hvor den er: \`✦ Navn\` hos bæreren, \`✦ tabt\` på
jorden eller \`✦ i basen\`.

Bots løber også med relikvien: den, der er nærmest din relikvie, henter
den, medmindre du selv er ved at samle den op. En bot uden for kampen går
først; når alle er i kamp, forlader den nærmeste kampen for relikvien,
så et dødvande ved alteret aldrig stopper pointene. En healer eller en
hårdt såret bot går kun, når ingen andre kan, og aldrig fra en kamp. Den,
der er nærmest en tabt fjenderelikvie, sender den hjem, og resten venter
ved alteret. En bot, der bærer din relikvie, går direkte til alteret med
den; de andre forlader kun relikvien for at kæmpe mod en fjende, der
kommer inden for besværgelsesrækkevidde.

Broken Tower spiller den (4v4 og 8v8, 5400x2800): et væltet tårn på en bakke i højlandet. Gå op ad murbrokkernes terrasser ad deres trapper til alteret på stubben, eller tag kælderen under bakken, når et håndtag på terrassen åbner dens døre; murbrokvægge kan slås i stykker. Ved siden af hver murbrokvæg åbner et faldgitter sig, mens nogen står på dets trykplade.

### Cinder Sanctum

Heltenes opstigning spiller her Relikvieløb omvendt. Hver base rummer sit
holds relikvie og sin Spøgelseshelt, og der er intet alter. **Tag
fjendens relikvie fra deres base, og bring den til din egen
Spøgelseshelt** for et point. Spøgelset skal være i live, og det bliver
ved sin post. Du kan ikke bære din egen relikvie: samler du den op, hvor
den faldt, sendes den hjem. Et hold, der er **3 point foran, vinder med
det samme**. Efter 8 minutter vinder flest point, og står det lige, går
sejren til det hold, der scorede sidst. Hver base genopliver sine døde,
og sit spøgelse, hvert 2. minut. Bots går samlet efter fjendens relikvie
og bringer den hjem.

Cinder Sanctum (8v8, 5600x2800) spiller det: et tempel på en vulkans skråning mellem to lavafloder. Gå over en bro eller dæmningen til helligdommen på dens forgård; et håndtag på forgården åbner den skjulte gang under helligdommen, og askevægge kan slås i stykker. Lava brænder.

## Kongen af bakken

**Før din Spøgelseshelt op på alteret, og hold det.** Hvert hold har en
**Spøgelseshelt** i sin base, et spøgelse, der kæmper med økse, og som
ingen spiller. **Alteret** står i midten, samme gåtur fra begge baser.
På **Threefold Keep** kæmper tre hold (to, når intet tredje er ledigt) om
det på tårnet i en indmuret borg. Højst 12 point
pr. hold, og står alle fjender på -60 % moral, vinder du med det samme.
**Heltenes Hal** (8v8, 5000x4400), den bane, der afslutter Heltenes
opstigning, er en gylden hal for tre hold: alteret står på en forhøjning
med søjler og seks trapper, på en sokkel med et galleri ud mellem hvert
par baser, og en krypt løber under gulvet fra hver base op i soklen.
Kryptdørene starter lukket, og ethvert holds håndtag åbner alle tre. Vælg dit spøgelse som
mål med et **højreklik**, og tryk på **Mellemrum** for at bede det følge
dig: det går med dig og kæmper mod det, du kæmper mod. Tryk på Mellemrum
på det igen, så bliver det stående, hvor det står, og kæmper mod enhver
fjende, der kommer nær. Dør du eller går, bliver det stående. Med dit
spøgelse som mål siger dets ramme, hvem det følger, eller at det bliver.
En besked siger, hvem din Spøgelseshelt følger, hver gang det ændrer sig,
og navnet over dets hoved viser dets leder.

Dit spøgelse har 640 liv og svinger sin økse med **Cyclone Axe**,
**Disrupting Chop** og **Swift Chop**, uanset om det følger eller bliver.
Det er stærkere, jo højere oppe i Opstigningen du er: niveau 24 på
Threefold Keep, 28 i Heltenes Hal. **Dræb det andet holds spøgelse**, og
hvert medlem af dit hold får et **moralløft på +10 %**, som først
udsletter en dødsstraf og aldrig går over +10 %. Dræb det igen, når det
er genopstået, så får du det igen.

Før det op på eller forbi alteret, så træder det op på alteret og
holder sig der. Der kæmper det mod enhver fjende ved siden af sig, men
træder aldrig ned efter en. Et spøgelse på alteret gør selv krav på det:
5 sekunder stående stille, mens dets kastebjælke fyldes, uden at kæmpe
mod nogen. En afbrydelse eller at blive væltet afbryder kravet, og det
starter igen, så snart det kan. Det kan kun gøre krav på alteret, mens
ingen holder det, eller mens holderens spøgelse er dødt. Når kravet er
fuldført, er alteret dit holds.

Det hold, der holder alteret, scorer et point for hvert 30. sekund, det
beholder det, også mens dets eget spøgelse er dødt, indtil et andet hold
gør krav på det. Hvert point annonceres, ligesom en scoret relikvie. Et
dødt spøgelse genopstår i sin base 2 minutter senere og bliver stående,
her og i et Relikvieløb. I Erobring genopstår det med basens næste bølge.
På en bane med præster genopstår det i stedet med præstens næste bølge,
men kun mens dets holds præst lever. På alle andre baner forbliver et
dødt spøgelse dødt, og dets +10 % kan kun fås én gang. Det er ingen
spiller: dets død koster ingen moral, og det tæller ikke med i en
udslettelse.

De døde bliver liggende, indtil en allieret genopliver dem, og hver død
koster moral. Udslet det andet hold for at vinde med det samme. Efter 8
minutter vinder holdet med flest point; lige mange point er uafgjort.
Drab giver ingen point.

Resultattavlen viser pointene, jeres først, og uret.

Bots går også efter alteret: mens dit hold ikke holder det, tager den,
der er nærmest din Spøgelseshelt, sig af det, medmindre du selv er ved at
gøre det; en healer eller en hårdt såret bot går kun, når ingen andre
kan. Den fører spøgelset op på alteret og beder det blive der, og resten
venter ved alteret. En bot, der fører spøgelset, stopper ikke for at
kæmpe på vejen; de andre forlader kun alteret for at kæmpe mod en fjende,
der kommer inden for besværgelsesrækkevidde. Mens dit hold ikke holder
alteret, dræber hver bot først det andet holds Spøgelseshelt, så snart
den står på alteret inden for deres rækkevidde: den er den ene fjende,
der forhindrer dit spøgelse i at gøre krav på det.

Threefold Keep (4v4 og 8v8, 5000x4400) spiller den: en borg på en bakke i højlandet, for tre hold. Gå op på murgangen ad trappen ved din port og kryds en dæmning til bakken, og klatr så op til alteret på tårnet. Et håndtag i hver gård åbner alle tre porte, portgangene under muren.

## Erobring

**Hold helligdommene.** Banen har fem **helligdomme**: én ved hver base og
tre imellem, den midterste ude i det åbne. Stå på en helligdom for at
erobre den. Hver fra dit hold på den er et **pip**, din Spøgelseshelt
fire; kæledyr, undersåtter og ånder tæller ikke. Med fire pips er en
neutral helligdom din på 8 sekunder, med to på 16, alene på 32; flere end
fire går ikke hurtigere. Fjender på den ophæver dine pips én for én: tre
af jer mod to af dem tager den med ét pip, på 32 sekunder, otte mod to med
fire, og lige mange pips holder den stille. Med tre hold flytter det
stærkeste den med sine pips minus begge de andres tilsammen; er de to
andre flere, erobrer ingen, og en helligdom, som nogen ejer, drænes kun
tilbage til neutral. En helligdom, som et andet hold ejer, drænes først
til neutral og fyldes derefter for dig, så det tager dobbelt så lang tid
at tage den. Går du væk, bliver fremskridtet stående, hvor det var; en
helligdom, du ejer, forbliver din, indtil en fjende tager den.
Helligdommene vises på kompasset som □ i ejerens farve, blinkende i
erobrerens, mens en bliver taget. Uden for skærmen peger en pil ved kanten
på hver, med ejerens mærke og hvor langt den er taget.

Hvert 30. sekund scorer hver helligdom, dit hold ejer, et point, og en
besked og en lyd annoncerer, hvad hver side scorede. For hvert 60.
sekund på kampuret genopstår dit holds døde ved din bases helligdom med
fuldt liv og fuld energi, også hvis en fjende står der, medmindre deres
moral er på bunden. Hver død
koster moral, og et spøgelse genopstår med samme bølge, på sin egen plads.
Kom **20 point foran** alle andre hold for at vinde med det samme. En
udslettelse afslutter ikke kampen, men et hold, hvis spillere alle er
gået, er ude. Efter 8 minutter vinder holdet med flest point; ved lige
mange point det, der holder flest helligdomme, derefter det hold, der
sidst var alene i front, og hvis intet nogensinde var det, er det
uafgjort. Drab giver ingen point.

Hver helligdom er en stensokkel, der bærer et krystalkar, i en ring på
jorden, der viser, hvor det tæller at stå. En helligdom, ingen ejer, er
uoplyst grå i en svag stenring. Mens et hold tager den, fyldes karret
nedefra i holdets farve, en lysstråle stiger op fra det, og en bue rundt
om ringen viser, hvor langt den er; en tømning tømmer det på samme måde.
Når holdene på den ophæver hinanden, står alt stille: karrets kant og
ringen bliver til striber i deres farver under et ✕. En ejet helligdom
gløder i ejerens farve, ånder langsomt, med et blødt skær inden i
ringen, og blusser op, når den skifter hænder. Farve er aldrig det
eneste tegn: dit holds mærke er ●, fjendens ▲ og et tredje holds ◆, på
forsiden af en helligdom, holdet ejer, og over en, det er ved at tage.
Resultattavlen viser pointene, jeres først, og uret.

Bots spreder sig ud over de helligdomme, dit hold ikke ejer endnu, og står
på dem, indtil de er taget. En fjende inden for besværgelsesrækkevidde
trækker dem ikke væk: de træder op på en helligdom inden for rækkevidde og
kæmper derfra.

Scarred Earth (4v4 og 8v8, 5400x2800) spiller den: en kraterfyldt slagmark i skumringen. Helligdommene står på ødelagte belejringstårne, den midterste på det store tårns dæk, hver ved siden af et krater; håndtag på tårnene åbner to skyttegrave under marken, og ødelagte palisader kan slås ned.

I Heltenes opstigning spiller The Warden's Gallery (8v8, 5200x2500) den: et solbeskinnet skulpturgalleri under ovenlysvinduer. Den midterste helligdom står på toppen af den store sokkel, og hvert hold har tre nær sin forhal, én på en sokkel; håndtag på den store sokkel åbner to krypter under gulvet, og væltede statuer kan slås ned.

## Holdlobby

En lobby med en vært starter ikke kampen, når alle er klar. Den åbner
først Holdlobbyen, hvor hver side sammen vælger ét Holdbuild og derefter
fordeler dets figurer. I Heltenes opstigning og GvG er en side lige så
stor som spiltilstandens hold (8), hvilket sidebjælkens **Holdstørrelse**
viser, låst. I Holdarena vælger gruppelederen 2v2, 4v4 eller 8v8 med dens
pile, mens gruppen ikke står i kø, og resten af gruppen ser den låst. Den
starter på den størrelse, lederen sidst valgte i Holdarena, først 4v4. En
gruppe vælger aldrig en størrelse mindre end sit antal spillere, og en
gruppe med lige så mange spillere som sin størrelse tager ikke flere ind
("Gruppen er fuld."). To grupper mødes kun nogensinde ved samme størrelse,
og vinduet bag køikonet i topbjælken nævner den: "Holdarena 2v2". I et
Værtsspil sætter værten holdstørrelsen med dens pile, 1v1 til 8v8, før
Holdlobbyen, og begge sider spiller præcis så mange; Holdlobbyen viser
ingen Holdstørrelse. En gæst ser værtens, låst. Værtens baneliste, over holdene, viser
kun baner lavet til den størrelse, og en størrelse, banen ikke passer
til, flytter lobbyen til den første bane, der gør. Den går aldrig under
en sides antal spillere, og en side, der har lige så mange spillere som
holdstørrelsen, tager ikke flere ind. En 1v1 viser alle dine figurer,
holdmedlemmer mærket med deres hold, din aktive markeret: klik på en for at
spille den. **Forlad** på dit hold tager dig af det
uden at forlade lobbyen.
En gruppe på Holdarena, Heltenes opstigning eller GvG ([Vær vært for
eller deltag i en kamp](getting-started.md#vær-vært-for-eller-deltag-i-en-kamp))
får en Holdlobby kun med sin egen side, lige så stor som spiltilstandens
hold (Holdarenas valgte størrelse, 8 for de andre), uanset hvor mange der
er i gruppen, i det øjeblik dens vært åbner spiltilstanden; bots spiller
de pladser, ingen tager, og gruppen stilles i kø, når den er færdig.
Skinnen bliver ved siden af den, med Holdstørrelsen: enhver anden post
på den forlader Holdlobbyen og åbner den post.
Mens den står i kø, kan du kigge på de andre spiltilstande: gruppen
beholder sin spiltilstand og størrelse, indtil den forlader køen. I
Holdarena og GvG spiller en gruppe, der har ventet 30 s, opvarmninger mod
bots, stadig i køen, indtil et hold er fundet
([opvarmninger](getting-started.md#vær-vært-for-eller-deltag-i-en-kamp)).
Når alle i gruppen har forladt en opvarmning, slutter den, og ingen ny starter
af sig selv: værten trykker på **Start opvarmning nu** for at spille en til.
Hvert trin slutter, så snart alle i Holdlobbyen er klar, uanset hvor
lang tid det tager: der er intet ur. At stemme og at tage en plads markerer dig som klar.

![Holdarena: pilene for holdstørrelse nederst på skinnen og din lobbys hold, som du kan slutte dig til](../img/team-arena-1.png)

![Efter Deltag: du er på dit hold som vært, endnu ikke klar](../img/team-arena-2.png)

**Stem.** Alle på en side kan foreslå et Holdbuild af præcis sidens
størrelse, ét forslag hver. Dine Holdbuilds åbnes fra fanen **Dine
Holdbuilds** til højre: søg i dem efter navn, og klik på et for at
foreslå det, eller på dit foreslåede igen for at trække det tilbage.
**Rediger** ved siden af hvert åbner det i Holdeditor, mens du beholder
din plads: Gem eller Tilbage sender dig tilbage til lobbyen, og gemmer du
dit foreslåede build, foreslås det igen, som det er nu. Esc lukker
skuffen. Kun dine Holdbuilds af den størrelse og uden
problemer vises; skuffen siger, hvor mange af andre størrelser den
udelader. Alle kan stemme på et af deres sides forslag, også deres eget,
eller på kortet **Tilfældig**, altid det sidste, også når ingen
har foreslået noget. Efter det viser et **Ikke stemt**-kort, hvem på
din side der ikke har stemt endnu.
Hvert forslag er et kort, der viser dets navn, hvem der foreslog det, hvert medlem med sine våben, med sine
evner, og initialerne på dem, der stemte på det: klik på et kort for at
stemme, eller på et andet for at ændre din stemme; en stemme kan ikke
trækkes tilbage. Intet foreslås for dig: menuen laver og retter kun
Holdbuilds. Et nyt forslag erstatter dit gamle, og stemmerne på det går
tilbage til ingen. Flest stemmer vinder. Ved stemmelighed afgør
kaptajnens stemme: værten på værtens side, den første, der deltog, på den
anden. Ellers vælges et tilfældigt blandt de lige. Vinder kortet
Tilfældig, eller har siden ingen spiller, spiller siden et tilfældigt forudindstillet hold af sin størrelse, af den
slags, Holdeditoren giver dig at starte med; en side på én spiller et
tilfældigt startbuild. En gruppe i kø, hvis holdplan ikke accepteres (en
manglende plads, et ulovligt build), spiller også et tilfældigt
forudindstillet hold og får det at vide, når kampen åbner. Hver side
trækker sit eget, så begge kan spille det samme. Ingen side ser den
andens forslag, stemmer eller valg.

**Tag en plads.** Det valgte builds figurer er pladser, hver af dem
figuren med sine våben over sine evner: klik på en ledig plads for at
tage den, eller på en anden ledig for at flytte, først til mølle, én
hver. Et **Ikke valgt**-kort efter pladserne viser, hvem der endnu ikke
har en plads. Pladsvalget venter, til alle spillere har en plads, og bots spiller
resten under deres figurs navn. Så starter kampen, eller en gruppe i kø
stiller sig i køen.

Den, der forlader Holdlobbyen undervejs, overlader sin figur til en bot,
så siden beholder sin størrelse, og trinnet venter ikke længere på dem.
Den, der mister forbindelsen, ventes på i 30 sekunder og regnes derefter
som gået. Den, der deltager på det tidspunkt, ser kun med.

Efter en holdkamp fra køen stiller vinderne sig selv i kø igen efter 20
sekunder, og taberne (også ved uafgjort) vender tilbage til menuen; en
kodet lobbys kamp sender alle tilbage til lobbyen. En knap under
resultatet springer ventetiden over eller, for vinderne, går uden at
stille sig i kø.
Vindere i Holdarena beholder deres holdbuild og hver spillers plads til den næste kamp, uden holdlobby, medmindre gruppen har ændret sig siden: nogen er gået, er væk eller er kommet til. Så vælger de deres hold igen.
Vandt dit hold ikke, standser Stop nedtællingen, så du kan læse resultatet; knappen tager dig så videre, når du er klar.

## Heltenes opstigning

En Heltenes opstigning fra køen er et løb op ad GW1's baner, i deres
rækkefølge: Elite Zaishen Battle, The Underworld, Fetid River, Burial
Mounds, Unholy Temples, Forgotten Shrines, Golden Gates, The Courtyard,
Antechamber, (The Vault,) og så Heltenes Hal. Kun de baner, der er bygget
indtil videre, er med, så i dag er det ni runder: The Hollow Deep (Udslettelse), Blackwater Ford (Præsteudslettelse), Barrow Field (Præsteudslettelse), Cinder Sanctum (Relikvieløb, i stedet for Unholy
Temples), Mosslit Cairns (Erobring, i stedet for Forgotten Shrines),
The Brazen Causeway (Præsteudslettelse), Threefold Keep (Kongen af bakken), The Warden's Gallery (Erobring, i stedet for Antechamber), og så Heltenes Hal. Mens du leder efter et hold, siger køikonet i topbjælken, hvor du er, \`Heltenes opstigning · runde 2\`, og Lobby-vinduet viser den rundes bane.
Du møder kun et hold i samme runde, og du venter på et så længe, det
tager: ingen bots springer ind. Den ene undtagelse: fra runde 2 og frem
må et hold, der har været alene i sin runde i 60 sekunder, springe frem.
Det møder et hold, der venter i en hvilken som helst senere runde før
Hallen, begge spiller det senere holds bane, og vinderen fortsætter
derfra. En runde på en bane lavet til tre hold venter på tre; to hold,
der har ventet 30 sekunder på et tredje, spiller i stedet mod hinanden,
og det samme gør to, hvis tredje aldrig dukker op i lobbyen. Vind, og
din gruppe stiger selv op til næste bane efter 20 sekunder; vind i
Hallen, og du bliver for at forsvare den. Taber du, eller forlader du en
kamp, før den er slut, starter din næste Opstigning igen i runde 1; det
samme gælder, hvis du forlader køen eller gruppen. En kamp, der tabes,
fordi dens vært gik, beholder din runde.

Hallen trækker en af tre spiltilstande til hver kamp: Kongen af bakken, Relikvieløb eller Erobring, for to eller tre hold. Med to forbliver den tredje base lukket, og med den erobringspunkterne på dens to gallerier. En kamp i Hallen varer 11 minutter, og flest point vinder; Erobring slutter også tidligt ved et forspring på 20. Død koster ingen moral. De døde vender samlet tilbage ved deres base ved hvert hele minut på kampuret, så et udslettet hold er ikke slået, men et hold, hvis spillere alle er gået, er ude. I Kongen af bakken bliver det hold, der holder alteret, ved med at score, efter dets spøgelse dør, indtil et andet hold gør krav på det, og dets døde vender tilbage på alteret. Står det lige, går sejren til det hold, der scorede sidst, eller i Erobring til holdet med det seneste drab.

**Hvælvingen.** Hallen dannes kun hvert 12. minut efter UTC-uret, kl. :00, :12, :24, :36 og :48. Indtil da venter din gruppe i Hvælvingen: køikonet viser tiden til næste åbning, og hvem der holder Hallen. Ved hver åbning møder holderen op til to udfordrere, eller op til tre udfordrere mødes, hvis ingen holder den. Kun grupper, der venter før åbningen, er med, og dem ud over de pladser venter til den næste. En holder uden nogen at kæmpe mod beholder Hallen og venter, uden at en sejr tælles, og en enlig udfordrer venter også. Når en gruppe vinder Hallen, siger hvert åbent spil, hvem der holder den nu: dens leder, eller dens laugsmærke, når mere end halvdelen af gruppen deler ét.

Hvert løb starter med **Elite Zaishen Battle**, uden kø: din gruppe mod seks Zaishen spillet af bots (2 Monks, en Elementalist og 3 andre). Den udkæmpes i en ceremoniel arena (8v8, 5400x2400): terrasserede tribuner mod nord og syd, statuer på sokler på den nedsænkede bane og en hvælving under hver tribune, hvis faldgitter åbnes med et håndtag på den modsatte tribune. Uret starter, når en af jer krydser startlinjen midt i arenaen, eller den første Zaishen dør, hvad der end sker først. Dræb alle seks på under 30 sekunder, så starter gruppen løbet med +10 % moral; under 60, +8 %; under 80, +6 %; under 100, +4 %; under 120, +2 %; langsommere, ingenting. Vind, så stiller din gruppe sig selv i kø til sin første bane. Bliver I udslettet, eller er der stadig en Zaishen i live, når grænsen på 8 minutter nås, er løbet slut.

Hver sejr i et løb giver **berømmelse**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 for de første tretten, derefter 40 hver, højst 300 om dagen (dagen skifter kl. 15:00 UTC). Elite Zaishen Battle giver ingen. Din samlede berømmelse bestemmer din **heltegrad**, fra 1 ved 25 berømmelse til 15 ved 100.000, vist som ★ og et tal ved siden af dit navn. Valg > Spiller viser begge. Begge gemmes på din enhed.

Din moral følger med gennem løbet: den dødsstraf eller det løft, du
slutter en vundet bane med, er det, du starter den næste med, fra −60 %
til +10 %. Et løb, der slutter, eller en spiller, der deltager midt i
løbet, starter på 0. Din egen fane husker den, indtil du lukker den.

Holdet vælger én gang, i Holdlobbyen på sin første bane, og beholder sit
Holdbuild og sine pladser resten af løbet: efter en sejr stiller det sig
i kø igen uden afstemning og uden at tage pladser. Den, der går midt i
løbet, frigør sin plads, men ikke dens build. En nykommer i gruppen
mellem baner kan kun tage de ledige pladser (**Åben: Munk-build**) og
spiller den plads' build; en ledig plads, som ingen tager, er en bots. Et
nederlag starter forfra: det næste løb stemmer igen. Det samme gør det at
følge din vært til en anden gruppe, hvis vært ikke kan stå inde for det
gamle løb. Runden huskes af din gruppes vært, og kun indtil du lukker
fanen. En Heltenes opstigning-lobby, man deltager i via kode, spiller
runde 1's bane.

En gruppe på færre end 8 stiller sig i kø med bots på sine tomme pladser og bruger sit Holdbuild, men en side har altid mindst ét menneske, og et hold af bots er aldrig en modstander. Hvis det sidste menneske på en side forlader en kamp, giver den side op, og dens løb slutter.

**Barrow Field** (8v8, 5400x2600) er en arena i Opstigningen og kan også vælges i et Værtsspil: Præsteudslettelse
på en hede fuld af gravhøje i skumringen, hvor præsten genopliver sine døde hvert 2. minut.
Klatr op på en gravhøj for at få det høje terræn, eller gå gennem gravgangen under den,
når et håndtag på den fjerne gravhøj åbner dens port. Bær dit flag
op på **Stormfyr** i midten, så rammer det én tilfældig fjende inden for
hørevidde af det med 50 lynskade hvert 2,5 sekund, indtil det andet hold
planter sit flag der. Hvert slag er en lynstråle fra fyret til den, det
ramte, synlig for begge hold.

Tre arenaer fra Opstigningen kan også vælges i et Værtsspil: **The Hollow Deep** (8v8, 6200x2400, Udslettelse i en mørk hule: gå over en rebbro over en kløft, klatr over en afsats i midten, eller tag krypten under den, når et håndtag på en klippehylde åbner dens port),
**Blackwater Ford** (8v8, 5200x2800,
Præsteudslettelse ved et mørkt vadested i en flod: man vader over et lavvandet vadested, går over den
ødelagte bro på sine piller over møllen eller tager en kulvert under broen, når et håndtag på møllen
åbner dens port; præsten genopliver sine døde hvert 2. minut) og
**Mosslit Cairns** (8v8, 5400x3000, Erobring på fem varde-høje, der gløder af mos i skumringen: man klatrer op på en varde ad dens trapper, holder den store varde i midten eller tager rodtunnelen under de sydlige høje, når et håndtag på en nordlig varde åbner dens porte; rodmure kan brydes ned). En fjerde er **The Brazen Causeway** (8v8, 5600x2800, Præsteudslettelse på en hævet stendæmning over en marsk i skumringen: man marcherer ad dæmningen, når et håndtag i det fjerne porthus åbner dens bronzeport, krydser marsken til trappen midt på den eller smutter gennem en kulvert under den; præsten genopliver sine døde hvert 2. minut).

En bane kan have **porte**: mure, der stopper kroppe, skud og udsyn, mens
de er lukkede. Stå på en ports trykplade for at åbne den. Den lukker, når
ingen er tilbage på pladen, skubber alle i døråbningen til den nærmeste
side og stopper skud, der stadig er på vej igennem, og kan ikke åbnes
igen i et halvt sekund. En plade i et holds farve reagerer kun på det hold.
Bots står på deres eget holds plade, når ingen fjende er nær.

## Tre hold

I en kamp med tre hold tegnes det tredje hold limegrønt ved siden af din
sides blå og den andens røde, og det har et ◆ foran sine navneskilte,
resultatrækker og tabellen ved kampens slutning, så det aldrig kun skelnes
på farven. Resultattavlen viser dit hold først, derefter de andre i
rækkefølge, og tabellerne ved kampens slutning sætter dit hold først,
derefter vinderen.

## Kampregistreringer

Hver kamp, der spilles til ende, i enhver spiltilstand og med bots,
offentliggøres af sin vært som en offentlig kampregistrering på de
Nostr-relays, spillet bruger. Alle kan læse den, og man kan ikke fravælge
det. En registrering indeholder spiltilstanden, banen, hvornår kampen
sluttede og hvor længe den varede, hvem der vandt og hvorfor, og hver
spillers navn i spillet, laugsmærke og build (dets GW1-skabelonkode:
klasser, attributter og evnebjælke, intet udstyr), med bots markeret som
bots. Hvert menneskes offentlige spillernøgle er også med og tegner deres
signet, skjoldet ved siden af deres navn; et signet er kun den nøgle,
kampens vært rapporterede. Dit navn i spillet og din nøgle står i hver
registrering af en kamp, du spiller, så alle kan koble de kampe sammen.
Intet andet, der kunne identificere dig, gør: ingen adresse, intet
peer-id, ingen lobby. En kamp, der slutter, fordi dens vært gik, eller
som alle forlod, offentliggøres ikke. Registreringer rapporteres af
værten, så en vært kan få en forkert; intet tjekker dem mod kampen.

Se dem på siden **Kampe**, under Holdeditor: de 50 seneste fra de sidste 7 dage, nyeste
først, med nye, der dukker op, efterhånden som de spilles. En række er én
linje: de mennesker, der spillede, hver som deres signet og ikonet for
deres primære klasse, ingen navne og ingen bots. Vinderne kommer først,
understreget, så en skillelinje og taberne, dæmpet; ved uafgjort vises
hvert hold efter tur. En side med flere, end der er plads til, ender i
**+N** for resten: én per side på en telefon, flere, jo bredere rækken er, op til otte.
Så banen, varigheden og hvornår; på en telefon
står varigheden kun i den åbnede række, og hvornår forkortes til 5m eller 2t. Hver række er mærket **fra værten**. Klik
på en for at se holdene, én fane hver, vinderens først: holdkortet.
**Klon** kopierer et hold fra en afsluttet kamp til dine Holdbuilds, hver
spillers build under deres navn, og åbner det. På en 1v1-side gemmer Klon
spillerens build som en ny figur og åbner den, fordi et Holdbuild er 2, 4
eller 8.

Hver række starter med sin spiltilstands ikon, og ikonet og rækkens
venstre kant er i spiltilstandens farve: orange Tilfældig, blå Hold, guld
Helte, violet GvG, grøn Vært. Over listen filtrerer chips den efter
**Type** (Tilfældig, Hold, Helte, GvG, Vært) og **Antal** (1v1, 2v2, 4v4,
8v8): tryk på et vilkårligt antal, og en kamp vises, hvis den passer til
én valgt type og én valgt størrelse; en gruppe uden nogen valgt lukker
alle igennem. Størrelsen er det største hold, bots medregnet, så et 3v2
Værtsspil passer ikke til nogen størrelse. Chipsene bliver, som du
efterlod dem, indtil siden genindlæses.

**Mine kampe**, efter chipsene, viser i stedet dine egne kampe: de
seneste 50, som denne browser har gemt for din nuværende spillernøgle,
nyeste først, uanset alder og om de er offentliggjort eller ej, også en
Elite Zaishen Battle. Type og Antal filtrerer dem stadig, og dit hold er
markeret **Dig**. Åbn en for tre faner: **Builds**, dens hold med Klon
som ovenfor; **Statistik**, pointtabellen, som dens slutpanel viste; og
**Diagram**, dens diagrammer. De gemmes kun i denne browser.

**Se**, ved siden af de faner, afspiller kampen igen, set fra din figur.
Tryk på **Pause** eller mellemrum for at stoppe og fortsætte, og vælg en
hastighed: 0.5x, 1x, 2x eller 4x. Klik på tidslinjen, eller træk i den,
for at springe til et hvilket som helst øjeblik; hvert mærke på den er
en død, dit holds i holdets farve. At springe tilbage i en lang kamp kan
tage lidt tid. Tab følger den næste spiller. Til sidst starter **Se
igen** den forfra, og **Til kampene** forlader den; ☰-menuen forlader
den når som helst. Denne browser gemmer gengivelserne af dine seneste 50
kampe. En kamp uden en viser ikke **Se**: du forlod den, før den
sluttede, eller dens gengivelse er væk. En gengivelse kan kun afspilles
på den spilversion, den blev optaget på, så efter en opdatering står der
i stedet, hvilken version kampen kræver. Kapper og kosmetik optages
ikke.

Over chipsene viser **Heltenes Hal**-striben de seneste 20 besiddelser, nyeste først: holderen (et laugsmærke eller lederens navn), det vindende holds folk, hvornår den nyeste sejr sluttede og, fra to sejre og op, hvor mange i træk. En besiddelse er en ubrudt række af sejre i Hallen af én holder. Striben læser registreringerne på denne side, ignorerer chipsene og er skjult, når ingen af dem er en sejr i Hallen. Som enhver registrering er den, hvad hver kamps vært rapporterede, og intet tjekker den.

## Rangeret

En kamp fra køen uden bots er rangeret: se [Rangering](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-BaVMy9zg.js.map