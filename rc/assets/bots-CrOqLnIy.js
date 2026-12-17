var e=`# Boți

Un **bot** este un jucător controlat de joc pentru tine. Într-un lobby pe care
îl găzduiești, boții ocupă fiecare loc pe care nu îl ia nimeni, ca să poți
exersa sau juca cu mai puțini prieteni.

## Cine joacă un bot

Nimeni nu adaugă boți: un lobby își listează doar oamenii. Când se termină
[Lobby-ul de echipă](modes.md#lobby-de-echipă), fiecare parte joacă Buildul de
echipă ales, iar fiecare personaj al lui pe care nu l-a revendicat nimeni este
jucat de un bot, sub numele acelui personaj. O parte fără niciun jucător joacă o
echipă presetată aleatorie, numai cu boți. Cine pleacă în timpul Lobby-ului de
echipă își lasă personajul unui bot.

În lobby și în Lobby-ul de echipă, un bot arată ca oricine altcineva. În meci
este marcat cu **BOT** pe plăcuța cu nume, în cadrul țintei, în fereastra
grupului și în rezumatul meciului. Pe un telefon, fereastra grupului lasă
deoparte marcajul și începutul de nume pe care îl au în comun boții, așa că
fiecare bot se citește ca numărul și buildul lui.

Boții sunt creați pentru un singur meci: după ce se termină, lobby-ul își
listează din nou oamenii, iar boții meciului următor sunt creați din nou.

## Cum luptă boții

Un bot joacă rolul pe care i-l dă buildul. Unul cu armă de corp la corp este
**primă linie**: se apropie și își atacă ținta. Unul cu două sau mai multe
vindecări sau protecții pe care le poate lansa asupra unui aliat este
**vindecător**: stă în spatele aliatului cel mai rănit, departe de inamici. Când
doi sau mai mulți inamici se concentrează pe un aliat, un vindecător îi pune
protecția înainte să ajungă lovitura. Un vindecător păstrează destulă Energie
pentru cea mai ieftină vindecare sau protecție a sa și cheltuie sub acest prag
doar pentru un aliat aflat în pericol real. Un bot cu două blesteme își pune
blestemul ieftin peste cel important, astfel încât îndepărtarea blestemelor de
către un inamic îl ia mai întâi pe cel ieftin. Un bot cu abilități de negare a
Energiei arde Energia vindecătorului inamic, nu pe cea a Războinicului. Orice alt
bot este **la
distanță**: stă
acolo unde ajunge fiecare dintre atacurile lui și se oprește să lupte cu un
inamic care vine prea aproape. Boții la distanță și vindecătorii se mută unde îi
pot ajunge mai puțini inamici și folosesc coloanele drept acoperire. O echipă se
întoarce spre orice inamic la îndemână care scade sub 60% din viață, ca să-l
termine. În Regele dealului, cât timp echipa ta nu deține altarul, Eroul
Fantomatic al celeilalte echipe de pe altar are prioritate chiar și față de asta.
Într-o echipă de boți, un bot care ajunge mult înaintea echipei îi așteaptă pe
ceilalți înainte să înainteze. Boții din echipa ta rămân în schimb cu tine: cei
de primă linie cu un pas înainte, cei la distanță lângă tine, vindecătorii în
spate, și te urmează oriunde mergi. După ce ai stat inactiv de ceva vreme, joacă
mai departe așa cum ar juca o echipă de boți.
Cât timp ești activ, un bot pe care o luptă l-a tras departe de tine se întoarce la tine, în afară de cazul în care e grav rănit sau are un inamic chiar lângă el.
Un bot din prima linie se întoarce împotriva unui inamic care atacă vindecătorul sau magicienii echipei sale, doar dacă nu e pe cale să-și termine propria țintă.
Un bot cu o vrajă de zonă o aruncă acolo unde trei sau mai mulți inamici stau împreună, doar dacă echipa nu termină un inamic sau nu urmează o țintă anunțată.
Un bot cu o abilitate care schilodește sau încetinește o folosește asupra unui adversar de lângă el, sau asupra unuia care atacă vindecătorul ori magii echipei, înaintea țintei echipei.

Împotriva unei echipe cu abilități de zonă, boții de la distanță și vindecătorii stau departe unii de alții, ca o explozie să nu prindă doi dintre ei. Nu renunță niciodată la adăpost pentru asta.

Un bot la distanță sau un vindecător de care un inamic se apropie prea mult se retrage mai întâi spre cel mai apropiat coechipier din prima linie, dacă e destul de aproape, și luptă acolo. Un atacator corp la corp încetinit, de exemplu schilodit, nu poate ține pasul, așa că în fața lui botul se retrage în schimb între trageri.

Un bot sub un blestem care pedepsește atacul sau vrăjile, precum Empathy sau Backfire, se oprește până când blestemul se termină.

Arcașii și lăncierii ocupă înălțimile când e sigur.
Un bot asupra căruia se concentrează doi adversari, sau care are sub jumătate din viață și o pierde repede, se ascunde din vederea lor până la trei secunde: după un zid, sub o platformă sau pe înălțimi.
Când niciun inamic nu e aproape, un bot trage maneta care deschide un drum mai scurt spre inamici. Doi boți dărâmă și un zid care ascunde un drum mult mai scurt, lovindu-l cu armele lor.

Boții care fac daune își păstrează loviturile mari, abilitățile de atac și
vrăjile de daune, și le dezlănțuie împreună asupra țintei echipei, ca daunele să
ajungă deodată, nu picătură cu picătură, ca un vindecător să le poată anula:
vraja cea mai lentă pornește prima, iar una mai rapidă cu atât mai târziu cu cât
e mai rapidă. Între timp continuă să lovească și să-și lanseze blestemele și
afecțiunile. Un bot își așteaptă coechipierii cel mult patru secunde și nu
așteaptă deloc ca să termine un inamic sub 30% din viață. Când ținta se află
sub un farmec protector, precum Protective Spirit sau Aegis, un bot cu o
abilitate de eliminare a farmecelor, precum Strip Enchantment, îl scoate mai
întâi, iar ceilalți își rețin loviturile pentru asta. Dacă echipa nu are
nicio eliminare a farmecelor, boții lasă inamicul protejat și trec la altul
până când farmecul se termină.

Un bot grav rănit care își pierde lupta se retrage în spatele vindecătorului
său sau la bază și se odihnește în afara razei până își recapătă cea mai mare
parte din viață.

Un bot învie un aliat căzut doar când inamicii nu stau chiar peste corp, când
lângă corp stau mai mulți din echipa lui decât din a lor și niciodată când un
inamic din apropiere îl țintește chiar pe bot.

Boții se feresc de aproximativ jumătate din abilitățile-proiectil îndreptate
spre ei, precum un Fireball sau săgeata unei abilități de atac, așa că oprirea
sau schimbarea direcției funcționează pentru ei ca și pentru tine.

Boții ocolesc pământul în flăcări și alte zone dăunătoare când ocolul nu e
mult mai lung și ies din cea în care stau.
Ies și din zona dăunătoare a unui adversar, cum ar fi o fântână, o protecție împotriva lor sau o furtună, și luptă de la marginea ei.

Un bot cu o întrerupere o păstrează pentru lansările care contează: mai întâi o
înviere sau un Erou Fantomatic care revendică altarul, apoi o vindecare sau o
protecție, o abilitate de elită sau o lovitură mare, precum o abilitate de atac
sau o vrajă de daune. Restul, ca și o lovitură simplă cu arma, le lasă să treacă.
La fel ca un jucător, ratează cam una din patru astfel de lansări.

Unui bot îi ia un moment omenesc, o fracțiune de secundă, ca să reacționeze la
ce se întâmplă, așa că o întrerupere rapidă sau o eschivă târzie îl pot păcăli.

Când nimeni din echipa ta nu a anunțat o țintă, unul dintre boții tăi anunță
inamicul pe care se concentrează boții tăi, la fel cum ai face tu: vezi
marcajul și numele botului, ca să te poți alătura. Anunțul unui bot arată doar
încotro merg boții; ei tot apără un coechipier și termină un inamic muribund.
Anunțul tău câștigă mereu: toți boții echipei se concentrează pe ținta ta,
niciun bot nu îți înlocuiește anunțul, iar boții anunță din nou doar după ce
ținta anunțată e moartă sau a dispărut.

Într-o luptă cu trei echipe, boții luptă cu o singură echipă inamică odată:
echipa care îi atacă sau, cât timp nu îi atacă nimeni, cea mai rănită echipă la
îndemână. Rămân pe acea echipă până când alta trimite clar mai mulți jucători
asupra lor și nu se năpustesc asupra unei echipe proaspete cât timp îi atacă
alta. O țintă anunțată de echipa lor are prioritate, indiferent din ce echipă
face parte. Contează doar jucătorii: fantoma sau gărzile unei echipe aflate în
apropiere nu îi fac pe boți să se întoarcă spre acea echipă.

## Bătălie de bresle

Într-o Bătălie de bresle, boții joacă pentru steag și pentru Lordul
breslei. Un bot din fiecare echipă, niciodată un vindecător, aduce
steagul echipei și îl plantează pe suport; dacă moare, preia altul. Un
bot îți lasă steagul când ești pe punctul să-l ridici tu, și te urmează
cât timp îl porți. Boții trimit acasă un steag inamic căzut când niciun
inamic nu e aproape. Atacă Lordul breslei inamice când echipa lor are
doi sau mai mulți jucători în plus, sau după 20 de minute dacă echipa
lor nu i-a făcut acelui Lord mai multe daune decât i-a făcut inamicul
Lordului lor. Când propriul tău Lord al breslei e atacat, boții se
întorc să-l apere.

## Arenă aleatorie

O Arenă aleatorie nu are boți: fiecare loc este un jucător real și aștepți până
sunt destui la coadă.
`;export{e as default};
//# sourceMappingURL=bots-CrOqLnIy.js.map