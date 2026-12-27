var e=`# Kom igång

VibeWars är en lagstrid på en liten arena. Varje spelare tar med sig en
karaktär med åtta förmågor. Laget som vinner striden vinner matchen. Du
behöver inget konto och inget att installera: spelet körs i den här
webbläsarfliken. Spela det med tangentbord och mus, eller med touch på en
telefon eller en surfplatta: se [Touch](controls.md#touch).

Utan hårdvaruacceleration av grafiken ritas arenan utan sina ljus och skuggor, så att den förblir jämn.

## Guiden

Första gången du öppnar VibeWars erbjuder spelet en kort guide: en promenad genom en kanjon som lär dig att röra dig och slåss. Sedan fortsätter den i menyn, ett steg i taget: byt din karaktärs inriktning, bygg ett lag på två och ställ laget i kö till en första 2v2-match på Lagarena. Medan ett steg pekar på en kontroll är resten av menyn nedtonad. Du kan hoppa över guiden när som helst med **Hoppa över guiden**. Du kan spela den igen när som helst via **Hjälp → Starta om guiden**, i menyn. Vandringen genom ravinen slutar med en sista strid som varar högst två minuter. Har ingen vunnit då, slutar den oavgjort. Ravinens sista anhalt är en helig sal: bär reliken till helgedomen för spökets välsignelse, dra sedan i den dolda spaken han visar dig och kliv genom teleportern in i den sista striden.

## Lägesraden

Raden längs huvudskärmens vänsterkant innehåller
[lägena](modes.md), uppifrån och ned: ![Slumparena](../../../apps/web/public/icons/mode/random-arena.svg) **Slumparena**, ![Lagarena](../../../apps/web/public/icons/mode/team-arena.svg) **Lagarena**,
![Heroes' Ascent](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Heroes' Ascent**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** och ![Eget spel](../../../apps/web/public/icons/mode/hosted-game.svg) **Eget spel**. Längst ned bland lägena
finns **Lagstorlek**, \`‹ 4v4 ›\`: pilarna stegar till nästa mindre eller
större storlek som skärmen spelar. Varje skärm minns sin egen och öppnas
med en storlek den spelar (GvG med 8v8). Under den finns ![Karaktärsbyggare](../../../apps/web/public/icons/mode/characters.svg) **Karaktärsbyggare**, där du
skapar dina karaktärer, och ![Lagbyggare](../../../apps/web/public/icons/mode/teams.svg) **Lagbyggare**, där du skapar dina
[lagbuilds](skills-and-builds.md#lagbuilds), och sedan
![Matcher](../../../apps/web/public/icons/mode/matches.svg) **Matcher**, de [avslutade matcherna](modes.md#matchprotokoll) så som
deras värdar rapporterar dem, och dina egna. Spelet öppnas på den
du använde senast.
På en telefon som hålls upprätt ligger listen undanstoppad bakom knappen uppe till vänster på skärmen, som visar ikonen för det aktuella läget.

## Skapa en karaktär

Dina karaktärer är korten i **Karaktärsbyggare**, nyaste först, och
karaktären som slumpades fram vid din första start ligger alltid sist:
en PvX-build, uppkallad efter den.

1. Tryck på **Ny karaktär**.
2. Välj ett **primärt yrke**, det din karaktär huvudsakligen är, och ett
   **sekundärt yrke**, som lånar ut sina förmågor till dig men inte sitt
   primära attribut.
   Var en karaktär än visas, i en match, i menyerna eller i gränssnittet, är dess yrkesikon ikonen för dess primära yrke i färgen för dess sekundära yrke, eller blek utan ett sekundärt.
3. Fyll **förmågeraden** med åtta förmågor från förmågebiblioteket.
4. Fördela dina **attributpoäng**. Ett attribut gör förmågorna som
   använder det starkare; siffrorna i en förmågas beskrivning ändras
   medan du fördelar.
5. Tryck på **Spara**.

Redigeraren säger till när en build inte går att spela, till exempel när
två elitförmågor ligger på samma rad. Klicka på en karaktärs kort, eller
på dess **Ändra**, för att ändra den. En karaktär utan förmågor kan också
spela, med bara autoattack.

En karaktär som spelets regler har ändrats under visar röda ränder och
**Ogiltig**. Du kan inte spela med den förrän du med **Ändra** gör den
till en tillåten build och sparar.

Osäker på vad du ska välja? Den slumpade startkaraktären är märkt
**Slump** och har en streckad kant. **Slumpa** på den ger dig en ny
slumpad build att prova. De slumpade buildsen är välbetygade PvP-builds
från [PvX-wikin](https://gwpvx.fandom.com/), var och en med wikins namn
och sina yrken: "Gust (E/Me)".

**Lagbyggare** börjar också med en slumpad lagbuild, ett färdigt lag
för en laglobby i varje storlek, 2v2, 4v4 och 8v8, märkt på samma sätt
och alltid sist. Lagbyggare listar lagbuildsen för sidopanelens
**Lagstorlek**, så den slumpade som visas har storleken som valts där.
**Slumpa** sätter ett annat färdigt lag i dess ställe. De färdiga lagen
är PvX-wikins välbetygade PvP-lagbuilds; en storlek som PvX saknar får
PvX-solobuilds ihopsatta. **Klona** sparar en kopia av det visade laget
som din egen lagbuild och öppnar den, så att du kan ändra den som du vill.
En lagbuilds storlek ändras i dess redigerare: en mindre storlek tar bort de
sista medlemmarna, en större lägger till tomma.

## Spela en Slumparena

Den snabbaste vägen in i en strid. På **Slumparena** klickar du på kortet
för karaktären du spelar med, väljer en lagstorlek, **1v1**, **2v2** eller
**4v4**, med pilarna vid radens **Lagstorlek**, trycker sedan på **Hitta match** i
titelraden och väntar: du sätts i ett lag med andra spelare, mot ett
annat lag, på en slumpad karta. Kön väntar i bakgrunden: du stannar på
Slumparena och kan gå vart du vill under tiden, till dina builds,
utrustning, Alternativ, Hjälp eller musikredigeraren, men inte byta
karaktär, vara värd för eller gå med i en lobby, eller ändra ett lägets
lagstorlek. Lagarena och de andra lobbyskärmarna säger att du står i en
kö; lagstorleken visar storleken du köade med, i
alla lägen. En snurrande ring till vänster om **Hjälp** i den övre raden
visar att du står i kö; klicka på den för kön, väntetiden, hur många som
söker och **Lämna kön**. När en match hittas tas du till dess
mot-skärm var du än är. Stänger du fliken medan du väntar lämnar du kön
direkt.

När du vinner kommer nästa match av sig själv. Ett vinnande lag håller ihop och köar igen som ett, om du inte trycker på **Lämna laget**; en vinnare utan helt lag köar igen ensam efter 10 sekunder, om du inte trycker på **Stoppa**. Efter förlust eller oavgjort kan du **Köa igen**.

Varje match slutar på sina poäng, från kön, med värd eller i en lobby, och
bredvid dem berättar två diagram matchen över tid; köskärmen visar dem igen
efter en match från kön. **Titta**, ovanför poängen, lämnar matchen och spelar
upp den igen; senare hittar du den även på sidan **Matcher**. **Du** ritar din
utdelade skada, mottagna skada, helning och Energi; **Lag** ritar varje lags
hälsopool ovanför dess totala skada. Markeringar under tidsaxeln visar
dödanden, dödsfall, avbrott, erövringar och återupplivningar: peka på en, eller
gå till den med Tab, för att läsa vad som hände. Tryck på en post i
förklaringen för att dölja eller visa dess linje. På en telefon ligger
diagrammen under poängen, som visar dig och två andra tills **Visa alla**.

**Mina matcher** på sidan [Matcher](modes.md#matchprotokoll) visar dina senaste 50 matcher, nyaste först: öppna en för att se dess byggen och, under **Statistik** och **Diagram**, dess poäng och diagram igen. De sparas bara i den här webbläsaren, för din nuvarande spelarnyckel.

## Var värd för eller gå med i en match

Du är alltid i en lobby: från det att sidan öppnas är du värd för en egen.
Lobbyn är din grupp: **Lobby** i den övre raden, mellan Topplista och
Musik, öppnar ett fönster med inbjudningslänken, Öppen/Stängd och Lämna,
och en lista över vilka som är med; dess märke räknar dem.

- **Bjud in:** tryck på **Kopiera länk** i lobbyfönstret och skicka
  länken till dina vänner. Den innehåller din lobbys hemliga nyckel, så
  dela den bara med folk du vill ha med. Om webbläsaren vägrar kopiera
  visas länken markerad: kopiera den för hand.
- **Öppna din lobby** innan vänner går med: din lobby börjar som **Stängd**
  (ett stängt hänglås), och ingen kan gå med, inte ens med länken. Tryck på
  **Stängd** i lobbyfönstret för att öppna den: den blir en markerad öppen
  dörr, **Öppen**, och alla med länken kan då gå med. Tryck igen för att
  stänga den: vänner som redan är med stannar, och ingen ny kommer in. En
  gäst ser hänglåset och "Lobbyn stängd" i lobbyfönstret medan den är
  stängd.
- **Gå med:** öppna inbjudningslänken du fick, i en ny flik eller inklistrad
  i adressfältet på en som redan är öppen. **Gå med i lobby** i lobbyfönstret tar också emot en inklistrad länk. Din egen lobby är öppen
  tills du har kommit in. När du är inne säger lobbyfönstret **Lobby**, och
  dess **Lämna** tar dig tillbaka till en ny egen lobby, med en ny
  inbjudningslänk. En länk som öppnas på en lobbys skärm eller i en match
  ber dig att först gå tillbaka till menyn. Om anslutningen bryts, eller om
  du laddar om eller öppnar sidan igen, hålls din plats i 30 sekunder och
  du sätts tillbaka på den.
- **Ta bort någon:** som värd trycker du på **×** bredvid en spelares
  namn i lobbyfönstret, utanför en match. Spelaren får veta att värden tog
  bort hen, får en ny egen lobby och kan inte gå med i din igen så länge
  den finns.
- **När värden går:** trycker värden på **Lämna** medan gruppen är i lobbyn, inte söker och inte spelar en match, blir nästa spelare i listan värd och ni andra stannar tillsammans, med samma läge, karta, lag och inställning Öppen/Stängd. Bottar stannar inte, och spelare som den gamla värden tog bort hålls utanför. Alla som stannar får veta vem som gick och vem som nu är värd. En värd ensam i lobbyn lämnar den bara.
- **Dela ditt relä:** vissa vänner kan bara nå dig via ett TURN-relä. När
  en vän som driver ett skickar dig sin relälänk, öppna den och tryck på
  **Välj**: det blir ditt relä, och det erbjuds i alla lobbyer du är med
  i, inte bara dem du är värd för. En spelare som inte kan nå värden direkt
  går då med via det efter några sekunder, utan att behöva ställa in
  något. Varje spelare får en egen inloggning som gäller i 1 timme och
  förnyas medan hen är kvar, högst 8 spelare per lobby. **Alternativ → Relä (TURN)**
  visar det: en spelare som går via reläet på det här sättet ser
  **Relä delat av** och delarens namn där; medan du delar står det
  **Delar ditt relä med** och hur många spelare. För att sluta,
  avmarkera **Dela mitt relä med mina lobbyer** i **Alternativ → Relä (TURN)**. Ett relä du
  skriver in där för hand är alltid bara ditt.
- **Din grupp följer med:** om du hade vänner i din lobby frågar den övre
  raden först (**Gå med** för att gå, Esc för att stanna), och när du är
  inne följer de med dig in i din väns lobby. Den som inte kommer in,
  för att den är full eller har stängts under tiden, får en ny egen lobby
  och får veta varför.

**Värden väljer läge** på raden, och allas skärmar följer med; en gästs
lägen är låsta. **Karaktärsbyggare**, **Lagbyggare** och **Matcher** är
öppna för alla, och att öppna en av dem lämnar inte lobbyn. På ett lägets
skärm går du med i ett lag, och när alla är med trycker värden på
**Starta match**; bottar spelar varje plats som ingen tar. Lobbyn listar
spelarna med namn: det du spelar är karaktären du tar i laglobbyn, så du
behöver ingen egen karaktär för att gå med. **Slumparena** köar bara
medan du är ensam i din lobby: lämna gruppen, eller spela ett eget spel.
Den spelar karaktären som valts där; välj en annan, så spelar du den från
nästa match.

**Lagarena**, **Heroes' Ascent** och **GvG** erbjuder bara det lägets
kartor: **Lagarena** kartorna för Förintelse, Dödsräkning och
Prästförintelse, **Heroes' Ascent** kartorna för Reliklöpning, King of the
Hill och Erövringspunkter, och **GvG** gillestridens. **Eget spel**
erbjuder alla kartor, och dess värd väljer en ovanför lagen. Dina **lagbuilds** finns bara i **Lagbyggare**, och
du väljer ingen före lobbyn. I **Eget spel** öppnar lobbyn, när värden
startar, [laglobbyn](modes.md#laglobby): föreslå en lagbuild där, klicka
på ett kort, som visar varje medlems vapen och förmågor, för att rösta
på en, eller rösta på kortet **Slump**, och klicka sedan på en plats
för att ta en av dess karaktärer. Varje steg väntar tills alla spelare har
gjort det.
Platserna listar spelarna och deras yrken; en karaktärs namn syns i matchen.

I **Lagarena** (2, 4 eller 8 per sida, värdens **Lagstorlek** i raden),
**Heroes' Ascent** och **GvG** (8 per sida)
är din lobby en sida, din grupp, och det finns ingen Start, inget
bottantal och ingen **Hitta match**: laglobbyn öppnas i samma stund som
värden öppnar läget, för varje spelare i gruppen, med bara lagbuilds av
exakt den storleken; varje plats som ingen tar är en bot. Raden stannar
bredvid och är vägen ut: varje annan post i den lämnar lobbyn och öppnar
den posten. Sökningen
startar av sig själv när builden är vald och varje spelare har tagit en
plats: gruppen köas, och samma snurrande ring till vänster om
**Hjälp** visar det: dess fönster namnger kön (**Lagarena 2v2**, **Heroes'
Ascent · runda 3**, **Gille mot gille**) med väntetiden, och i Lagarena
hur många lag som söker, ert inräknat: \`2 lag söker\`. Bara värden har
**Lämna kön** där. Stänger värden sin flik lämnar gruppen kön direkt. När
ett annat köande lag i samma läge dyker upp spelar ni mot dem på en av
lägets kartor, varje sida med sina egna builds, och kommer sedan tillbaka
till er lobby. Värden kan lämna från ringens fönster när som helst, och
gruppen är tillbaka i laglobbyns omröstning; en gäst som lämnar tar hela gruppen ur kön. Så länge inget annat lag dyker
upp räknar ringens fönster ner 30 s till en **uppvärmning**, på sin knapp **Starta uppvärmning nu**:
en match i er egen lobby mot ett slumpat förvalt lag av bottar. Den räknas
inte, ingen rating och ingen Matchhistorik, och ni står kvar i kön hela
tiden: matchens ☰ blir en snurrande ring som säger det, och värden hittar
**Lämna kön** först i dess lista. När en
uppvärmning tar slut stannar ni på dess resultat, och nästa startar 10 s senare;
**Tillbaka till lobbyn** tar er under tiden till gruppens lobby, fortfarande i kö.
Den ena uppvärmningen följer på den
andra tills ett lag hittas; då slutar uppvärmningen direkt och ni går till
er match. Värden kan trycka på **Starta uppvärmning nu** i stället för att
vänta; en gäst ser knappen gråtonad. Det finns inga uppvärmningar i
[Heroes' Ascent](modes.md#heroes-ascent), som väntar på ett lag i er runda.

![Lagarena: pilarna för lagstorlek längst ner i listen och din lobbys lag att gå med i](../img/team-arena-1.png)

## Ditt namn, din gilletagg och din mantel

Öppna **Alternativ** med ⚙ i den övre raden: dess avsnitt **spelare**
innehåller det som är ditt vad du än spelar. Spelet ger dig
ett **Namn** vid ditt första besök, som \`AshenWolf\`; skriv över det för
att ändra det. Lämnas det tomt spelar du som \`Spelare\`. Skriv en
**Gilletagg** på 2 till 4 bokstäver eller siffror bredvid, så ser alla
den efter ditt namn, som \`Ente [VIBE]\`. När en tagg är satt visas
designverktyget **Gillesmantel** under den: välj vilken färg du vill
på mantel och kant, rita ett emblem, så bär din kropp manteln i varje match:
den hänger från dina axlar när du står still och gungar lite
i vinden, fladdrar ut bakom dig när du rör dig, längre ju fortare du går, svänger
med sent när du vänder och svänger fram när du stannar. Dess emblem syns på mantelns
baksida när din figur vänder sig bort från kameran. Dina karaktärer i menyn visar den
också. **Ingen mantel** tar av den. En färg för nära ditt lags blå eller dina fienders röda vrids lite bort från den när den ritas, så att ingen mantel ser ut som ett lag.

En ändring gäller direkt i den lobby du är i.

**Rita ditt emblem.** Emblemets rutnät på 16×16 finns alltid under mantelns och kantens färger. Välj en färg eller **Tom**, och rita med **Penna**, sudda med **Suddgummi** eller fyll en yta med **Fyll**. **Lägg till färg** ger emblemet ännu en färg, upp till 15, och färgväljaren bredvid dem ändrar den valda färgen tillsammans med allt som är ritat i den. **Börja från** lägger en av åtta former på rutnätet i den valda färgen. **Spegla** målar vänster och höger halva på en gång. **Rensa** tömmer rutnätet och **Ångra** går ett steg tillbaka. Den lilla vyn bredvid rutnätet visar emblemet lika stort som i en match. Varje drag sparas när du avslutar det. Piltangenter och mellanslag ritar också med tangentbordet.

**Kopiera gilleslänk**, under mantelverktyget, kopierar en länk med din tagg och din mantel. Den som öppnar den får frågan **Gå med i gillet [VIBE]?**: **Gå med** ger hen din tagg och din mantel, **Nej** ändrar ingenting. Vem som helst kan skicka en sådan länk och ingen äger en tagg, så spelet frågar alltid först.

## Språk

Spelet startar på din webbläsares språk om det finns, annars på
engelska. Välj ett annat under **Alternativ → Språk**: sidan laddas om på
det och behåller det från och med då. Förmåge-, kart- och föremålsnamn
är på engelska tills vidare. Medan du är i en lobby med andra, i en
kö eller i en match är valet låst, eftersom omladdningen skulle kasta ut
dig. Spelarnamn står kvar som spelarna skrev dem.

## Titta på en match

I en lobby vars match pågår kan alla som inte är med i ett lag trycka på
**Titta**. Du ser hela matchen, båda lagen, allt **10 sekunder i
efterhand**, så att ingen som tittar kan avslöja det andra lagets drag.
Du kan inte röra dig, välja mål eller kasta. Kameran följer en spelare:
**Tab** följer nästa levande, **Shift+Tab** den före, och målramen visar
vem du följer. **Esc** eller **Lämna** tar dig tillbaka till lobbyn;
matchen fortsätter utan dig.

## Spela online

Onlinespel är peer to peer: de andra spelarna i din match ser din
IP-adress.

## I en match

- Klicka på marken för att gå dit, eller rör dig med **W A S D** eller
  piltangenterna.
- Högerklicka på en fiende för att välja den som mål, eller tryck på
  **Tab** för nästa. Tryck på **Space**, eller dubbelklicka på fienden,
  för att attackera den.
- Dina åtta förmågor ligger på **1** till **8**, plats 1 först. Du kan också
  klicka på en förmåga på raden för att använda den.
- **Esc** avbryter det du gör. Varje tangent kan ändras under **Alternativ**,
  under Kontroller; förvalet VibeWars lägger förmågorna på Q W E R och A S D F
  och rörelsen på piltangenterna. Alla finns i [Kontroller](controls.md).

Knappen [?] uppe till höger öppnar den här Hjälpen igen; i en match sitter den i **☰**, uppe till höger.
`;export{e as default};
//# sourceMappingURL=getting-started-D1gkjldV.js.map