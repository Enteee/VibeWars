var e=`# Primii pași

VibeWars este o luptă de echipă într-o arenă mică. Fiecare jucător aduce un
personaj cu opt abilități. Echipa care câștigă lupta câștigă meciul. Nu ai nevoie
de cont și nu trebuie să instalezi nimic: jocul rulează în această filă de
browser. Joacă-l cu tastatura și mouse-ul sau prin atingere pe un telefon ori o
tabletă: vezi [Atingere](controls.md#atingere).

Fără accelerare grafică hardware, arena este desenată fără luminile și umbrele ei, ca să rămână fluidă.

## Tutorialul

Prima dată când deschizi VibeWars, îți oferă un tutorial scurt: o plimbare printr-un canion care te învață să te miști și să lupți. Apoi continuă în meniu, pas cu pas: schimbă specializarea personajului tău, fă o echipă de doi și pune echipa la coadă pentru un prim meci 2v2 în Arena de echipe. Cât timp un pas arată spre un control, restul meniului e întunecat. Poți sări peste tutorial oricând cu **Sari peste tutorial**. Îl poți juca din nou oricând din **Ajutor → Reia tutorialul**, în meniu. Drumul prin canion se încheie cu o ultimă luptă care durează cel mult două minute. Dacă până atunci nu a câștigat nimeni, se termină la egalitate. Ultima oprire din canion este o sală sfântă: du relicva la altar pentru binecuvântarea fantomei, apoi trage maneta ascunsă pe care ți-o arată și intră prin teleportor în acea ultimă luptă.

## Bara modurilor

Bara din stânga ecranului principal conține [modurile](modes.md), de sus în jos:
![Arenă aleatorie](../../../apps/web/public/icons/mode/random-arena.svg) **Arenă aleatorie**, ![Arenă de echipe](../../../apps/web/public/icons/mode/team-arena.svg) **Arenă de echipe**, ![Ascensiunea Eroilor](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Ascensiunea Eroilor**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** și
![Joc găzduit](../../../apps/web/public/icons/mode/hosted-game.svg) **Joc găzduit**. Sub moduri se află **Mărime echipă**, \`‹ 4v4 ›\`: săgețile trec la
mărimea următoare, mai mică sau mai mare, pe care o joacă ecranul. Fiecare ecran
o ține minte pe a lui și se deschide la o mărime pe care o joacă (GvG la 8v8). Mai
jos sunt ![Constructor de personaje](../../../apps/web/public/icons/mode/characters.svg) **Constructor de personaje**, unde îți faci personajele, și ![Constructor de echipe](../../../apps/web/public/icons/mode/teams.svg) **Constructor
de echipe**, unde îți faci [Buildurile de echipă](skills-and-builds.md#builduri-de-echipă),
apoi ![Meciuri](../../../apps/web/public/icons/mode/matches.svg) **Meciuri**, [meciurile terminate](modes.md#înregistrări-de-meciuri) așa cum
le raportează gazdele lor, și pe ale tale. Jocul se deschide pe cel folosit ultima dată.
Pe un telefon ținut vertical, bara este ascunsă în spatele butonului din stânga sus a ecranului, care arată pictograma modului curent.

## Creează un personaj

Personajele tale sunt cărțile din **Constructor de personaje**, cele mai noi
primele, cu personajul generat la primul tău start mereu ultimul: un build PvX,
numit după el.

1. Apasă **Personaj nou**.
2. Alege o **clasă principală**, ceea ce este în principal personajul tău, și o
   **clasă secundară**, care îți împrumută abilitățile ei, dar nu și atributul ei
   principal.
   Oriunde apare un personaj, într-un meci, în meniuri sau în interfață, iconița clasei sale este cea a clasei principale în culoarea clasei secundare, sau palidă dacă nu are una.
3. Umple **bara de abilități** cu opt abilități din biblioteca de abilități.
4. Cheltuiește-ți **punctele de atribut**. Un atribut întărește abilitățile care
   îl folosesc; numerele din descrierea unei abilități se schimbă pe măsură ce
   cheltuiești.
5. Apasă **Salvează**.

Editorul îți spune când un build nu poate fi jucat, de exemplu când două abilități
de elită sunt pe aceeași bară. Dă clic pe cartea unui personaj sau pe **Editează**
ca să-l schimbi. Un personaj care nu are încă abilități poate juca și el, doar cu
atac automat.

Un personaj afectat de schimbarea regulilor jocului arată dungi roșii și
**Invalid**. Nu poți juca cu el până nu îl aduci, cu **Editează**, la un build
valid și îl salvezi.

Nu știi ce să alegi? Personajul de început aleatoriu este marcat **Aleator**, cu
un contur punctat. **Altul** de pe el îți dă un nou build aleatoriu de încercat.
Buildurile aleatorii sunt builduri PvP bine cotate de pe
[wiki-ul PvX](https://gwpvx.fandom.com/), fiecare numit ca pe wiki, cu clasele
lui: „Gust (E/Me)”.

**Constructor de echipe** începe și el cu un Build de echipă aleatoriu, o echipă
gata făcută pentru un Lobby de echipă la fiecare mărime, 2v2, 4v4 și 8v8, marcată
la fel și mereu ultima. Constructor de echipe listează Buildurile de echipă de la
**Mărime echipă** din bara laterală, așa că cel aleatoriu afișat este de mărimea
aleasă acolo. **Altul** pune altă echipă gata făcută în locul ei. Echipele gata
făcute sunt buildurile de echipă PvP bine cotate de pe wiki-ul PvX; pentru o
mărime pe care PvX nu o are, se combină builduri PvX individuale. **Clonează**
salvează o copie a echipei afișate ca Build de echipă propriu și o deschide, ca
s-o schimbi cum vrei.
Mărimea unui Build de echipă se schimbă în editorul lui: o mărime mai mică
scoate ultimii membri, una mai mare adaugă membri goi.

## Joacă o Arenă aleatorie

Cea mai rapidă cale spre o luptă. La **Arenă aleatorie**, dă clic pe cartea
personajului cu care joci, alege o mărime de echipă, **1v1**, **2v2** sau **4v4**,
cu săgețile de la **Mărime echipă** din bară, apoi apasă **Caută meci** în bara de
titlu și așteaptă: ești pus într-o echipă cu alți jucători, contra altei echipe,
pe o hartă aleatorie. Coada așteaptă în fundal: rămâi la Arenă aleatorie și poți
merge oriunde între timp, la builduri, echipament, Opțiuni, Ajutor sau editorul
de muzică, dar nu poți schimba personajul, găzdui sau intra într-un lobby și nici
schimba mărimea echipei unui mod. Arenă de echipe și celelalte ecrane de lobby
spun că ești la coadă; mărimea echipei arată mărimea cu care ai intrat la coadă, în
fiecare mod. Un cerc care se învârte în stânga lui **Ajutor** din bara de sus
arată că ești la coadă; dă clic pe el pentru coadă, timpul de așteptare, câți
caută și **Ieși din coadă**. Când se găsește un meci, ești dus la ecranul lui de
confruntare de oriunde te-ai afla. Dacă închizi fila cât aștepți, ieși imediat
din coadă.

Când câștigi, următorul meci vine singur. O echipă câștigătoare rămâne împreună și intră din nou la coadă ca una, dacă nu apeși **Părăsește echipa**; un câștigător fără echipa întreagă intră din nou la coadă singur după 10 secunde, dacă nu apeși **Oprește**. După o înfrângere sau o remiză poți alege **Din nou în coadă**.

Fiecare meci se încheie pe scorurile lui, de la coadă, găzduit sau într-un
lobby, iar lângă ele două grafice spun povestea meciului în timp; ecranul
cozii le arată din nou după un meci de la coadă. **Urmărește**, deasupra
scorurilor, părăsește meciul și îl redă din nou; îl găsești mai târziu și pe
pagina **Meciuri**. **Tu** desenează daunele tale provocate, daunele primite,
vindecarea și Energia; **Echipe** desenează rezerva de viață a fiecărei
echipe deasupra daunelor ei totale. Marcajele de sub axa timpului arată
eliminări, morți, întreruperi, capturi și învieri: indică unul sau ajungi la
el cu Tab ca să citești ce s-a întâmplat. Apasă o intrare din legendă ca să
ascunzi sau să arăți linia ei. Pe telefon graficele stau sub scoruri, care te
arată pe tine și pe încă doi până la **Arată tot**.

**Meciurile mele** de pe pagina [Meciuri](modes.md#înregistrări-de-meciuri) îți arată ultimele 50 de meciuri, cele mai noi primele: deschide unul ca să-i vezi buildurile și, la **Statistici** și **Diagramă**, să-i revezi scorurile și graficele. Sunt păstrate doar în acest browser, pentru cheia ta de jucător actuală.

## Găzduiește un meci sau intră într-unul

Ești mereu într-un lobby: din clipa în care se deschide pagina, găzduiește unul al
tău. Lobby-ul este grupul tău: **Lobby** din bara de sus, între Clasament și Muzică,
deschide o fereastră cu linkul de invitație, Deschis/Închis și Ieși, plus o listă
cu cine e în el; insigna îi numără.

- **Invită:** apasă **Copiază invitația** în fereastra Lobby și trimite linkul
  prietenilor. Conține cheia secretă a lobby-ului tău, așa că trimite-l doar celor
  pe care îi vrei înăuntru. Dacă browserul refuză să copieze, linkul apare selectat:
  copiază-l manual.
- **Deschide-ți lobby-ul** înainte să intre prietenii: lobby-ul tău începe **Închis**
  (un lacăt încuiat) și nimeni nu poate intra, nici măcar cu linkul. Apasă **Închis**
  în fereastra Lobby ca să-l deschizi: devine o ușă deschisă evidențiată, **Deschis**,
  iar apoi poate intra oricine are linkul. Apasă din nou ca să-l închizi: prietenii
  deja intrați rămân, iar nimeni nou nu mai intră. Un invitat vede lacătul și
  „Lobby închis” în fereastra Lobby cât timp e închis.
- **Intră:** deschide linkul de invitație primit, într-o filă nouă sau lipit în bara
  de adrese a uneia deja deschise. **Intră într-un lobby** din fereastra Lobby
  acceptă și un link lipit. Lobby-ul tău rămâne deschis până se finalizează intrarea.
  După ce ai intrat, fereastra Lobby spune **Lobby**, iar **Ieși** din ea te duce
  înapoi la un lobby nou al tău, cu un nou link de invitație. Un link deschis pe
  ecranul unui lobby sau într-un meci îți cere să te întorci mai întâi la meniu. Dacă
  îți cade conexiunea sau reîncarci ori redeschizi pagina, locul tău e păstrat 30 de
  secunde și ești pus înapoi pe el.
- **Elimină pe cineva:** ca gazdă, apasă **×** de lângă numele unui jucător în
  fereastra Lobby, în afara unui meci. I se spune că gazda l-a eliminat, primește un
  lobby nou al lui și nu poate reveni în al tău cât timp acesta există.
- **Când gazda pleacă:** dacă gazda apasă **Ieși** cât timp grupul e în lobby, nu caută meci și nu joacă, următorul jucător din listă devine gazda, iar voi ceilalți rămâneți împreună, cu același mod, aceeași hartă, aceleași echipe și aceeași setare Deschis/Închis. Boții nu rămân, iar jucătorii eliminați de vechea gazdă rămân afară. Toți cei care rămân află cine a plecat și cine e acum gazda. O gazdă singură în lobby doar îl părăsește.
- **Partajează-ți releul:** unii prieteni pot ajunge la tine doar printr-un releu
  TURN. Când un prieten care are unul îți trimite linkul lui de releu, deschide-l și
  apasă **Folosește**: devine releul tău și este oferit în orice lobby în care ești,
  nu doar în cele pe care le găzduiești. Un jucător care nu poate ajunge direct la
  gazdă intră apoi prin el după câteva secunde, fără nimic de configurat. Fiecare
  jucător primește propria autentificare, valabilă 1 oră și reînnoită cât timp rămâne,
  cel mult 8 jucători pe lobby. **Opțiuni → Releu (TURN)** arată asta: un
  jucător conectat astfel prin releu citește acolo **Releu partajat de** și numele
  celui care partajează; cât timp partajezi, acolo scrie **Îți partajezi releul cu**
  câți jucători. Ca să oprești, debifează
  **Partajează releul meu cu lobby-urile mele** în **Opțiuni → Releu (TURN)**. Un
  releu pe care îl introduci manual acolo rămâne doar al tău.
- **Grupul tău vine cu tine:** dacă aveai prieteni în lobby, bara de sus întreabă
  mai întâi (**Intră** ca să mergi, Esc ca să rămâi), iar după ce ai intrat, ei te
  urmează în lobby-ul prietenului tău. Cine nu poate intra, pentru că e plin sau s-a
  închis între timp, primește un lobby nou al lui și i se spune de ce.

**Gazda alege modul** de pe bară, iar ecranul tuturor urmează; modurile unui invitat
sunt blocate. **Constructor de personaje**, **Constructor de echipe** și **Meciuri**
sunt deschise tuturor, iar deschiderea unuia nu te scoate din lobby. Pe ecranul unui
mod, intră într-o echipă, iar când toată lumea e înăuntru, gazda apasă **Pornește
meciul**; boții ocupă fiecare loc pe care nu îl ia nimeni. Lobby-ul listează jucătorii
după nume: cu ce joci este personajul pe care îl revendici în Lobby-ul de echipă, așa
că nu ai nevoie de un personaj propriu ca să intri. **Arenă aleatorie** te pune la
coadă doar cât timp ești singur în lobby: părăsește grupul sau joacă un Joc găzduit.
Joacă personajul ales acolo; dacă alegi altul, joci cu el de la meciul următor.

**Arenă de echipe**, **Ascensiunea Eroilor** și **GvG** oferă doar hărțile acelui mod:
**Arenă de echipe** hărțile de Anihilare, Număr de ucideri și Anihilare cu preot,
**Ascensiunea Eroilor** hărțile de Cursa relicvelor, Regele dealului și Capturare de
puncte, iar **GvG** pe cele de Bătălie de bresle. **Joc găzduit** oferă toate hărțile, iar gazda lui alege una deasupra echipelor.
**Buildurile tale de echipă** sunt doar la **Constructor de echipe** și nu alegi niciunul
înainte de lobby. La **Joc găzduit**, când gazda pornește, lobby-ul deschide
[Lobby-ul de echipă](modes.md#lobby-de-echipă): propune acolo un Build de echipă, dă clic
pe o carte, care arată armele și abilitățile fiecărui membru, ca să votezi unul, sau
votează cartea **Aleator**, apoi dă clic pe un loc ca să iei unul dintre
personajele lui. Fiecare pas așteaptă până când toți jucătorii l-au făcut. Locurile listează jucătorii și
clasele lor; numele unui personaj apare în meci.

La **Arenă de echipe** (2, 4 sau 8 de fiecare parte, după **Mărime echipă** a gazdei de pe bară),
**Ascensiunea Eroilor** și **GvG** (8 de fiecare parte), lobby-ul tău este o parte,
grupul tău, și nu există Pornește, număr de boți sau **Caută meci**: Lobby-ul de
echipă se deschide în clipa în care gazda deschide modul, pentru fiecare jucător din
grup, doar cu Builduri de echipă de exact acea mărime; fiecare loc pe care nu îl
revendică nimeni e un bot. Bara rămâne alături și e calea de ieșire: orice altă intrare
de pe ea părăsește lobby-ul și deschide acea intrare. Căutarea pornește singură după ce buildul e ales și
fiecare jucător și-a luat un loc: grupul intră la coadă, iar
același cerc care se învârte în stânga lui **Ajutor** o arată: fereastra lui numește
coada (**Arenă de echipe 2v2**, **Ascensiunea Eroilor · runda 3**, **Breaslă vs
breaslă**) cu timpul de așteptare, iar la Arenă de echipe câte echipe caută, inclusiv
a ta: \`2 echipe caută\`. Doar gazda are acolo **Ieși din coadă**. Dacă închide gazda
fila, grupul iese imediat din coadă. Când apare altă echipă la coada aceluiași mod,
joci cu ea pe una dintre hărțile modului, fiecare parte cu buildurile ei, și te
întorci apoi în lobby. Gazda poate ieși oricând din coadă, din fereastra cercului, iar grupul
revine la votul din Lobby-ul lui de echipă; un invitat care
pleacă scoate tot grupul din ea. Cât timp nu vine altă echipă, fereastra cercului
numără invers 30 s până la o **încălzire**, pe butonul ei **Începe încălzirea acum**: un meci în propriul lobby
contra unei echipe presetate aleatorii de boți. Nu contează pentru nimic, nici rating,
nici Istoricul meciurilor, iar tu rămâi tot timpul în coadă: ☰ din meci
devine un inel care se rotește și îți spune asta, iar gazda găsește **Ieși din
coadă** primul în lista lui. Când se termină o
încălzire, rămâi pe rezultatul ei, iar următoarea începe după 10 s; **Înapoi în lobby**
te duce între timp în lobby-ul grupului, tot la coadă. O încălzire urmează după alta până se găsește o echipă; atunci încălzirea
se termină imediat și treci la meciul tău. În loc să aștepte, gazda poate apăsa
**Începe încălzirea acum**; un invitat vede butonul estompat. Nu există încălziri la
[Ascensiunea Eroilor](modes.md#ascensiunea-eroilor), care așteaptă o echipă de la
runda ta.

![Arenă de echipe: săgețile pentru mărimea echipei la baza barei și echipa lobby-ului tău, căreia i te alături](../img/team-arena-1.png)

## Numele, tagul de breaslă și pelerina ta

Deschide **Opțiuni** cu ⚙ din bara de sus: secțiunea **jucător** conține ce e al tău
indiferent cu ce joci. Jocul îți dă un **Nume** la prima vizită, de exemplu
\`AshenWolf\`; scrie peste el ca să-l schimbi. Dacă îl lași gol, joci ca \`Jucător\`.
Scrie lângă el un **Tag de breaslă** de 2 până la 4 litere sau cifre și toată lumea
îl vede după numele tău, de exemplu \`Ente [VIBE]\`. Cu un tag setat, sub el apare
creatorul de **Pelerină de breaslă**: alege orice culoare pentru pelerină și margine,
desenează o emblemă, iar corpul tău poartă pelerina în fiecare meci: atârnă de pe umerii tăi
când stai, legănându-se puțin în vânt, flutură în spatele tău când te miști, cu atât mai
departe cu cât mergi mai repede, se rotește cu întârziere când te întorci și se leagănă
înainte când te oprești. Emblema ei
se vede pe spatele pelerinei ori de câte ori figura ta se întoarce cu spatele la cameră. O arată și
personajele tale din meniu. **Fără pelerină** o scoate. O culoare prea apropiată de albastrul echipei tale sau de roșul adversarilor e abătută puțin de la el când e desenată, ca nicio pelerină să nu semene cu o echipă.

O schimbare se aplică imediat lobby-ului în care ești.

**Desenează-ți emblema.** Grila de 16×16 a emblemei e mereu sub culorile pelerinei și marginii. Alege o culoare sau **Gol**, apoi desenează cu **Creion**, șterge cu **Radieră** sau umple o zonă cu **Umplere**. **Adaugă culoare** îi dă emblemei încă o culoare, până la 15, iar selectorul de culoare de lângă ele schimbă culoarea aleasă, împreună cu tot ce e desenat cu ea. **Pornește de la** pune pe grilă una din opt forme în culoarea aleasă. **Oglindă** pictează deodată jumătatea stângă și cea dreaptă. **Golește** golește grila, iar **Înapoi** revine cu un pas. Vederea mică de lângă grilă arată emblema la fel de mare ca într-un meci. Fiecare trăsătură e păstrată imediat ce o termini. Săgețile și Spațiu desenează și de la tastatură.

**Copiază linkul breslei**, sub designerul de pelerină, copiază un link cu tagul și pelerina ta. Cine îl deschide e întrebat **Te alături breslei [VIBE]?**: **Alătură-te** îi dă tagul și pelerina ta, **Nu** nu schimbă nimic. Oricine poate trimite un astfel de link și nimeni nu deține un tag, așa că jocul întreabă mereu întâi.

## Limbă

Jocul pornește în limba browserului tău dacă o are, altfel în engleză. Alege alta
la **Opțiuni → Limbă**: pagina se reîncarcă în ea și o păstrează de atunci încolo.
Numele abilităților, hărților și obiectelor sunt deocamdată în engleză. Cât timp
ești într-un lobby cu alții, la coadă sau într-un meci, alegerea e blocată, fiindcă
reîncărcarea te-ar scoate afară. Numele jucătorilor rămân așa cum le-au scris ei.

## Vizionarea unui meci

Într-un lobby al cărui meci e în desfășurare, oricine nu e într-o echipă poate apăsa
**Privește**. Vezi tot meciul, ambele echipe, totul cu **10 secunde întârziere**, ca
nimeni care privește să nu poată anunța mișcările celeilalte echipe. Nu te poți
mișca, nu poți ținti și nu poți lansa. Camera urmărește un jucător: **Tab** îl
urmărește pe următorul în viață, **Shift+Tab** pe cel dinainte, iar cadrul țintei
arată pe cine urmărești. **Esc** sau **Ieși** te duce înapoi în lobby; meciul continuă
fără tine.

## Joc online

Jocul online este peer-to-peer: ceilalți jucători din meciul tău îți văd adresa IP.

## Într-un meci

- Dă clic pe sol ca să mergi acolo sau mișcă-te cu **W A S D** sau cu săgețile.
- Clic dreapta pe un inamic ca să-l țintești sau apasă **Tab** pentru următorul.
  Apasă **Space** sau dă dublu clic pe inamic ca să-l ataci.
- Cele opt abilități ale tale sunt pe **1** la **8**, începând cu locul 1. Poți
  și să dai clic pe o abilitate de pe bară ca s-o folosești.
- **Esc** anulează ce faci. Orice tastă poate fi schimbată în **Opțiuni**, la
  Comenzi; presetarea VibeWars pune abilitățile pe Q W E R și A S D F și
  mișcarea pe săgeți. Toate sunt în [Comenzi](controls.md).

Butonul [?], din dreapta sus, deschide din nou acest Ajutor; într-un meci e în **☰**, în dreapta sus.
`;export{e as default};
//# sourceMappingURL=getting-started-DnflnmYx.js.map