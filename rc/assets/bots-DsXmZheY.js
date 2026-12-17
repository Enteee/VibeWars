var e=`# Bots

En **bot** er en spiller, som spillet styrer for dig. I en lobby, du er
vært for, spiller bots hver plads, som ingen tager, så du kan øve dig
eller spille med færre venner.

## Hvem spiller en bot

Ingen tilføjer bots: en lobby viser kun sine mennesker. Når
[Holdlobbyen](modes.md#holdlobby) slutter, spiller hver side det
Holdbuild, den valgte, og hver af dens figurer, som ingen har taget,
spilles af en bot under den figurs navn. En side uden nogen på spiller
et tilfældigt forudindstillet hold, kun bots. Den, der forlader
Holdlobbyen undervejs, overlader sin figur til en bot.

I lobbyen og Holdlobbyen ligner en bot alle andre. I kampen er den mærket
**BOT** på sit navneskilt, målrammen, gruppevinduet og kampoversigten. På
en telefon udelader gruppevinduet mærket og den del af navnet, som alle bots
begynder med, så hver bot læses som sit nummer og sit build.

Bots laves til én kamp: når den er slut, viser lobbyen sine mennesker
igen, og den næste kamps bots laves på ny.

## Hvordan bots kæmper

En bot spiller den rolle, dens build giver den. En med et nærkampsvåben
er **frontlinje**: den rykker tæt på og angriber sit mål. En med to eller
flere helbredelser eller beskyttelser, den kan kaste på en allieret, er
**healer**: den står bag den allierede, der er hårdest ramt, væk fra
fjenderne. Når to eller flere fjender går efter én allieret, lægger en
healer sin beskyttelse på den allierede, før slaget lander. En healer
holder nok energi tilbage til sin billigste helbredelse eller beskyttelse
og bruger kun under det på en allieret i reel fare. En bot med to forbandelser
lægger sin billige forbandelse oven på sin vigtige, så en fjendes fjernelse af
forbandelser tager den billige først. En bot med energidræn brænder fjendens
healers energi af, ikke Warriorens. Hver anden bot
er **afstandskæmper**: den holder sig der, hvor hvert af dens angreb
rækker, og står og kæmper mod en fjende, der kommer for tæt på.
Afstandsbots og healere træder hen, hvor færre fjender kan nå dem, og
bruger søjler som dækning. Et hold vender sig mod enhver fjende inden for
rækkevidde, der falder under 60 % liv, for at gøre det af med den. I
Kongen af bakken, mens dit hold ikke holder alteret, går det andet holds
Spøgelseshelt på alteret forud for selv det. På et hold af bots venter en
bot, der kommer langt foran sit hold, på resten, før den rykker videre.
Bots på dit hold bliver i stedet hos dig: frontlinjen et skridt foran,
afstandskæmpere ved siden af dig, healere bagved, og de følger med, hvor
du går. Når du har stået uvirksom et stykke tid, spiller de videre, som et
hold af bots ville.
Mens du er aktiv, går en bot, som en kamp har trukket langt væk fra dig, tilbage til dig, medmindre den er hårdt såret, eller en fjende står lige ved den.
En frontlinjebot vender sig mod en fjende, der angriber holdets healer eller besværgere, medmindre den er ved at gøre det af med sit eget mål.
En bot med en områdebesværgelse kaster den, hvor tre eller flere fjender står samlet, medmindre holdet er ved at gøre det af med en fjende eller følger et udråbt mål.
En bot med en lammende eller sænkende evne bruger den på en fjende ved sin side eller på en, der angriber holdets healer eller troldmænd, før holdets mål.

Mod et hold med områdeskills holder afstandsbots og healere sig fra hinanden, så én eksplosion ikke rammer to af dem. De opgiver aldrig dækning for at gøre det.

En afstandsbot eller healer, som en fjende kommer for tæt på, trækker sig først tilbage til sin nærmeste frontlinjebot, hvis en er tæt nok på, og kæmper der. En nærkæmper, der er sænket, for eksempel lemlæstet, kan ikke følge med, så over for den trækker botten sig i stedet tilbage mellem skuddene.

En bot under en forbandelse, der straffer angreb eller besværgelser, såsom Empathy eller Backfire, holder op med det, indtil forbandelsen slutter.

Bueskytter og spydkastere indtager det høje terræn, når det er sikkert.
En bot, som to fjender går efter, eller som har under halvt helbred og hurtigt mister det, dukker sig ud af deres syn i op til tre sekunder: bag en mur, under et dæk eller op på højt terræn.
Når ingen fjende er nær, trækker en bot i et håndtag, der åbner en kortere vej til fjenderne. To bots slår også en mur ned, der skjuler en meget kortere vej, ved at slå på den med deres våben.

Bots, der giver skade, holder deres store slag, angrebsevner og
skadesbesværgelser tilbage og affyrer dem samlet mod holdets mål, så
skaden lander på én gang i stedet for at sive ind, så en healer kan
rette op på den: den langsomste besværgelse går først, en hurtigere så
meget senere, som den er hurtigere. Imens bliver de ved med at svinge og
kaste deres forbandelser og tilstande. En bot venter højst fire sekunder
på sine holdkammerater og venter slet ikke med at gøre det af med en
fjende under 30 % liv. Når målet er under en beskyttende fortryllelse
såsom Protective Spirit eller Aegis, fjerner en bot med en
fortryllelsesfjerner, som Strip Enchantment, den først, og de andre
holder deres slag tilbage imens. Har holdet ingen fortryllelsesfjerner,
lader botterne en beskyttet fjende være og går efter en anden, indtil
fortryllelsen slutter.

En hårdt såret bot, der er ved at tabe sin kamp, trækker sig tilbage bag
sin healer eller til sin base og hviler uden for rækkevidde, indtil den
har fået det meste af sit liv tilbage.

En bot genopliver kun en faldet allieret, når fjenderne ikke står oven på
liget, flere fra dens eget hold end fra deres står tæt ved det, og aldrig
mens en fjende tæt på har botten selv som mål.

Bots træder til side for omkring halvdelen af de evneskud, der rettes mod
dem, såsom en Fireball eller en angrebsevnes pil, så det at stoppe eller
vende virker på dem, som det gør på dig.

Bots går uden om brændende jord og andre skadelige områder, når vejen udenom
ikke er meget længere, og træder ud af et, de står i.
De træder også ud af en fjendes skadelige område, som en brønd, et værn mod dem eller en storm, og kæmper fra kanten af det.

En bot med en afbrydelse gemmer den til de kast, der betyder noget: en
genoplivning eller en Spøgelseshelt, der tager alteret, først, derefter
en helbredelse eller en beskyttelse, en eliteevne eller et stort slag
såsom en angrebsevne eller en skadesbesværgelse. Den lader alt andet,
og et almindeligt våbenslag, gå igennem. Ligesom en spiller misser den
omkring et ud af fire af de kast.

En bot bruger et menneskeligt øjeblik, en brøkdel af et sekund, på at
reagere på det, der sker, så en hurtig afbrydelse eller en sen undvigelse
kan slå den.

Når ingen på dit hold har udpeget et mål, udpeger en af dine bots den
fjende, dine bots går efter, ligesom du ville: du ser markøren og
bottens navn, så du kan være med. Et mål, en bot udpeger, viser kun,
hvor bots er på vej hen; de beskytter stadig en holdkammerat og gør det
af med en døende fjende. Et mål, du udpeger, vinder altid: alle bots på
holdet går efter dit mål, ingen bot erstatter det, og bots udpeger først
igen, når målet er dødt eller væk.

I en kamp mellem tre hold kæmper bots mod ét fjendehold ad gangen: det
hold, der angriber dem, eller, mens ingen gør det, det hårdest ramte hold
inden for rækkevidde. De bliver ved det hold, indtil et andet sætter
tydeligt flere spillere på dem, og stormer ikke et frisk hold, mens et
andet angriber dem. Et mål, deres hold har udpeget, kommer først, uanset
hvilket hold det er på. Kun spillere tæller: et holds spøgelse eller
vagter, der står i nærheden, får ikke bots til at vende sig mod det hold.

## Laugskamp

I en Laugskamp spiller bots om flaget og Laugsherren. Én bot fra hvert
hold, aldrig en healer, henter holdets flag og planter det på standen;
dør den, overtager en anden. En bot overlader flaget til dig, når du
selv er ved at tage det op, og følger dig, mens du bærer det. Bots
sender en fjendes tabte flag hjem, når ingen fjende er i nærheden. De
går efter fjendens Laugsherre, når deres hold er to eller flere spillere
foran, eller efter 20 minutter, hvis deres hold ikke har gjort mere
skade på den herre, end fjenden har gjort på deres. Når din egen
Laugsherre bliver angrebet, kommer bots tilbage og forsvarer den.

## Tilfældig arena

En Tilfældig arena har ingen bots: hver plads er en rigtig spiller, og du
venter, til der er nok i køen.
`;export{e as default};
//# sourceMappingURL=bots-DsXmZheY.js.map