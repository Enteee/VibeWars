var e=`# Boty

**Bot** to gracz, którym steruje gra. W lobby, które hostujesz, boty zajmują każde
miejsce, którego nikt nie wziął, więc możesz ćwiczyć albo grać z mniejszą liczbą
znajomych.

## Kto gra botem

Nikt nie dodaje botów: lobby wymienia tylko swoich ludzi. Gdy kończy się
[Lobby drużyny](modes.md#lobby-drużyny), każda strona gra wybranym buildem
drużyny, a każdą jego postacią, której nikt nie zajął, gra bot pod jej nazwą.
Strona bez ludzi gra losową gotową drużyną złożoną z samych botów. Kto wyjdzie
w trakcie Lobby drużyny, zostawia swoją postać botowi.

W lobby i w Lobby drużyny bot wygląda jak każdy inny. W meczu ma oznaczenie **BOT**
na tabliczce z nazwą, w ramce celu, w oknie grupy i w podsumowaniu meczu. Na
telefonie okno grupy pomija oznaczenie i początek nazwy wspólny dla botów, więc
każdy bot widnieje jako swój numer i build.

Boty powstają na jeden mecz: po jego zakończeniu lobby znów wymienia swoich ludzi,
a boty następnego meczu tworzone są od nowa.

## Jak walczą boty

Bot odgrywa rolę, którą nadaje mu build. Bot z bronią do walki wręcz jest
**frontowcem**: podchodzi i atakuje cel. Bot z co najmniej dwoma leczeniami lub
osłonami, które może rzucić na sojusznika, jest **uzdrowicielem**: stoi za
najbardziej rannym sojusznikiem, z dala od wrogów. Gdy dwóch lub więcej wrogów
skupia się na jednym sojuszniku, uzdrowiciel nakłada na niego osłonę, zanim padnie
cios. Uzdrowiciel zachowuje tyle Energii, ile trzeba na jego najtańsze leczenie lub
osłonę, i schodzi poniżej tego tylko dla sojusznika w prawdziwym
niebezpieczeństwie. Bot z dwiema klątwami rzuca tanią klątwę na ważną, więc
usuwanie klątw przez wroga najpierw zdejmuje tę tanią. Bot z odbieraniem Energii
wypala Energię wrogiego uzdrowiciela, a nie Wojownika.
Każdy inny bot walczy **z dystansu**: trzyma się miejsca, z którego sięgają
wszystkie jego ataki, a wroga, który podejdzie zbyt blisko, zwalcza na miejscu.
Boty dystansowe i uzdrowiciele przechodzą tam, gdzie może ich dosięgnąć mniej
wrogów, i chowają się za filarami. Drużyna rzuca się na każdego wroga w zasięgu,
który spadnie poniżej 60% zdrowia, by go dobić. W Królu wzgórza, gdy twoja drużyna
nie utrzymuje ołtarza, Upiorny Bohater drugiej drużyny na ołtarzu ma pierwszeństwo
nawet przed tym. W drużynie złożonej z botów bot, który znacznie wysunie się przed
drużynę, czeka na resztę, zanim ruszy dalej. Boty w twojej drużynie trzymają się
natomiast ciebie: frontowcy krok przed tobą, boty dystansowe obok ciebie,
uzdrowiciele z tyłu, i idą tam, dokąd ty idziesz. Gdy od jakiegoś czasu stoisz
bezczynnie, grają dalej tak, jak grałaby drużyna złożona z botów.
Dopóki jesteś aktywny, bot, którego walka odciągnęła daleko od ciebie, wraca do ciebie, chyba że jest ciężko ranny albo tuż przy nim stoi wróg.
Bot z pierwszej linii odwraca się przeciw wrogowi, który atakuje uzdrowiciela lub czarodziejów jego drużyny, chyba że właśnie dobija własny cel.
Bot z czarem obszarowym rzuca go tam, gdzie trzech lub więcej wrogów stoi razem, chyba że drużyna właśnie dobija wroga albo podąża za wskazanym celem.
Bot z umiejętnością, która okalecza lub spowalnia, używa jej na wrogu u swego boku albo na tym, który atakuje uzdrowiciela lub czarodziejów drużyny, zanim użyje jej na celu drużyny.

Przeciw drużynie z umiejętnościami obszarowymi boty dystansowe i uzdrowiciele trzymają się od siebie z dala, by jeden wybuch nie trafił dwóch z nich. Nigdy nie rezygnują przy tym z osłony.

Bot dystansowy lub uzdrowiciel, do którego wróg podejdzie za blisko, najpierw wycofuje się do najbliższego sojusznika z pierwszej linii, jeśli ten jest dość blisko, i tam walczy. Spowolniony napastnik walczący wręcz, na przykład okaleczony, nie nadąża, więc przed nim bot zamiast tego cofa się między strzałami.

Bot pod klątwą, która karze za atakowanie lub rzucanie czarów, taką jak Empathy lub Backfire, przestaje to robić, dopóki klątwa nie minie.

Łucznicy i włócznicy zajmują wzniesienie, gdy jest to bezpieczne.
Bot, na którym skupiło się dwóch wrogów albo który ma mniej niż połowę zdrowia i szybko je traci, chowa się przed ich wzrokiem na maksymalnie trzy sekundy: za murem, pod pomostem albo na wzniesieniu.
Gdy w pobliżu nie ma wroga, bot przestawia dźwignię, która otwiera krótszą drogę do wrogów. Dwa boty burzą też mur, który zasłania znacznie krótszą drogę, uderzając w niego bronią.

Boty zadające obrażenia wstrzymują swoje mocne ciosy, umiejętności ataku i czary
obrażeń, i odpalają je razem na cel drużyny, by obrażenia spadły naraz, a nie
sączyły się tak, że uzdrowiciel zdąży je cofnąć: najwolniejszy czar idzie
pierwszy, a szybszy o tyle później, o ile jest szybszy. W tym czasie wciąż
wykonują zamachy i rzucają klątwy oraz dolegliwości. Bot czeka na sojuszników
najwyżej cztery sekundy, a na dobicie wroga poniżej 30% zdrowia wcale nie czeka.
Gdy cel jest pod ochronnym zaczarowaniem, jak Protective Spirit lub Aegis, bot
z umiejętnością zdejmującą zaczarowania, jak Strip Enchantment, najpierw je zdejmuje,
a pozostałe wstrzymują dla niego ciosy. Gdy w drużynie nikt nie zdejmuje
zaczarowań, boty zostawiają chronionego wroga i przechodzą do innego, aż
zaczarowanie się skończy.

Ciężko ranny bot, który przegrywa walkę, cofa się za swojego uzdrowiciela lub
do bazy i odpoczywa poza zasięgiem, aż odzyska większość zdrowia.

Bot wskrzesza poległego sojusznika tylko wtedy, gdy wrogowie nie stoją nad ciałem,
a w pobliżu jest więcej jego drużyny niż wrogów, i nigdy wtedy, gdy pobliski wróg
ma na celu samego bota.

Boty robią unik przed mniej więcej połową wymierzonych w nie pocisków, takich jak
Fireball czy strzała z umiejętności ataku, więc zatrzymanie się lub skręt działają
na nie tak samo jak na ciebie.

Boty omijają płonącą ziemię i inne szkodliwe miejsca, gdy obejście nie jest
dużo dłuższe, i wychodzą z takiego, w którym stoją.
Wychodzą też ze szkodliwego obszaru przeciwnika, takiego jak studnia, osłona przeciw nim czy burza, i walczą z jego skraju.

Bot z przerwaniem zachowuje je na rzucania, które mają znaczenie: najpierw
wskrzeszenie albo Upiornego Bohatera przejmującego ołtarz, potem leczenie lub
osłonę, umiejętność elitarną albo mocny cios, taki jak umiejętność ataku lub czar
obrażeń. Wszystko inne, i zwykły cios bronią, przepuszcza. Tak jak gracz, nie
trafia mniej więcej w jedno na cztery takie rzucania.

Bot potrzebuje ludzkiej chwili, ułamka sekundy, by zareagować na to, co się dzieje,
więc szybkie przerwanie lub spóźniony unik mogą go pokonać.

Gdy nikt w twojej drużynie nie wskazał celu, jeden z twoich botów wskazuje wroga,
na którym skupiają się twoje boty, tak jak zrobiłbyś to ty: widzisz znacznik i
nazwę bota, więc możesz się przyłączyć. Wskazanie bota pokazuje tylko, dokąd
zmierzają boty; nadal osłaniają sojusznika i dobijają umierającego wroga. Twoje
wskazanie zawsze wygrywa: każdy bot w drużynie skupia się na twoim celu, żaden
bot nie zastępuje twojego wskazania, a boty wskazują ponownie dopiero, gdy
wskazany cel zginie lub zniknie.

W walce trzech drużyn boty walczą z jedną wrogą drużyną naraz: z tą, która je
atakuje, albo, gdy nikt ich nie atakuje, z najbardziej ranną w zasięgu. Zostają
przy tej drużynie, dopóki inna nie rzuci na nie wyraźnie więcej graczy, i nie
szarżują na świeżą drużynę, gdy inna je atakuje. Cel wskazany przez ich drużynę ma
pierwszeństwo, niezależnie od tego, do której drużyny należy. Liczą się tylko
gracze: stojący w pobliżu duch lub strażnicy drużyny nie sprawiają, że boty się na
nią rzucą.

## Bitwa gildii

W Bitwie gildii boty grają o flagę i Lorda Gildii. Jeden bot z każdej
drużyny, nigdy uzdrowiciel, przynosi flagę drużyny i stawia ją na
stojaku; jeśli zginie, zastępuje go inny. Bot zostawia ci flagę, gdy sam
masz ją zaraz podnieść, i idzie za tobą, gdy ją niesiesz. Boty odsyłają
upuszczoną flagę wroga do domu, gdy w pobliżu nie ma wroga. Ruszają na
wrogiego Lorda Gildii, gdy ich drużyna ma przewagę dwóch lub więcej
graczy, albo po 20 minutach, jeśli ich drużyna nie zadała temu Lordowi
więcej obrażeń, niż wróg zadał ich Lordowi. Gdy twój własny Lord Gildii
zostaje zaatakowany, boty wracają go bronić.

## Arena losowa

Arena losowa nie ma botów: każde miejsce zajmuje prawdziwy gracz i czekasz, aż
w kolejce będzie ich dość.
`;export{e as default};
//# sourceMappingURL=bots-DVgxB3Gl.js.map