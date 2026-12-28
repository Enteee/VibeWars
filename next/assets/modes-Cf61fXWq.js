var e=`# Tryby

Każda mapa gra w jednym trybie. Tryby to pozycje
paska po lewej stronie ekranu głównego. Nikt nie wybiera trybu mapy, ale pozycja
paska, z której hostujesz, decyduje, w jakich trybach grają mapy jej lobby: ![Arena drużynowa](../../../apps/web/public/icons/mode/team-arena.svg) **Arena
drużynowa** Anihilacja, Licznik zabójstw i Anihilacja kapłana, ![Szczyt Bohaterów](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Szczyt Bohaterów**
Wyścig relikwii, Król wzgórza i Punkty kontrolne, a ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** Bitwa gildii. ![Gra prywatna](../../../apps/web/public/icons/mode/hosted-game.svg) **Gra
prywatna** oferuje każdą mapę. ![Arena losowa](../../../apps/web/public/icons/mode/random-arena.svg) **Arena losowa** wybiera mapę za ciebie, a z nią tryb,
ale nigdy Bitwę gildii, Wyścig relikwii, Króla wzgórza ani Punkty kontrolne. Arena
drużynowa losuje jedną ze swoich map na każdy mecz, Szczyt Bohaterów zaczyna od
pierwszej mapy, a tylko Gra prywatna pozwala hostowi wybierać, na liście Mapa nad drużynami. Ekran żadnego innego
trybu nie podaje, która mapa będzie następna: mecz pokazuje ją podczas wczytywania.

Dwóch graczy za restrykcyjnymi sieciami nie może zostać ze sobą dobranych w kolejce, więc kolejka liczy tylko graczy, z którymi możesz zostać dobrany, i to mówi. Pomaga przekaźnik w **Opcje → przekaźnik (TURN)**.

Każda mapa powstała dla określonych rozmiarów drużyn, a tryb gra tylko na mapie
stworzonej dla swojego rozmiaru: 8v8 nigdy nie stłoczy się na arenie zbudowanej dla
1v1. **Rozmiar drużyny** na pasku przechodzi tylko przez rozmiary, którymi gra
pokazany tryb.

| Tryb             | Rozmiary drużyn | Mapa                                           |
| ---------------- | --------------- | ---------------------------------------------- |
| Arena losowa     | 1v1, 2v2, 4v4   | losowana za ciebie, stworzona dla rozmiaru     |
| Arena drużynowa  | 2v2, 4v4, 8v8   | losowana na każdy mecz, stworzona dla rozmiaru |
| Szczyt Bohaterów | 8v8             | jego mapy po kolei, aż do Sali                 |
| GvG              | 8v8             | Guild Hall Isle                                |
| Gra prywatna     | dowolny         | host wybiera stworzoną dla rozmiaru            |

W Bitwie gildii, Wyścigu relikwii, Królu wzgórza i Punktach kontrolnych cel poza
ekranem lub pod interfejsem dostaje konturową strzałkę przy krawędzi ekranu: stojak
lub kapliczka w kolorze właściciela, szara, gdy nie ma właściciela, ołtarz w złocie.
Wypełniona strzałka gracza rysuje się na niej.

Na polu każdy cel pokazuje swój stan. Flaga to sztandar w kolorze swojej drużyny z
kształtem swojej drużyny; relikwia to kamienna urna, której klejnot świeci w kolorze
niosącego, z kształtem jego drużyny na urnie. Niosący ma pod sobą pierścień w kolorze
swojej drużyny, a upuszczona flaga lub relikwia leży na boku w pulsującym pierścieniu.
Stojak flagi jest z szarego kamienia, dopóki jest pusty; utrzymywany, jego gniazda
świecą w kolorze utrzymującego, a łuk wokół niego wypełnia się zgodnie z ruchem
wskazówek zegara aż do premii co 2 minuty. Wierzch ołtarza jest szary, dopóki nikt go
nie utrzymuje, i świeci w kolorze utrzymującego z jego kształtem z przodu. Kapliczka
wskrzeszenia każdej drużyny świeci w jej kolorze i kształcie. Pierścień błyska ze
stojaka, gdy jego łuk się wypełni, z ołtarza, gdy zmieni się utrzymujący, i z
kapliczki, gdy przywraca swoich poległych. Jeśli w systemie masz włączone ograniczenie
ruchu, nic się nie kołysze, nie oddycha ani nie błyska.

Mecz zaczyna się od zatrzymania każdej drużyny razem w jej strefie startowej: możesz chodzić po niej, gdzie chcesz, i używać dowolnej umiejętności, więc przygotuj zaczarowania, postawy, duchy lub osłony, zanim otworzą się wrota; druga drużyna jest zatrzymana daleko, we własnej strefie startowej. Energia i Zdrowie odnawiają się, gdy czekasz, a boty też się przygotowują. Migocząca ściana wokół strefy startowej twojej drużyny pokazuje, jak daleko możesz zajść. Wiersz u góry liczy graczy, którzy wczytali mecz. Gdy wczytają go wszyscy, odlicza 10 sekund i mecz się zaczyna, a z nim jego zegar. Na gracza, który nie wczytał go po 20 sekundach, się nie czeka: odliczanie zaczyna się bez niego, a on wciąż może dołączyć później.

## Anihilacja

**Pokonaj wszystkich wrogów.** Polegli leżą, dopóki sojusznik ich nie wskrzesi, a
każda śmierć kosztuje morale. Wybij drugą drużynę, aby wygrać. Po 8 minutach wygrywa
drużyna, której zostało najwięcej morale.

Grają w nią Canyon, Crossroads i Long Hall oraz dwie małe areny mniej więcej wielkości
Canyonu: **Sandstone Steps** (1v1, 2600x1940), tarasowe pustynne miasteczko z zagłębionym
dziedzińcem ze studnią, dachami nad ulicami i otwieranym dźwignią przejściem pod nimi; oraz
**Frozen Crossing** (2v2, 2600x1940), zamarznięta rzeka między dwoma wysokimi brzegami, przez
którą przechodzi się po kamieniach brodu albo po moście z pni, którego środkową deskę podnosi
dźwignia. Dla większych drużyn: **Ashen Courtyard** (4v4, 5120x3840), spalony dziedziniec
otoczony murem, z gankami na murach i wieżami w górze oraz zagłębionym dziedzińcem ze studnią
w dole, a broną bramy steruje się z murów; oraz **Moss Vale** (8v8, 5000x2600), tarasowa
dolina przecięta na pół głęboką młynówką, przez którą można przejść tylko mostem
zwodzonym, przez młyn albo przejściem pod nim. **Canthan Terraces** (1v1, 2400x2100) jest mała, ale
stroma: pola
ryżowe wspinają się po zboczu do zrujnowanej pagody, a pod nimi biegnie zalany
przepust, który dźwignia śluzy otwiera jako trzecią drogę do środka. **Sunken Bastion** (2v2,
2700x1900) jest mała,
ale wysoka: na wpół zalana forteca, której dziedziniec przecina fosa; przechodzi się
przez nią zwodzonym mostem poruszanym dźwignią na każdym brzegu, chodnikiem na
murach wzdłuż północnej kurtyny albo przez zalaną piwnicę pod spodem.
A dla większych drużyn: **Shiverpeak Pass** (4v4, 5100x3450), ośnieżona
przełęcz górska przecięta przepaścią, przez którą przechodzi się mostem linowym
między dwiema skalnymi półkami, przyciąganym dźwignią na każdej z nich, jaskinią
pod nią albo wokół jej krańca, gdy rozbije się tam lodową ścianę;
oraz **Elonian Plateau** (8v8, 5520x3360), pustynny płaskowyż z czterema
stołowymi górami wokół suchego koryta kanionu: windy na czas wjeżdżają na
trzy z nich, naturalny łuk łączy dwie północne, a pod środkowym grzbietem
biegnie przejście, którego kratę otwiera dźwignia na górze.

## Licznik zabójstw

**Najwięcej zabójstw w 3 minuty.** Polegli wracają na swój spawn po 8 sekundach, a
śmierć nie kosztuje morale. Pierwsza drużyna z 15 zabójstwami wygrywa od razu. Po
upływie czasu wygrywa więcej zabójstw; przy równej liczbie jest nagła
śmierć: bez zegara, a następne zabójstwo wygrywa.

Gra w niego Ember Pits: strumienie lawy z kamiennymi mostami, tunel lawowy, winda
na dźwignię na bazaltową kolumnę i otwory parowe, dla każdego rozmiaru drużyny.

## Anihilacja kapłana

**Pokonaj wszystkich wrogów i ich kapłana.** Każda drużyna ma Kapłana na kapliczce
za swoim spawnem. Nigdy się nie rusza ani nie atakuje, ale leczy każdego obok siebie,
także wrogów. Co 2 minuty drużyna, której kapłan żyje, odzyskuje poległych na
kapliczce, z pełnym Zdrowiem i Energią. Zabij najpierw kapłana, a druga drużyna
zostanie na ziemi.

Drużyna przegrywa, gdy wszyscy jej gracze i jej kapłan nie żyją. Po 12 minutach
wygrywa najwięcej morale.

Gra w nią Jungle Ruins (od 2v2 do 8v8, 5400x2800): zarośnięte ruiny świątyni
przecięte rzeką w dżungli. Przebrnij przez bród, przejdź po moście z bali, wespnij
się na schodkową piramidę pośrodku albo skorzystaj z ukrytego przejścia pod nią,
gdy dźwignia na jednym z dziedzińców otworzy jego drzwi; mury z pnączy można
wyciąć.

## Bitwa gildii

**Zabij wrogiego Lorda Gildii**, 8 na 8. Każda baza leży za murem z dwiema bramami;
Lord Gildii stoi w tylnej części swojej komnaty i strzela z łuku do każdego wroga,
którego widzi. Każdej bazy strzegą strażnicy: Rycerze i Ochroniarz przy lordzie,
Łucznik w tylnej części komnaty, Piechur i Łucznik przy każdej bramie. Walczą
z wrogami w pobliżu posterunku i wracają na niego. Dopóki Ochroniarz żyje, jego lord
otrzymuje o 20% mniej obrażeń, więc zabij go pierwszego. Co 2 minuty kapliczka
każdej drużyny przywraca jej poległych.

Każda drużyna ma w bazie **flagę**, a **stojak flagi** jest pośrodku. Obierz swoją
flagę na cel i naciśnij **Space**, aby ją podnieść; zanieś ją do stojaka, obierz
stojak na cel i naciśnij **Space**, aby ją postawić. Niosący porusza się o ćwierć
wolniej i nie może atakować ani używać umiejętności ataku. Przechodzi przez własną
drużynę, ale wróg wciąż go blokuje. Upuszcza flagę, gdy zginie, zmieni broń lub naciśnie
**Upuść flagę** nad paskiem Zdrowia, a flaga zostaje tam, gdzie spadła, dopóki ktoś do
niej nie dotrze. Twoja drużyna podnosi ją stamtąd. Wróg, który do niej dotrze,
odsyła ją do domu. Postawienie swojej flagi na stojaku odsyła stojącą tam flagę
wroga do domu. Co 2 minuty, przez które twoja flaga utrzymuje stojak, twoja drużyna
zyskuje 10% morale.

Drużyna, której Lord Gildii zginie, przegrywa od razu, tak samo jak drużyna, której
wszyscy gracze nie żyją przy najniższym morale. Po 28 minutach wygrywa drużyna, która
zadała najwięcej obrażeń wrogiemu Lordowi Gildii; remis to przegrana obu drużyn, bo
remisów nie ma.

Tablica wyników pokazuje zdrowie każdego Lorda Gildii, najpierw twojego, oraz zegar.
Pod nią wiersz wymienia, kto niesie flagę. Premia wyskakuje jako „Premia morale! +10%”
albo „Premia morale wroga”. Na kompasie ♛ oznacza każdego Lorda Gildii, ⚑ każdą flagę,
a ◎ stojak.

Gra w nią Guild Hall Isle (8v8, 6000x2600): wyspa na morzu. Każdy Guild Lord stoi na szczycie sali, za wałem; na zewnątrz wychodzi się przez bramę, po wale albo wzdłuż pomostu. Drzwi bramy otwiera dźwignia na wale wroga. Stojak na flagę stoi na podwyższeniu pośrodku.

## Wyścig relikwii

**Zanieś relikwię na ołtarz.** Każda drużyna ma **relikwię** w swojej bazie, a
**ołtarz** jest pośrodku, tak samo daleko od obu baz, trasą północną lub południową;
na kompasie ołtarz to ◆. Obierz swoją relikwię na cel i naciśnij **Space**, aby ją
podnieść. Zanieś ją na ołtarz, a od razu zdobędziesz punkt, a relikwia wróci do twojej
bazy. Każdy punkt jest ogłaszany fanfarą, która wznosi się przy waszych i opada przy ich punktach. Niosący porusza się o ćwierć wolniej i nie może atakować ani używać umiejętności ataku. Przechodzi przez własną
drużynę, ale wróg wciąż go blokuje. Upuszcza relikwię, gdy zginie lub naciśnie
**Upuść relikwię** nad paskiem Zdrowia, a relikwia zostaje tam, gdzie spadła, dopóki
ktoś do niej nie dotrze. Twoja drużyna podnosi ją stamtąd. Wróg, który do niej dotrze,
odsyła ją do domu. Relikwii wroga w jego bazie nie wolno ci dotykać.

Polegli leżą, dopóki sojusznik ich nie wskrzesi, a każda śmierć kosztuje morale. Wybij
drugą drużynę, aby wygrać od razu. Po 8 minutach wygrywa drużyna z większą liczbą
punktów; równa liczba to remis. Zabójstwa nie dają punktów.

Tablica wyników pokazuje punkty, najpierw wasze, oraz zegar. Pod nią wiersz dla każdej
relikwii mówi, gdzie jest: \`✦ Nazwa\` u niosącego, \`✦ upuszczona\` na ziemi lub \`✦ w bazie\`.

Boty też biegają z relikwią: najbliższy twojej relikwii idzie po nią, chyba że sam
właśnie ją podnosisz. Pierwszy idzie bot poza walką; gdy wszystkie walczą, najbliższy
porzuca walkę dla relikwii, więc pat przy ołtarzu nigdy nie zatrzymuje punktowania.
Uzdrowiciel lub ciężko ranny bot idzie tylko wtedy, gdy nikt inny nie może, i nigdy
z walki. Najbliższy upuszczonej relikwii wroga odsyła ją do domu, a reszta czeka przy
ołtarzu. Bot niosący twoją relikwię idzie prosto na ołtarz; pozostałe opuszczają
relikwię tylko po to, by walczyć z wrogiem w zasięgu czaru.

Gra w niego Broken Tower (4v4 i 8v8, 5400x2800): przewrócona wieża na wzgórzu w wyżynach. Wejdź schodami tarasów z gruzu do ołtarza na kikucie wieży albo przejdź piwnicą pod wzgórzem, gdy dźwignia na tarasie otworzy jej drzwi; ściany z gruzu można rozbić. Obok każdej ściany z gruzu jest brona, otwarta, dopóki ktoś stoi na jej płycie naciskowej.

### Cinder Sanctum

Wyścig relikwii Szczytu Bohaterów gra się tu na odwrót. Każda baza przechowuje relikwię
swojej drużyny i jej Upiornego Bohatera, a ołtarza nie ma. **Zabierz relikwię wroga
z jego bazy i zanieś ją do własnego Upiornego Bohatera**, aby zdobyć punkt. Duch musi
żyć i zostaje na swoim posterunku. Nie możesz nieść własnej relikwii: podniesienie jej
tam, gdzie spadła, odsyła ją do domu. Drużyna **z przewagą 3 punktów wygrywa od razu**.
Po 8 minutach wygrywa najwięcej punktów, a remis przypada drużynie, która zdobyła punkt
ostatnia. Każda baza co 2 minuty przywraca swoich poległych i swojego ducha. Boty idą
razem po relikwię wroga i przynoszą ją do domu.

Cinder Sanctum (8v8, 5600x2800) w to gra: świątynia na zboczu wulkanu między dwiema rzekami lawy. Przejdź mostem albo groblą do sanktuarium na jego dziedzińcu; dźwignia na dziedzińcu otwiera ukryte przejście pod sanktuarium, a ściany z popiołu da się rozbić. Lawa parzy.

## Król wzgórza

**Zaprowadź Upiornego Bohatera na ołtarz i utrzymaj go.** Każda drużyna ma w bazie
**Upiornego Bohatera**, ducha walczącego toporem, którym nikt nie gra. **Ołtarz** jest
pośrodku, tak samo daleko od obu baz. Na **Threefold Keep** walczą o niego trzy drużyny
(dwie, gdy nie ma wolnej trzeciej) na wieży otoczonej murem twierdzy. Maksymalnie
12 punktów na drużynę, a jeśli każdy wróg ma -60% morale, wygrywasz od razu. **Sala
Bohaterów** (8v8, 5000x4400), mapa kończąca Szczyt Bohaterów, to złota sala dla trzech drużyn:
ołtarz stoi na podwyższeniu z filarami i sześcioma schodami, na cokole z galerią między każdą
parą baz, a z każdej bazy pod posadzką biegnie krypta w górę do cokołu. Drzwi krypt są na
początku zamknięte, a dźwignia dowolnej drużyny otwiera wszystkie trzy.
Obierz ducha na cel **kliknięciem prawym przyciskiem** i naciśnij **Space**, aby kazać mu
za sobą iść: idzie z tobą i walczy z tym, z czym ty. Naciśnij Space na nim ponownie, a
zostanie tam, gdzie stoi, walcząc z każdym wrogiem, który się zbliży. Jeśli zginiesz
lub odejdziesz, zostaje. Gdy masz ducha na celu, jego ramka mówi, za kim idzie albo że
stoi. Komunikat mówi, za kim idzie twój Upiorny Bohater, ilekroć to się zmieni, a nazwa
nad jego głową pokazuje jego przewodnika.

Twój duch ma 640 Zdrowia i walczy toporem za pomocą **Cyclone Axe**, **Disrupting Chop**
i **Swift Chop**, idąc za tobą lub stojąc. Jest tym silniejszy, im wyżej jesteś na
Szczycie: poziom 24 na Threefold Keep, 28 w Sali Bohaterów. **Zabij ducha drugiej
drużyny**, a każdy członek twojej drużyny dostanie **+10% premii morale**, która najpierw
kasuje karę za śmierć i nigdy nie przekracza +10%. Zabij go ponownie po powstaniu, a
dostaniesz ją znowu.

Zaprowadź go na ołtarz lub za niego, a wejdzie na ołtarz i na nim zostanie. Walczy tam
z każdym wrogiem obok, ale nigdy za nim nie zejdzie. Duch na ołtarzu sam go przejmuje:
5 sekund stania w miejscu, z wypełniającym się paskiem rzucania, bez walki. Przerwanie
lub powalenie ucina przejmowanie, a zaczyna się ono od nowa, gdy duch znów może. Może
przejąć ołtarz tylko wtedy, gdy nikt go nie utrzymuje albo gdy duch utrzymującego nie
żyje. Gdy przejęcie się kończy, ołtarz należy do twojej drużyny.

Drużyna utrzymująca ołtarz zdobywa punkt za każde 30 sekund jego utrzymania, nawet gdy
jej duch nie żyje, dopóki inna drużyna go nie przejmie. Każdy punkt jest ogłaszany, tak
jak zdobycie relikwii. Martwy duch powstaje w swojej bazie 2 minuty później i zostaje na
miejscu, tu i w Wyścigu relikwii. W Punktach kontrolnych powstaje z następną falą bazy. Na
mapie z kapłanami powstaje natomiast z następną falą kapłana, ale tylko gdy kapłan jego
drużyny żyje. Na każdej innej mapie martwy duch pozostaje martwy, a jego +10% można zdobyć
tylko raz. Nie jest graczem: jego śmierć nie kosztuje morale i nie liczy się do wybicia.

Polegli leżą, dopóki sojusznik ich nie wskrzesi, a każda śmierć kosztuje morale. Wybij
drugą drużynę, aby wygrać od razu. Po 8 minutach wygrywa drużyna z większą liczbą
punktów; równa liczba to remis. Zabójstwa nie dają punktów.

Tablica wyników pokazuje punkty, najpierw wasze, oraz zegar.

Boty też idą na ołtarz: gdy twoja drużyna go nie utrzymuje, bot najbliższy twojemu
Upiornemu Bohaterowi prowadzi go, chyba że sam właśnie masz to zrobić; uzdrowiciel lub
ciężko ranny bot idzie tylko wtedy, gdy nikt inny nie może.
Prowadzi ducha na ołtarz i każe mu tam zostać, a reszta czeka przy ołtarzu. Bot
prowadzący ducha nie zatrzymuje się po drodze na walkę; pozostałe opuszczają ołtarz
tylko po to, by walczyć z wrogiem w zasięgu czaru. Gdy twoja drużyna nie utrzymuje
ołtarza, każdy bot najpierw zabija Upiornego Bohatera drugiej drużyny, gdy tylko
stanie on na ołtarzu w ich zasięgu: to jedyny wróg, który nie pozwala twojemu duchowi go
przejąć.

Gra w niego Threefold Keep (4v4 i 8v8, 5000x4400): twierdza na wzgórzu w wyżynach, dla trzech drużyn. Wejdź na chodnik obronny schodami obok swojej bramy i przejdź groblą na wzgórze, a potem wespnij się do ołtarza na wieży. Dźwignia na każdym dziedzińcu otwiera wszystkie trzy bramy, przejścia pod murem.

## Punkty kontrolne

**Utrzymuj kapliczki.** Mapa ma pięć **kapliczek**: po jednej przy każdej bazie i trzy
pomiędzy, środkowa na otwartej przestrzeni. Stań na kapliczce, aby ją przejąć. Każdy
członek twojej drużyny na niej to **pip**, twój Upiorny Bohater cztery; zwierzęta, słudzy
i duchy nie liczą się. Z czterema pipami neutralna kapliczka jest twoja po 8 sekundach,
z dwoma po 16, samemu po 32; więcej niż cztery nie przyspiesza. Wrogowie na niej znoszą
twoje pipy jeden do jednego: trzech twoich przeciw dwóm przejmuje przy jednym pipie, w
32 sekundy, ośmiu przeciw dwóm przy czterech, a równe pipy ją wstrzymują. Przy trzech
drużynach najsilniejsza przesuwa ją o swoje pipy pomniejszone o sumę pipów pozostałych
dwóch; jeśli te dwie mają przewagę, nikt nie przejmuje, a kapliczka, którą ktoś posiada,
tylko opada do neutralnej. Kapliczka innej drużyny najpierw opada do neutralnej, a potem
wypełnia się dla ciebie, więc jej zdobycie trwa dwa razy dłużej. Odejdź, a jej postęp
zostanie tam, gdzie był; twoja kapliczka pozostaje twoja, dopóki wróg jej nie przejmie.
Kapliczki pokazują się na kompasie jako □ w kolorze właściciela, migając w kolorze
przejmującego, gdy któraś jest przejmowana. Poza ekranem strzałka na krawędzi wskazuje
każdą, ze znakiem właściciela i tym, jak daleko zaszło przejmowanie.

Co 30 sekund każda kapliczka twojej drużyny zdobywa punkt, a komunikat i dźwięk ogłaszają, ile zdobyła każda strona. Co 60 sekund zegara meczu polegli twojej drużyny powstają na kapliczce twojej bazy z pełnym Zdrowiem i Energią, nawet jeśli stoi tam wróg, chyba że ich morale jest na najniższym poziomie. Każda śmierć kosztuje morale, a duch powstaje z tą samą falą, w swoim miejscu.
Zdobądź **20 punktów przewagi** nad każdą inną drużyną, aby wygrać od razu. Wybicie nie
kończy meczu, ale drużyna, której wszyscy gracze wyszli, odpada. Po 8 minutach wygrywa
drużyna z większą liczbą punktów; przy równej liczbie ta, która trzyma więcej kapliczek,
potem drużyna, która ostatnia była sama na prowadzeniu, a jeśli żadna nigdy nie była,
jest remis. Zabójstwa nie dają punktów.

Każda kapliczka to kamienny cokół z kryształowym naczyniem, w pierścieniu na ziemi,
który pokazuje, gdzie stanie się liczy. Niczyja kapliczka jest nieoświetlona i szara w
bladym kamiennym pierścieniu. Gdy drużyna ją przejmuje, naczynie napełnia się od dołu
kolorem tej drużyny, wznosi się z niego promień światła, a łuk wokół pierścienia
pokazuje postęp; opróżnianie opróżnia je w ten sam sposób. Gdy drużyny na niej
znoszą się nawzajem, nic się nie rusza: brzeg naczynia i pierścień zmieniają się w pasy
ich kolorów pod ✕. Kapliczka z właścicielem świeci w jego kolorze, powoli pulsując, z
miękką poświatą wewnątrz pierścienia, i rozbłyska, gdy zmienia właściciela. Kolor nigdy
nie jest jedyną wskazówką: znak twojej drużyny to ●, wroga ▲, a trzeciej drużyny ◆, z
przodu kapliczki, którą drużyna posiada, i nad tą, którą przejmuje. Tablica wyników
pokazuje punkty, najpierw wasze, oraz zegar.

Boty rozchodzą się po kapliczkach, których twoja drużyna jeszcze nie posiada, i stoją
na nich, aż zostaną przejęte. Wróg w zasięgu czaru ich nie odciąga: wchodzą na kapliczkę
w zasięgu i walczą z niej.

Gra w nie Scarred Earth (4v4 i 8v8, 5400x2800): pole bitwy usiane kraterami o zmierzchu. Kapliczki stoją na zniszczonych wieżach oblężniczych, środkowa na pomoście wielkiej wieży, każda obok krateru; dźwignie na wieżach otwierają dwa okopy pod polem, a zniszczone palisady można rozbić.

W Szczycie Bohaterów gra w nie The Warden's Gallery (8v8, 5200x2500): słoneczna galeria rzeźb pod świetlikami. Środkowa kapliczka stoi na szczycie wielkiego cokołu, a każda drużyna ma trzy przy swoim przedsionku, jedną na cokole; dźwignie na wielkim cokole otwierają dwie krypty pod posadzką, a przewrócone posągi można rozbić.

## Lobby drużyny

Hostowane lobby nie rozpoczyna meczu, gdy wszyscy są gotowi. Najpierw otwiera Lobby drużyny, gdzie każda strona wspólnie wybiera jeden build drużyny, a potem rozdziela jego postacie. Na Szczycie Bohaterów i w GvG strona ma rozmiar drużyny trybu (8), który **Rozmiar drużyny** na pasku bocznym pokazuje jako zablokowany. Na Arenie drużynowej lider grupy wybiera strzałkami 2v2, 4v4 lub 8v8, gdy grupa nie jest w kolejce, a reszta grupy widzi go zablokowany. Zaczyna od rozmiaru ostatnio wybranego przez lidera na Arenie drużynowej, początkowo 4v4. Grupa nigdy nie wybiera rozmiaru mniejszego niż liczba jej graczy, a grupa z tyloma graczami, ile wynosi rozmiar, nie przyjmuje nikogo więcej („Grupa jest pełna”). Dwie grupy spotykają się tylko przy tym samym rozmiarze, a okno ikony kolejki na górnym pasku go podaje: „Arena drużynowa 2v2”. W Grze prywatnej host ustawia strzałkami rozmiar drużyny, 1v1 do 8v8, przed Lobby drużyny, a obie strony grają dokładnie tyloma; Lobby drużyny nie pokazuje Rozmiaru drużyny. Gość widzi rozmiar hosta, zablokowany. Lista map hosta, nad drużynami, pokazuje tylko mapy stworzone dla tego rozmiaru, a rozmiar nieodpowiedni dla mapy przenosi lobby na pierwszą pasującą mapę. Nigdy nie schodzi poniżej liczby graczy strony, a strona z tyloma graczami, ile wynosi rozmiar drużyny, nie przyjmuje nikogo więcej. W 1v1 lista obejmuje wszystkie twoje postacie, z członkami drużyn opisanymi nazwą ich drużyny, z oznaczoną aktywną: kliknij jedną, aby nią grać.
**Opuść** przy twojej drużynie zdejmuje cię z niej bez opuszczania lobby.
Grupa na Arenie drużynowej, Szczycie Bohaterów lub w GvG ([Hostuj mecz lub
dołącz](getting-started.md#hostuj-mecz-lub-dołącz)) dostaje Lobby drużyny tylko ze swoją stroną,
o rozmiarze drużyny trybu (wybrany rozmiar Areny drużynowej, 8 dla pozostałych), niezależnie od liczby osób w grupie,
w chwili, gdy jej host otworzy tryb; miejsca, których nikt nie zajmie, grają boty, a grupa staje w kolejce, gdy lobby się skończy.
Pasek zostaje obok, z rozmiarem drużyny: każda inna pozycja na nim opuszcza Lobby drużyny i otwiera tę pozycję.
W kolejce możesz przeglądać inne tryby: grupa zachowuje swój tryb i rozmiar, dopóki nie opuści kolejki. Na Arenie drużynowej i w GvG grupa, która czekała 30 s, gra rozgrzewki z botami, wciąż w kolejce, dopóki nie znajdzie się drużyna ([rozgrzewki](getting-started.md#hostuj-mecz-lub-dołącz)).
Gdy wszyscy z grupy opuszczą rozgrzewkę, kończy się ona i nowa nie zaczyna się sama: host naciska **Zacznij rozgrzewkę teraz**, by zagrać kolejną.
Każdy etap kończy się, gdy wszyscy w Lobby drużyny są gotowi, bez względu na to, ile to trwa: nie ma zegara. Głosowanie i zajęcie miejsca oznaczają gotowość.

![Arena drużynowa: strzałki rozmiaru drużyny u dołu paska i drużyna twojego lobby, do której dołączasz](../img/team-arena-1.png)

![Po dołączeniu: jesteś w swojej drużynie jako gospodarz, jeszcze niegotowy](../img/team-arena-2.png)

**Głosowanie.** Każdy po danej stronie może zaproponować build drużyny dokładnie rozmiaru tej strony, po jednej propozycji. Twoje buildy drużyn otwierasz z karty **Twoje buildy drużyn** po prawej: szukaj po nazwie i kliknij jeden, aby go zaproponować, albo ponownie swój zaproponowany, aby go wycofać. **Edytuj** obok każdego otwiera go w Kreatorze drużyn, a ty zachowujesz swoje miejsce: Zapisz lub Wstecz wraca do lobby, a zapisanie zaproponowanego buildu proponuje go ponownie w obecnej postaci. Esc zamyka szufladę. Na liście są tylko twoje buildy drużyn tego rozmiaru i bez problemów; szuflada mówi, ile innych rozmiarów pomija. Każdy może zagłosować na propozycję swojej strony, także własną, albo na kartę **Losowo**, zawsze ostatnią, nawet gdy nikt nic nie zaproponował. Za nią karta **Nie głosowali** pokazuje, kto po twojej stronie jeszcze nie zagłosował. Każda propozycja to karta pokazująca jej nazwę, kto ją zaproponował, każdego członka trzymającego broń, z jego umiejętnościami, oraz inicjały głosujących: kliknij kartę, aby zagłosować, albo inną, aby zmienić głos; głosu nie można cofnąć. Nic nie jest proponowane za ciebie: menu służy tylko do tworzenia i edycji buildów drużyn. Nowa propozycja zastępuje twoją poprzednią, a głosy na nią wracają do zera. Wygrywa najwięcej głosów. Przy remisie decyduje głos kapitana: hosta po stronie hosta, a po drugiej tego, kto dołączył najwcześniej. W przeciwnym razie jedna z remisujących jest wybierana losowo. Jeśli wygra karta Losowo albo strona nie ma gracza, strona gra losową gotową drużyną swojego rozmiaru, taką jaką zaczynasz w Kreatorze drużyn; strona jednoosobowa gra losowym buildem startowym. Grupa w kolejce, której plan drużyny nie zostanie przyjęty (brakujące miejsce, niedozwolony build), również gra losową gotową drużyną i dowiaduje się o tym na początku meczu. Każda strona losuje własną, więc obie mogą grać tą samą. Żadna strona nie widzi propozycji, głosów ani wyboru drugiej.

**Zajmowanie.** Postacie wybranego buildu to miejsca, każde to postać trzymająca broń nad swoimi umiejętnościami: kliknij wolne miejsce, aby je zająć, albo inne wolne, aby się przesiąść, kto pierwszy, ten lepszy, po jednym. Karta **Nie wybrali** za miejscami pokazuje, kto jeszcze nie ma miejsca. Zajmowanie czeka, aż każdy gracz będzie miał miejsce, a resztą grają boty, pod nazwą swojej postaci. Potem zaczyna się mecz, albo grupa staje w kolejce.

Kto wyjdzie w trakcie Lobby drużyny, zostawia swoją postać botowi, więc strona zachowuje rozmiar, a etap już na niego nie czeka. Na kogoś, kto straci połączenie, etap czeka 30 sekund, a potem uznaje go za tego, kto wyszedł. Kto wtedy dołączy, tylko ogląda.

Po meczu drużynowym z kolejki zwycięzcy sami wracają do kolejki po 20 sekundach, a przegrani (także przy remisie) wracają do menu; mecz lobby z kodem przywraca wszystkich do lobby. Przycisk pod wynikiem pomija oczekiwanie albo, dla zwycięzców, wychodzi bez ustawiania się w kolejce.
Zwycięzcy Areny drużynowej zachowują na następny mecz build drużyny i miejsce każdego gracza, bez lobby drużyny, chyba że grupa od tego czasu się zmieniła: ktoś wyszedł, jest nieobecny albo dołączył. Wtedy wybierają drużynę od nowa.
Jeśli twoja drużyna nie wygrała, Zatrzymaj wstrzymuje to odliczanie, żebyś mógł przeczytać wynik; przycisk zabierze cię dalej, gdy będziesz gotowy.

## Szczyt Bohaterów

Szczyt Bohaterów z kolejki to wspinaczka po mapach GW1, w ich kolejności: Elite Zaishen Battle, The Underworld, Fetid River, Burial Mounds, Unholy Temples, Forgotten Shrines, Golden Gates, The Courtyard, Antechamber, (The Vault,) potem Sala Bohaterów. Są w nim tylko mapy już zbudowane, więc dziś to dziewięć rund: The Hollow Deep (Anihilacja), Blackwater Ford (Anihilacja kapłana), Barrow Field (Anihilacja kapłana), Cinder Sanctum (Wyścig relikwii, zamiast Unholy Temples), Mosslit Cairns (Punkty kontrolne, zamiast Forgotten Shrines), The Brazen Causeway (Anihilacja kapłana), Threefold Keep (Król wzgórza), The Warden's Gallery (Punkty kontrolne, zamiast Antechamber), a potem Sala Bohaterów. Gdy szukasz drużyny, ikona kolejki na górnym pasku mówi, gdzie jesteś, \`Szczyt Bohaterów · runda 2\`, a okno Lobby pokazuje mapę tej rundy. Spotykasz tylko drużynę na tej samej rundzie i czekasz na nią tak długo, jak trzeba: żadne boty nie wypełniają miejsca. Jedyny wyjątek: od rundy 2 drużyna sama na swojej rundzie przez 60 sekund może przeskoczyć dalej. Spotyka drużynę czekającą na dowolnej późniejszej rundzie przed Salą, obie grają na mapie późniejszej drużyny, a zwycięzca idzie dalej stamtąd. Runda na mapie stworzonej dla trzech drużyn czeka na trzy; dwie drużyny, które czekały na trzecią 30 sekund, grają ze sobą, tak samo jak dwie, których trzecia nigdy nie pojawi się w lobby. Wygraj, a grupa po 20 sekundach sama wspina się na następną mapę; wygraj w Sali, a zostajesz, aby jej bronić. Przegraj albo opuść mecz przed końcem, a następny Szczyt zaczniesz od rundy 1; tak samo przy opuszczeniu kolejki lub grupy. Mecz przegrany przez wyjście hosta zachowuje twoją rundę.

Sala losuje jeden z trzech trybów na każdy mecz: Król wzgórza, Wyścig relikwii lub Punkty kontrolne, dla dwóch lub trzech drużyn. Przy dwóch trzecia baza pozostaje zamknięta, a wraz z nią punkty kontrolne na jej dwóch galeriach. Mecz w Sali trwa 11 minut i wygrywa najwięcej punktów; Punkty kontrolne kończą się też wcześniej przy przewadze 20. Śmierć nie kosztuje morale. Polegli wracają razem w swojej bazie co pełną minutę zegara meczu, więc wybita drużyna nie jest pokonana, ale drużyna, której wszyscy gracze wyszli, odpada. W Królu wzgórza drużyna utrzymująca ołtarz punktuje dalej po śmierci swojego ducha, dopóki inna drużyna go nie przejmie, a jej polegli wracają na ołtarz. Remis przypada drużynie, która punktowała ostatnia, a w Punktach kontrolnych drużynie z najnowszym zabójstwem.

**Skarbiec.** Sala tworzy się tylko co 12 minut według zegara UTC, o :00, :12, :24, :36 i :48. Do tego czasu twoja grupa czeka w Skarbcu: ikona kolejki pokazuje czas do następnego otwarcia i to, kto utrzymuje Salę. Przy każdym otwarciu posiadacz spotyka do dwóch pretendentów, a jeśli nikt jej nie utrzymuje, spotyka się do trzech pretendentów. Biorą udział tylko grupy czekające przed otwarciem, a te ponad dostępne miejsca czekają na następne. Posiadacz bez przeciwników zachowuje Salę i czeka, bez doliczonej wygranej; samotny pretendent też czeka. Gdy grupa wygra Salę, każda otwarta gra mówi, kto ją teraz utrzymuje: jej lider albo tag gildii, gdy ma go ponad połowa grupy.

Każda wspinaczka zaczyna się od **Elite Zaishen Battle**, bez kolejki: twoja grupa przeciw sześciu Zaishenom granym przez boty (2 Mnichów, Elementalista i 3 innych). Toczy się na ceremonialnej arenie (8v8, 5400x2400): schodkowe trybuny na północy i południu, posągi na cokołach na zagłębionej płycie i podziemia pod każdą trybuną, których bronę otwiera dźwignia na przeciwległej trybunie. Zegar rusza, gdy któreś z was przekroczy linię startu na środku areny lub padnie pierwszy Zaishen, zależnie od tego, co nastąpi wcześniej. Zabij wszystkich sześciu w mniej niż 30 sekund, a grupa zacznie z +10% morale; poniżej 60, +8%; poniżej 80, +6%; poniżej 100, +4%; poniżej 120, +2%; wolniej nic. Wygraj, a grupa sama ustawi się w kolejce do pierwszej mapy. Zostań wybity lub miej jeszcze żywego Zaishena po upływie limitu 8 minut, a wspinaczka się kończy.

Każda wygrana we wspinaczce daje **sławę**: 1, 2, 3, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36 za pierwsze trzynaście, potem po 40, najwyżej 300 dziennie (dzień zmienia się o 15:00 UTC). Elite Zaishen Battle jej nie daje. Twoja łączna sława wyznacza **rangę bohatera**, od 1 przy 25 sławy do 15 przy 100 000, pokazaną jako ★ i liczba obok nazwy. Opcje > gracz pokazuje obie. Obie są przechowywane na twoim urządzeniu.

Twoje morale przechodzi przez całą wspinaczkę: kara za śmierć lub premia, z którą kończysz wygraną mapę, jest tą, z którą zaczynasz następną, od −60% do +10%. Wspinaczka, która się kończy, lub gracz dołączający w jej trakcie zaczyna od 0. Pamięta je twoja karta, dopóki jej nie zamkniesz.

Drużyna wybiera raz, w Lobby drużyny swojej pierwszej mapy, i zachowuje build drużyny oraz miejsca do końca wspinaczki: po wygranej znów staje w kolejce bez głosowania i zajmowania. Kto wyjdzie w trakcie wspinaczki, zwalnia miejsce, ale nie jego build. Nowy członek grupy między mapami zajmuje tylko wolne miejsca (**Wolne: build Mnich**) i gra buildem tego miejsca; wolne miejsce, którego nikt nie zajmie, należy do bota. Przegrana zaczyna od nowa: następna wspinaczka znów głosuje. Tak samo przejście za hostem do innej grupy, której host nie może poręczyć za starą wspinaczkę. Rundę pamięta host twojej grupy, i tylko do zamknięcia karty. Lobby Szczytu Bohaterów, do którego dołączono kodem, gra na mapie rundy 1.

Grupa mniejsza niż 8 staje w kolejce z botami na pustych miejscach, używając swojego buildu drużyny, ale strona zawsze ma co najmniej jednego człowieka, a żadna drużyna botów nigdy nie jest przeciwnikiem. Jeśli ostatni człowiek strony opuści mecz, ta strona się poddaje, a jej wspinaczka się kończy.

**Barrow Field** (8v8, 5400x2600) to arena Szczytu i wybór Gry prywatnej: Anihilacja kapłana na wrzosowisku pełnym kurhanów o zmierzchu, z kapłanem wskrzeszającym poległych co 2 minuty. Wejdź na kurhan, by zająć wzniesienie, albo przejdź korytarzem kurhanów pod nim, gdy dźwignia na dalekim kurhanie otworzy jego bramę. Zanieś flagę na **Latarnię Burzy** pośrodku, a co 2,5 sekundy uderzy ona jednego losowego wroga w swoim zasięgu za 50 obrażeń od błyskawic, dopóki druga drużyna nie postawi tam swojej flagi. Każde uderzenie to piorun z latarni do trafionego, widoczny dla obu drużyn.

Trzy areny Szczytu to także wybór Gry prywatnej: **The Hollow Deep** (8v8 Anihilacja, 6200x2400, w ciemnej jaskini: można przejść mostem linowym nad przepaścią, wspiąć się na środkową półkę skalną albo przejść kryptą pod nią, gdy dźwignia na skalnym występie otworzy jej kratę), **Blackwater Ford** (8v8, 5200x2800, Anihilacja kapłana przy ciemnym brodzie na rzece: można przebrnąć płytki bród, przejść złamanym mostem wspartym na filarach nad młynem albo przepustem pod mostem, gdy dźwignia na młynie otworzy jego kratę; kapłan wskrzesza poległych co 2 minuty) i **Mosslit Cairns** (8v8, 5400x3000, Punkty kontrolne na pięciu kopcowych wzgórzach lśniących mchem o zmierzchu: można wspiąć się na kopiec po jego schodach, utrzymać wielki kopiec pośrodku albo przejść tunelem korzeni pod południowymi wzgórzami, gdy dźwignia na północnym kopcu otworzy jego bramy; ściany z korzeni można rozbić). Czwarta to **The Brazen Causeway** (8v8, 5600x2800, Anihilacja kapłana na wyniesionej kamiennej grobli nad bagnem o zmierzchu: można przemaszerować groblą, gdy dźwignia w odległym budynku bramnym otworzy jej brązową bramę, przejść przez bagno do schodów pośrodku grobli albo prześlizgnąć się przepustem pod nią; kapłan wskrzesza poległych co 2 minuty).

Mapa może mieć **bramy**: mury zatrzymujące ciała, pociski i wzrok, gdy są zamknięte. Stań na płycie naciskowej bramy, aby ją otworzyć. Zamyka się, gdy nikogo nie ma już na płycie, spychając każdego w przejściu na bliższą stronę i zatrzymując pociski w locie, i przez pół sekundy nie można jej znów otworzyć. Płyta w kolorze drużyny reaguje tylko na tę drużynę. Boty stają na płycie swojej drużyny, gdy w pobliżu nie ma wroga.

## Trzy drużyny

W meczu trzech drużyn trzecia drużyna ma kolor limonkowy, obok niebieskiego twojej strony i czerwonego drugiej, i ma ◆ przed tabliczkami z nazwami, wierszami wyników i tabelą końcową, więc nigdy nie rozróżnia się jej tylko kolorem.
Tablica wyników pokazuje najpierw twoją drużynę, potem pozostałe po kolei, a tabele końcowe najpierw twoją drużynę, potem zwycięzcę.

## Zapisy meczów

Każdy mecz rozegrany do końca, w dowolnym trybie i także z botami, jest publikowany przez hosta jako publiczny zapis meczu na przekaźnikach Nostr, których używa gra. Każdy może go przeczytać i nie można z tego zrezygnować. Zapis zawiera tryb, mapę, czas zakończenia i długość meczu, kto wygrał i dlaczego oraz nazwę w grze, tag gildii i build każdego gracza (jego kod szablonu GW1: profesje, atrybuty i pasek umiejętności, bez ekwipunku), z botami oznaczonymi jako boty. Jest w nim także publiczny klucz gracza każdego człowieka, który rysuje jego sygnet, tarczę obok nazwy; sygnet to tylko klucz zgłoszony przez hosta meczu. Twoja nazwa w grze i klucz są w każdym zapisie meczu, w którym grasz, więc każdy może powiązać te mecze ze sobą. Nic innego, co mogłoby cię zidentyfikować, tam nie trafia: żaden adres, id peera ani lobby. Mecz, który kończy się, bo host wyszedł lub wszyscy wyszli, nie jest publikowany. Zapisy zgłaszają hosty, więc host może się pomylić; nic nie sprawdza ich z przebiegiem meczu.

Zobaczysz je na stronie **Mecze**, pod Kreatorem drużyn: 50 najnowszych z ostatnich 7 dni, od najnowszych, a nowe pojawiają się w miarę rozgrywania. Wiersz to jedna linia: ludzie, którzy grali, każdy jako swój sygnet i ikona głównej profesji, bez nazw i bez botów. Zwycięzcy są pierwsi, podkreśleni, potem separator i przegrani, przygaszeni; przy remisie każda drużyna pokazuje się po kolei. Strona z większą liczbą graczy, niż się mieści, kończy się na **+N** za resztę: jeden na stronę na telefonie, więcej, w miarę jak wiersz się poszerza, do ośmiu. Potem mapa, czas trwania i kiedy; na telefonie czas trwania zostaje dla otwartego wiersza, a kiedy skraca się do 5 min lub 2 h. Każdy wiersz ma oznaczenie **zgłoszone przez hosta**. Kliknij jeden, aby zobaczyć drużyny, po jednej karcie, najpierw zwycięzców: karta drużyny. **Klonuj** kopiuje drużynę z ukończonego meczu do twoich buildów drużyn, z buildem każdego gracza pod jego nazwą, i otwiera ją. Po stronie 1v1 Klonuj zapisuje build gracza jako nową postać i otwiera ją, bo build drużyny ma 2, 4 lub 8 miejsc.

Każdy wiersz zaczyna się ikoną trybu, a ikona i lewa krawędź wiersza mają kolor trybu: pomarańczowy Losowy, niebieski Drużyna, złoty Szczyt, fioletowy GvG, zielony Prywatny. Nad listą przyciski filtrują ją po **Rodzaj** (Losowy, Drużyna, Szczyt, GvG, Prywatny) i **Rozmiar** (1v1, 2v2, 4v4, 8v8): naciśnij dowolną liczbę, a mecz pokaże się, jeśli pasuje do jednego wciśniętego rodzaju i jednego wciśniętego rozmiaru; grupa bez wciśniętych przepuszcza wszystko. Rozmiar to największa drużyna, wliczając boty, więc Gra prywatna 3v2 nie pasuje do żadnego rozmiaru. Przyciski zostają takie, jak je ustawiłeś, do odświeżenia strony.

**Moje mecze**, za przyciskami, pokazuje zamiast tego twoje własne mecze: ostatnie 50, które ta przeglądarka zachowała dla twojego obecnego klucza gracza, od najnowszego, w dowolnym wieku, opublikowane lub nie, także Elite Zaishen Battle. Rodzaj i Rozmiar nadal je filtrują, a twoja drużyna jest oznaczona jako **Ty**. Otwórz jeden, by zobaczyć trzy karty: **Buildy**, jego drużyny z Klonuj jak wyżej; **Statystyki**, tabelę wyników z jego panelu końcowego; i **Wykres**, jego wykresy. Są przechowywane tylko w tej przeglądarce.

**Obejrzyj**, obok tych kart, odtwarza mecz ponownie, od strony twojej postaci. Naciśnij **Pauza** lub spację, by zatrzymać i wznowić, i wybierz prędkość: 0.5x, 1x, 2x lub 4x. Kliknij oś czasu lub przeciągnij po niej, by przeskoczyć do dowolnej chwili; każdy znacznik to śmierć, a te twojej drużyny są w jej kolorze. Cofanie się w długim meczu może chwilę potrwać. Tab przechodzi do następnego gracza. Na końcu **Obejrzyj ponownie** zaczyna od początku, a **Wróć do meczów** wychodzi; menu ☰ pozwala wyjść w każdej chwili. Ta przeglądarka przechowuje powtórki twoich ostatnich 50 meczów. Mecz bez powtórki nie pokazuje **Obejrzyj**: wyszedłeś przed końcem albo jego powtórki już nie ma. Powtórka działa tylko w wersji gry, w której ją nagrano, więc po aktualizacji mecz podaje zamiast tego, jakiej wersji potrzebuje. Peleryny i kosmetyka nie są nagrywane.

Nad filtrami pasek **Sala Bohaterów** pokazuje ostatnie 20 serii, od najnowszej: posiadacza (tag gildii lub imię lidera), ludzi ze zwycięskiej drużyny, kiedy skończyła się najnowsza wygrana oraz, od dwóch wygranych, ile ich było z rzędu. Seria to nieprzerwany ciąg wygranych w Sali jednego posiadacza. Pasek czyta zapisy z tej strony, ignoruje filtry i jest ukryty, gdy żaden z nich nie jest wygraną w Sali. Jak każdy zapis pokazuje to, co zgłosił host każdego meczu, i nic tego nie sprawdza.

## Rankingowe

Mecz z kolejki bez botów jest rankingowy: zobacz [Ranking](ranking.md).
`;export{e as default};
//# sourceMappingURL=modes-Cf61fXWq.js.map