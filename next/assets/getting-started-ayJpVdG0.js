var e=`# Kom godt i gang

VibeWars er en holdkamp i en lille arena. Hver spiller tager én figur med
otte evner. Det hold, der vinder kampen, vinder matchen. Du behøver ingen
konto og intet at installere: spillet kører i denne browserfane. Spil det
med tastatur og mus, eller med berøring på en telefon eller en tablet: se
[Touch](controls.md#touch).

Uden hardwareacceleration af grafikken tegnes arenaen uden sine lys og skygger, så den forbliver jævn.

## Vejledningen

Første gang du åbner VibeWars, tilbyder spillet en kort vejledning: en tur gennem en kløft, der lærer dig at bevæge dig og kæmpe. Derefter fortsætter den i menuen, et trin ad gangen: skift din karakters spec, byg et hold på to og sæt holdet i kø til en første 2v2-kamp i Holdarena. Mens et trin peger på en knap, er resten af menuen dæmpet. Du kan springe vejledningen over når som helst med **Spring vejledningen over**. Du kan spille den igen når som helst fra **Hjælp → Start vejledningen forfra**, i menuen. Turen gennem kløften slutter med en sidste kamp, der højst varer to minutter. Har ingen vundet til den tid, ender den uafgjort. Kløftens sidste stop er en hellig hal: bær relikvien hen til helligdommen for spøgelsets velsignelse, træk så i det skjulte håndtag, han viser dig, og træd gennem teleporten ind i den sidste kamp.

## Skinnen med spiltilstande

Skinnen ned langs venstre side af hovedskærmen rummer
[spiltilstandene](modes.md), oppefra og ned: ![Tilfældig arena](../../../apps/web/public/icons/mode/random-arena.svg) **Tilfældig arena**,
![Holdarena](../../../apps/web/public/icons/mode/team-arena.svg) **Holdarena**, ![Heltenes opstigning](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Heltenes opstigning**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** og ![Værtsspil](../../../apps/web/public/icons/mode/hosted-game.svg) **Værtsspil**. Nederst
under spiltilstandene står **Holdstørrelse**, \`‹ 4v4 ›\`: pilene går til
den næste mindre eller større størrelse, skærmen spiller. Hver skærm
husker sin egen og åbner på en størrelse, den spiller (GvG på 8v8).
Derunder er ![Figureditor](../../../apps/web/public/icons/mode/characters.svg) **Figureditor**, hvor du laver dine figurer, og
![Holdeditor](../../../apps/web/public/icons/mode/teams.svg) **Holdeditor**, hvor du laver dine
[Holdbuilds](skills-and-builds.md#holdbuilds), og derefter ![Kampe](../../../apps/web/public/icons/mode/matches.svg) **Kampe**, de
[afsluttede kampe](modes.md#kampregistreringer), som deres værter
rapporterer dem, og dine egne. Spillet åbner på den, du brugte sidst.
På en telefon, der holdes oprejst, er listen gemt bag knappen øverst til venstre på skærmen, som viser ikonet for den aktuelle type.

## Lav en figur

Dine figurer er kortene i **Figureditor**, nyeste først, med den figur,
din første start trak, altid sidst: et PvX-build, opkaldt efter det.

1. Tryk på **Ny figur**.
2. Vælg en **primær klasse**, det din figur primært er, og en **sekundær
   klasse**, som låner dig sine evner, men ikke sin primære attribut.
   Overalt hvor en karakter vises, i en kamp, i menuerne og i brugerfladen, er dens klasseikon ikonet for dens primære klasse i farven fra dens sekundære klasse, eller blegt uden en sekundær.
3. Fyld **evnebjælken** med otte evner fra evnebiblioteket.
4. Brug dine **attributpoint**. En attribut gør de evner, der bruger den,
   stærkere; tallene i en evnes beskrivelse ændrer sig, mens du bruger
   dem.
5. Tryk på **Gem**.

Editoren siger til, når et build ikke kan spilles, for eksempel når to
eliteevner er på én bjælke. Klik på en figurs kort, eller dens **Ret**,
for at ændre den. En figur uden evner endnu kan også spille, kun med
automatisk angreb.

En figur, som spillets regler har ændret sig under, viser røde striber og
**Ugyldig**. Du kan ikke spille som den, før du har brugt **Ret** til at
gøre den til et lovligt build og gemt.

Usikker på, hvad du skal tage? Den tilfældige startfigur er mærket
**Tilfældig**, med en stiplet kant. **Rul igen** på den giver dig et
frisk tilfældigt build at prøve. De tilfældige builds er velbedømte
PvP-builds fra [PvX-wikien](https://gwpvx.fandom.com/), hvert navngivet,
som wikien navngiver det, med sine klasser: "Gust (E/Me)".

**Holdeditor** starter også med et tilfældigt Holdbuild, et færdigt hold
til en Holdlobby i hver størrelse, 2v2, 4v4 og 8v8, mærket på samme måde
og altid sidst. Holdeditor viser Holdbuilds i sidebjælkens
**Holdstørrelse**, så det viste tilfældige har den størrelse, der er
valgt der. **Rul igen** sætter et andet færdigt hold i stedet. De færdige
hold er PvX-wikiens velbedømte PvP-holdbuilds; en størrelse, PvX ikke har
nogen af, får sat PvX-solobuilds sammen. **Klon** gemmer en kopi af det
viste hold som dit eget Holdbuild og åbner det, så du kan ændre det, som
du vil.
Et Holdbuilds størrelse ændres i dets editor: en mindre størrelse fjerner
de sidste medlemmer, en større tilføjer tomme.

## Spil en Tilfældig arena

Den hurtigste vej ind i en kamp. På **Tilfældig arena** klikker du på
kortet for den figur, du spiller som, vælger en holdstørrelse, **1v1**,
**2v2** eller **4v4**, med pilene ved skinnens **Holdstørrelse**, trykker
så på **Find kamp** i titellinjen og venter: du sættes på et hold med
andre spillere, mod et andet hold, på en tilfældig bane. Køen venter i
baggrunden: du bliver på Tilfældig arena og kan gå hvor som helst
imens, dine builds, udstyr, Valg, Hjælp eller musikeditoren, men ikke
skifte figur, være vært for eller deltage i en lobby eller ændre en
spiltilstands holdstørrelse. Holdarena og de andre lobbyskærme siger, at
du står i kø; holdstørrelsen viser den størrelse,
du stillede dig i kø med, på hver spiltilstand. En roterende ring til
venstre for **Hjælp** i topbjælken viser, at du står i kø; klik på den
for køen, ventetiden, hvor mange der søger, og **Forlad kø**. Når der er
fundet en kamp, føres du til dens versus-skærm, uanset hvor du er.
Lukker du fanen, mens du venter, forlader du køen med det samme.

Når du vinder, kommer næste kamp af sig selv. Et vindende hold bliver sammen og stiller sig i kø igen som ét, medmindre du trykker **Forlad holdet**; en vinder uden et helt hold stiller sig i kø igen alene efter 10 sekunder, medmindre du trykker **Stop**. Efter et nederlag eller uafgjort kan du vælge **I kø igen**.

Hver kamp slutter på sine resultater, fra køen, med vært eller i en lobby, og
ved siden af dem fortæller to diagrammer kampen over tid; køskærmen viser dem
igen efter en kamp fra køen. **Se**, over resultaterne, forlader kampen og
afspiller den igen; du finder den også senere på siden **Kampe**. **Dig**
tegner din uddelte skade, modtagne skade, heling og Energi; **Hold** tegner
hvert holds helbredspulje over dets samlede skade. Mærker under tidsaksen viser
drab, dødsfald, afbrydelser, erobringer og genoplivninger: peg på et, eller gå
til det med Tab, for at læse, hvad der skete. Tryk på et punkt i
signaturforklaringen for at skjule eller vise dets linje. På en telefon står
diagrammerne under resultaterne, som viser dig og to andre indtil **Vis alle**.

**Mine kampe** på siden [Kampe](modes.md#kampregistreringer) viser dine seneste 50 kampe, nyeste først: åbn en for at se dens builds og, under **Statistik** og **Diagram**, dens point og diagrammer igen. De gemmes kun i denne browser, for din nuværende spillernøgle.

## Vær vært for eller deltag i en kamp

Du er altid i en lobby: fra det øjeblik siden åbner, er den vært for din
egen. Lobbyen er din gruppe: **Lobby** i topbjælken, mellem Rangliste og
Musik, åbner et vindue med invitationslinket, Åben/Lukket og Forlad,
og en liste over, hvem der er i den; mærket tæller dem.

- **Invitér:** tryk på **Kopiér invitationslink** i Lobby-vinduet, og send
  linket til dine venner. Det indeholder din lobbys hemmelige nøgle, så
  del det kun med dem, du vil have ind. Hvis din browser nægter at
  kopiere, vises linket markeret: kopiér det selv.
- **Åbn din lobby**, før venner deltager: din lobby starter **Lukket**
  (en låst hængelås), og ingen kan deltage, heller ikke med linket. Tryk
  på **Lukket** i Lobby-vinduet for at åbne den: den bliver til en
  fremhævet åben dør, **Åben**, og alle med linket kan så deltage. Tryk
  igen for at lukke den: venner, der allerede er inde, bliver, og ingen
  nye kommer ind. En gæst ser hængelåsen og "Lobby lukket" i
  Lobby-vinduet, mens den er lukket.
- **Deltag:** åbn det invitationslink, du fik tilsendt, i en ny fane eller
  indsat i adresselinjen i en, der allerede er åben. **Deltag i lobby** i
  Lobby-vinduet tager også imod et indsat link. Din egen lobby forbliver
  åben, indtil du er kommet ind. Når du er inde, siger Lobby-vinduet
  **Lobby**, og dets **Forlad** tager dig tilbage til en frisk lobby af
  din egen med et nyt invitationslink. Et link, der åbnes på en lobbys
  skærm eller i en kamp, beder dig gå tilbage til menuen først. Hvis din
  forbindelse ryger, eller du genindlæser eller genåbner siden, holdes
  din plads i 30 sekunder, og du bliver sat ind på den igen.
- **Fjern nogen:** som vært trykker du på **×** ud for en spillers navn i
  Lobby-vinduet, uden for en kamp. De får at vide, at værten fjernede
  dem, får en frisk lobby af deres egen og kan ikke komme ind i din igen,
  så længe den består.
- **Når værten går:** trykker værten på **Forlad**, mens gruppen er i lobbyen, ikke søger og ikke er i en kamp, bliver den næste spiller på listen vært, og resten af jer bliver sammen, med samme tilstand, bane, hold og Åben/Lukket. Bots bliver ikke, og spillere, den gamle vært fjernede, forbliver ude. Alle, der bliver, får at vide, hvem der gik, og hvem der nu er vært. En vært alene i lobbyen forlader den bare.
- **Del dit relay:** nogle venner kan kun nå dig gennem et TURN-relay.
  Når en ven, der driver et, sender dig sit relay-link, så åbn det og tryk
  på **Brug**: det bliver dit relay, og det tilbydes i enhver lobby, du
  er i, ikke kun dem, du er vært for. En spiller, der ikke kan nå værten
  direkte, deltager så gennem det efter et par sekunder, uden noget at
  sætte op. Hver spiller får sit eget login, der gælder i 1 time og
  fornyes, så længe spilleren bliver, højst 8 spillere pr. lobby.
  **Valg → Relay (TURN)** viser det: en spiller, der går gennem et relay
  på denne måde, ser **Relay delt af** og delerens navn der; mens du
  deler, står der **Deler dit relay med** og hvor mange spillere. For at
  stoppe fjerner du fluebenet ved **Del mit relay med mine lobbyer** i
  **Valg → Relay (TURN)**. Et relay, du selv skriver ind der, er kun
  nogensinde dit.
- **Din gruppe følger med:** hvis du havde venner i din lobby, spørger
  topbjælken først (**Deltag** for at gå, Esc for at blive), og når du er
  inde, følger de dig ind i din vens lobby. Den, der ikke kan komme ind,
  fordi den er fuld eller blev lukket imens, får en frisk lobby af sin
  egen og får at vide hvorfor.

**Værten vælger spiltilstanden** i skinnen, og alles skærm følger med; en
gæsts spiltilstande er låst. **Figureditor**, **Holdeditor** og **Kampe**
er åbne for alle, og at åbne en af dem forlader ikke lobbyen. På en
spiltilstands skærm deltager du på et hold, og når alle er inde, trykker
værten på **Start kamp**; bots spiller hver plads, som ingen tager.
Lobbyen viser spillere ved navn: det, du spiller, er den figur, du tager
i Holdlobbyen, så du behøver ingen figur af din egen for at deltage.
**Tilfældig arena** stiller sig kun i kø, mens du er alene i din lobby:
forlad gruppen, eller spil et Værtsspil. Den spiller den figur, der er
valgt der; vælger du en anden, spiller du den fra næste kamp.

**Holdarena**, **Heltenes opstigning** og **GvG** tilbyder kun den
spiltilstands baner: **Holdarena** banerne til Udslettelse, Drabstælling
og Præsteudslettelse, **Heltenes opstigning** banerne til Relikvieløb,
Kongen af bakken og Erobring, og **GvG** Laugskampens. **Værtsspil**
tilbyder alle baner, og dets vært vælger en over holdene. Dine **Holdbuilds** findes kun i **Holdeditor**, og
du vælger intet før lobbyen. På **Værtsspil** åbner lobbyen, når værten
starter, [Holdlobbyen](modes.md#holdlobby): foreslå et Holdbuild der,
klik på et kort, som viser hvert medlems våben og evner, for at stemme på
et, eller stem på kortet **Tilfældig**, og klik derefter på en plads
for at tage en af dets figurer. Hvert trin venter, til alle spillere har
gjort det. Pladserne viser spillerne og deres klasser; en figurs navn vises
i kampen.

På **Holdarena** (2, 4 eller 8 på hver side, værtens **Holdstørrelse** på skinnen),
**Heltenes opstigning** og **GvG** (8 på hver side) er din lobby én side,
din gruppe, og der er ingen Start, antal bots eller **Find kamp**:
Holdlobbyen åbner i det øjeblik, værten åbner spiltilstanden, for hver
spiller i gruppen, kun med Holdbuilds af præcis den størrelse; hver
plads, som ingen tager, er en bot. Skinnen bliver ved siden af den og er vejen ud: enhver anden post på den forlader lobbyen og åbner den post. Søgningen starter af sig selv, når buildet
er valgt, og hver spiller har taget en plads: gruppen stilles i kø, og den samme roterende ring til venstre for **Hjælp** viser
det: dens vindue nævner køen (**Holdarena 2v2**, **Heltenes opstigning ·
runde 3**, **Laug mod laug**) med ventetiden og i Holdarena, hvor mange
hold der søger, dit eget medregnet: \`2 hold søger\`. Kun værten har
**Forlad kø** der. Lukkes værtens fane, forlader gruppen køen med det
samme. Når et andet hold i kø i samme spiltilstand dukker op, spiller I
mod dem på en af spiltilstandens baner, hver side med sine egne builds,
og vender tilbage til jeres lobby bagefter. Værten kan til enhver tid
forlade køen fra ringens vindue, og gruppen er tilbage i sin Holdlobbys
afstemning; en gæst, der forlader den, tager hele
gruppen ud af den. Så længe intet andet hold kommer, tæller ringens vindue
30 s ned til en **opvarmning**, vist på dets knap **Start opvarmning nu**: en kamp i jeres egen lobby
mod et tilfældigt forudindstillet hold af bots. Den tæller ikke for noget,
ingen rating og ingen Kamphistorik, og du bliver i køen hele tiden: kampens
☰ bliver til en snurrende ring, der siger det, og værten finder **Forlad
kø** først i dens liste. Når en opvarmning slutter, bliver du på dens
resultat, og den næste starter 10 s senere; **Til lobbyen** fører dig
imens til gruppens lobby, stadig i kø. Den ene opvarmning følger den anden, indtil et
hold er fundet; så slutter opvarmningen med det samme, og du går til din
kamp. Værten kan trykke på **Start opvarmning nu** i stedet for at
vente; en gæst ser knappen gråtonet. Der er ingen opvarmninger i
[Heltenes opstigning](modes.md#heltenes-opstigning), som venter på et hold
i jeres runde.

![Holdarena: pilene for holdstørrelse nederst på skinnen og din lobbys hold, som du kan slutte dig til](../img/team-arena-1.png)

## Dit navn, laugsmærke og kappe

Åbn **Valg** med ⚙ i topbjælken: dets afsnit **spiller** rummer det, der
er dit, uanset hvad du spiller. Spillet giver dig et **Navn** ved dit
første besøg, som \`AshenWolf\`; skriv oven i det for at ændre det. Lader
du det stå tomt, spiller du som \`Spiller\`. Skriv et **Laugsmærke** på 2 til
4 bogstaver eller cifre ved siden af, så ser alle det efter dit navn,
som \`Ente [VIBE]\`. Med et mærke sat dukker **Laugskappe**-designeren op
under det: vælg en hvilken som helst farve til kappe og kant, tegn et emblem, så bærer din
krop kappen i hver kamp: den hænger fra dine skuldre, når du
står stille, og svajer lidt i vinden, flagrer bag dig, når du bevæger dig, længere jo
hurtigere du går, svinger sent med rundt, når du drejer, og svinger frem, når du stopper. Dens emblem ses på
bagsiden af kappen, når din figur vender sig væk fra kameraet. Dine figurer i
menuen viser den også. **Ingen kappe** tager den af. En farve for tæt på dit holds blå eller dine fjenders røde drejes lidt væk fra den, når den tegnes, så ingen kappe ligner et hold.

En ændring gælder med det samme for den lobby, du er i.

**Tegn dit emblem.** Emblemets gitter på 16×16 står altid under kappens og kantens farver. Vælg en farve eller **Tom**, og tegn med **Blyant**, visk ud med **Viskelæder** eller farv et område med **Udfyld**. **Tilføj farve** giver emblemet en farve mere, op til 15, og farvevælgeren ved siden af dem ændrer den valgte farve sammen med alt, der er tegnet i den. **Start fra** lægger en af otte former på gitteret i den valgte farve. **Spejl** maler venstre og højre halvdel på én gang. **Ryd** tømmer gitteret, og **Fortryd** går et skridt tilbage. Den lille visning ved siden af gitteret viser emblemet så stort som i en kamp. Hvert strøg gemmes, når du afslutter det. Piletaster og mellemrum tegner også med tastaturet.

**Kopiér laugslink** under kappedesigneren kopierer et link med dit mærke og din kappe. Den, der åbner det, bliver spurgt **Bliv medlem af lauget [VIBE]?**: **Bliv medlem** giver vedkommende dit mærke og din kappe, **Nej** ændrer intet. Alle kan sende sådan et link, og ingen ejer et mærke, så spillet spørger altid først.

## Sprog

Spillet starter på din browsers sprog, når det har det, ellers på
engelsk. Vælg et andet under **Valg → Sprog**: siden genindlæses på det
og beholder det fra da af. Evne-, bane- og genstandsnavne er indtil
videre på engelsk. Mens du er i en lobby med andre, i en kø eller i en
kamp, er valget låst, da genindlæsningen ville smide dig ud. Spillernavne
forbliver, som deres spillere skrev dem.

## At se en kamp

I en lobby, hvis kamp er i gang, kan alle, der ikke er på et hold, trykke
på **Se med**. Du ser hele kampen, begge hold, alt **10 sekunder
forsinket**, så ingen, der ser med, kan afsløre det andet holds træk. Du
kan ikke bevæge dig, vælge mål eller kaste. Kameraet følger én spiller:
**Tab** følger den næste i live, **Shift+Tab** den forrige, og målrammen
viser, hvem du følger. **Esc** eller **Forlad** tager dig tilbage til
lobbyen; kampen fortsætter uden dig.

## At spille online

Onlinespil er peer to peer: de andre spillere i din kamp ser din
IP-adresse.

## I en kamp

- Klik på jorden for at gå derhen, eller bevæg dig med **W A S D** eller
  piletasterne.
- Højreklik på en fjende for at vælge den som mål, eller tryk på **Tab**
  for den næste. Tryk på **Mellemrum**, eller dobbeltklik på fjenden,
  for at angribe den.
- Dine otte evner ligger på **1** til **8**, plads 1 først. Du kan også klikke
  på en evne på bjælken for at bruge den.
- **Esc** annullerer det, du er i gang med. Hver tast kan ændres under **Valg**,
  i Styring; forvalget VibeWars lægger evner på Q W E R og A S D F og bevæger
  dig med piletasterne. De står alle under [Styring](controls.md).

Knappen [?] øverst til højre åbner denne Hjælp igen; i en kamp sidder den i **☰**, øverst til højre.
`;export{e as default};
//# sourceMappingURL=getting-started-ayJpVdG0.js.map