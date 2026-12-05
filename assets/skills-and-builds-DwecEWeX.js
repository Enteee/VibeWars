var e=`# Skills und Builds

Ein **Build** ist das, was ein Charakter in den Kampf mitbringt: zwei Klassen, acht
Skills und die Attributpunkte dahinter. Du öffnest einen mit **Ändern** im
Hauptmenü oder mit **Neuer Charakter**.

## Klassen

Es gibt zehn: ![Krieger](../../../apps/web/public/icons/profession/warrior.svg) **Krieger**, ![Waldläufer](../../../apps/web/public/icons/profession/ranger.svg) **Waldläufer**, ![Mönch](../../../apps/web/public/icons/profession/monk.svg) **Mönch**, ![Nekromant](../../../apps/web/public/icons/profession/necromancer.svg) **Nekromant**, ![Mesmer](../../../apps/web/public/icons/profession/mesmer.svg) **Mesmer**, ![Elementarmagier](../../../apps/web/public/icons/profession/elementalist.svg) **Elementarmagier**, ![Assassine](../../../apps/web/public/icons/profession/assassin.svg) **Assassine**,
![Ritualist](../../../apps/web/public/icons/profession/ritualist.svg) **Ritualist**, ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** und ![Derwisch](../../../apps/web/public/icons/profession/dervish.svg) **Derwisch**. Deine **Primärklasse** ist das, was du bist: ihre
Skills und ihr **Primärattribut** (markiert mit ★), das nur eine Primärklasse
bekommt. Deine **Sekundärklasse** leiht dir ihre Skills, aber nicht ihr
Primärattribut.

## Die Skill-Leiste

Die Leiste hat **acht Felder**. Nur ein **Elite**-Skill (goldener Rahmen) passt auf
eine Leiste: Rüstest du einen zweiten aus, ersetzt er den ersten. Drück **×** auf
einem Feld, um es zu leeren.

![Verzauberung](../../../apps/web/public/icons/skill-type/enchantment.svg) **Blitzverzauberungen** (![Derwisch](../../../apps/web/public/icons/profession/dervish.svg) **Derwisch**) sind sofort da: Wer eine nutzt, behält Schlag und
Schritt, sodass du sie zwischen die Schläge weben kannst. Jede schaltet deine
anderen Blitzverzauberungen für 1 Sekunde ab.

![Form](../../../apps/web/public/icons/skill-type/form.svg) **Formen** (die fünf Derwisch-Avatare: Balthazar, Dwayna, Grenth, Lyssa und
Melandru) verändern dich für über eine Minute. Eine Form ist keine Verzauberung,
also kann sie niemand entfernen, und du kannst immer nur in einer Form sein. Nutzt
du eine, ist sie 45 Sekunden gesperrt. Endet eine Form, hörst du auf mit dem, was
du gerade getan hast: Angriff, Laufen und jedem Skill, den du gerade aktivierst.
Drück eine Bewegungstaste, um weiterzulaufen.

**Manche Schüsse sperren deine anderen Angriffe.** Focused Shot und Needling Shot
fliegen schneller, als ein Pfeil sollte, aber jeder Treffer schaltet deine anderen
![Angriffs-Skill](../../../apps/web/public/icons/skill-type/attack.svg) **Angriffs-Skills** für ein paar Sekunden ab. ![Zauber](../../../apps/web/public/icons/skill-type/spell.svg) **Zauber** sind nicht betroffen.

## Attribute

Du hast **200 Punkte** zu vergeben. Jeder Rang eines Attributs kostet mehr als der
letzte, bis Rang 12; die Zeile zeigt, was der nächste kostet. Zwölf, zwölf und drei
verbraucht alles. Runen und Kopfschutz können bis zu vier Ränge obendrauf
geben; siehe [Ausrüstung](equipment.md). Steigerst du das Attribut, das ein Skill
nutzt, wird er stärker: Zahlen, die mit dem Attribut wachsen, sind grün und fett
und gelten für deine aktuellen Ränge samt Runen und Kopfschutz.

Im Kampf können sich deine Ränge eine Weile ändern. ![Schwäche](../../../apps/web/public/icons/status/weakness.svg) **Schwäche** nimmt jedem einen weg.
Manche ![Verhexung](../../../apps/web/public/icons/skill-type/hex.svg) **Verhexungen** setzen die Attribute eines Gegners auf 0, und Master of Magic
setzt deine Elementarattribute auf 13: Ein so gesetzter Rang überschreibt Runen und
Schwäche gleichermaßen. Signet of Illusions lässt deine nächsten ![Zauber](../../../apps/web/public/icons/skill-type/spell.svg) **Zauber** anderer
Attribute deinen Illusion-Magic-Rang nutzen. Manche Skills erhöhen deine Attribute
für eine Zeit oder deine nächsten Zauber, etwa Glyph of Elemental Power und Ritual
Lord, sogar eines, das du auf 0 gelassen hast; ein gesetzter Rang, wie der von
Master of Magic, schlägt einen solchen Bonus.

## Echos

Die ![Echo](../../../apps/web/public/icons/skill-type/echo.svg) **Echos** eines ![Paragon](../../../apps/web/public/icons/profession/paragon.svg) **Paragon** sind lange Buffs auf einem Verbündeten. Ein **Refrain**
erneuert sich auf seine volle Dauer und ein **Finale** tritt in Kraft, wann immer
ein ![Gesang](../../../apps/web/public/icons/skill-type/chant.svg) **Gesang** oder ![Schrei](../../../apps/web/public/icons/skill-type/shout.svg) **Schrei** auf diesem Verbündeten endet. Ein Gesang oder Schrei, der vor
dem Ende neu gewirkt wird, ist nicht beendet. Nichts entfernt ein Echo: Es endet,
wenn es ausläuft oder sein Träger stirbt. Die meisten können keinen Geist als Ziel
nehmen.

## Skills, die zu einem anderen Skill werden

Manche ![Mesmer](../../../apps/web/public/icons/profession/mesmer.svg) **Mesmer**-Skills legen eine Weile einen anderen Skill in ihr eigenes Feld.
![Arcane Echo](../../../apps/web/public/icons/status/arcane-echo.svg) **Arcane Echo** und ![Echo](../../../apps/web/public/icons/status/echo.svg) **Echo** kopieren den nächsten Skill, den du nutzt. **Inspired
Enchantment** und **Inspired Hex** werden 20 Sekunden lang zu dem Skill, der die
entfernte ![Verzauberung](../../../apps/web/public/icons/skill-type/enchantment.svg) **Verzauberung** oder ![Verhexung](../../../apps/web/public/icons/skill-type/hex.svg) **Verhexung** gewirkt hat. **Arcane Thievery** wird zu dem
![Zauber](../../../apps/web/public/icons/skill-type/spell.svg) **Zauber**, den es bei deinem Gegner gesperrt hat, so lange wie die Sperre dauert. Die
Kopie hat ihre eigene Aufladung. Wenn sie endet, kehrt der ursprüngliche Skill
zurück und beginnt seine eigene Aufladung, und ein laufendes Wirken der Kopie
schlägt fehl. Ein Status, den ein Geist oder ein anderer Status gesetzt hat, kann
nicht kopiert werden, aber das Entfernen gibt dir trotzdem die Energie.

## Brunnen und Glyphen

Die ![Brunnen](../../../apps/web/public/icons/skill-type/well.svg) **Brunnen** eines ![Nekromant](../../../apps/web/public/icons/profession/necromancer.svg) **Nekromanten** nutzen die nächste Leiche. Ist keine in der Nähe,
opfert ein Brunnen stattdessen 66 % deines Lebens und erscheint dort, wo du stehst.

Die ![Glyphe](../../../apps/web/public/icons/skill-type/glyph.svg) **Glyphen** eines ![Elementarmagier](../../../apps/web/public/icons/profession/elementalist.svg) **Elementarmagiers** verändern deinen nächsten ![Zauber](../../../apps/web/public/icons/skill-type/spell.svg) **Zauber**: Er kann nicht
unterbrochen werden, wirkt sofort, lädt sich sofort auf oder kostet weniger. Eine
neue Glyphe ersetzt die alte.

## Eingriffe

Ein Skill, der auf „das nächste Mal, wenn Schaden dein Leben unter N % drückt“
reagiert, reagiert auf jeden Treffer oder Lebensraub, der dich am Leben und unter
der Grenze lässt, auch wenn du schon vor dem Treffer darunter warst, und nie auf
Leben, das du opferst oder durch Degeneration verlierst. Schutz vor tödlichem
Schaden, etwa ![Judge's Intervention](../../../apps/web/public/icons/status/judges-intervention.svg) **Judge's Intervention**, fängt den ganzen tödlichen Treffer ab: kein
Schaden, kein Tod. ![Gläubiges Eingreifen](../../../apps/web/public/icons/status/faithful-intervention.svg) **Gläubiges Eingreifen** und ![Illusion der Schwäche](../../../apps/web/public/icons/status/illusion-of-weakness.svg) **Illusion der Schwäche** haben keine Dauer:
Sie halten, bis Schaden, Entfernen oder der Tod sie beendet, und heilen dich dabei.

## Die Bibliothek

Die Skill-Bibliothek zeigt jeden Skill, den deine beiden Klassen nutzen können,
nach Attribut gruppiert. Suche Namen und Text neben dem Knopf **Filter**. Filter
öffnet ein Fenster, in dem du Skill-Typen oder **Nur Elite** wählst, um die Liste
einzugrenzen; **Fertig**, Esc oder ein Klick daneben schließt es. Der Knopf zählt,
was an ist (**Filter · 2**), und jeder Filter steht als Tag daneben: Klick auf ein
Tag schaltet diesen Filter ab, **clear** schaltet alle ab. Skills anderer Klassen
warten eingeklappt unter **Andere Klassen**.

Die Attributgruppen starten eingeklappt: Klick auf den Namen einer Gruppe, um sie
zu öffnen. Eine Suche oder ein Filter öffnet jede Gruppe, in der etwas gefunden
wurde.

Neben dem Editor (auf schmalen Bildschirmen darunter) kannst du auf dem
**Trainingsplatz** deine Leiste vor einem Match an Übungszielen testen. Das Log
zeigt jeden Skill, den du oder ein Bot nutzt, das Adrenalin, das du bekommst, und
einen Skill ohne Wirkung, mit dem, worauf er gewartet hat. Manche Ziele bewegen
sich: Bei **Moving targets** läuft eines eine Runde, eines flieht vor dir und
eines jagt dich. Die Anzeige zählt Schaden und Heilung deiner Geister, Diener und
Tiergefährten als deine.

## Gegenstandszauber

Die ![Gegenstandszauber](../../../apps/web/public/icons/skill-type/item-spell.svg) **Gegenstandszauber** eines ![Ritualist](../../../apps/web/public/icons/profession/ritualist.svg) **Ritualist** legen die **Asche** eines Geistes in deine
Hände: ein Bonus, solange du sie hältst, und ein **Ablage-Effekt**, wenn sie fällt.
Sie fällt, wenn sie ausläuft, wenn du stirbst, wenn du **Asche ablegen** über deiner
Lebensleiste drückst, einen anderen Gegenstandszauber wirkst, einen Schattenschritt
machst, die Waffe wechselst oder eine Flagge oder ein Relikt aufnimmst. Deine Hände
sind voll, solange du sie hältst: keine Angriffe und keine ![Angriffs-Skill](../../../apps/web/public/icons/skill-type/attack.svg) **Angriffs-Skills**, aber du
läufst mit voller Geschwindigkeit und kannst weiter zaubern. Nichts entfernt Asche;
jedes Ende ist ein Ablegen.

## Schattenschritte

Ein **Schattenschritt** bewegt dich sofort, ohne Weg dazwischen. Die meisten bringen
dich zu deinem Ziel; manche bringen dich zurück dorthin, wo du sie gewirkt hast,
wenn sie enden, etwa Shadow of Haste und Shadow Walk. ![Recall](../../../apps/web/public/icons/status/recall.svg) **Recall** bringt dich erst
beim Ende zu seinem Verbündeten und sperrt alle deine Skills für 3 Sekunden. **Swap**
tauscht die Plätze mit einem Geist oder Diener deiner Seite.

## Builds teilen

Im Menü **⋯** des Editors gibt **Teilen** deinen Build als Textzeile aus und **Als
GW1-Code teilen** als GW1-Vorlagencode. Drück **Kopieren** und schick ihn.

Um einen zu übernehmen, wähle **GW1-Code laden** unter **⋯**, füge den Code ein und
drück **Laden**. Klappt es nicht, steht der Grund unter dem Feld. Als Abkürzung
kannst du einen Code auch überall im Editor einfügen, wo kein Textfeld ist. Beide
Code-Arten funktionieren in beide Richtungen. Ein GW1-Skill, den VibeWars noch nicht
hat, kommt als leeres Feld an. Der Build gehört dir, sobald du **Speichern** drückst.

**Speichern** behält deinen Build und bringt dich dorthin zurück, wo du herkamst.
**Esc** geht ohne Speichern und fragt vorher, wenn du etwas geändert hast.
**Teilen**, **GW1-Code laden**, **Duplizieren** und **Löschen** liegen unter **⋯**.

Ein Build mit einem Problem lässt sich nicht speichern, und der Trainingsbereich startet nicht damit. Erreicht so ein Build trotzdem eine Partie, spielst du dort einen Starter-Build, und eine Meldung sagt dir, warum.

Einen Team-Code lädst du stattdessen im **Team-Editor**: füge ihn dort irgendwo ein, oder
öffne einen Team-Build und nutze sein **⋯** → **Team laden**.

## Team-Builds

Ein **Team-Build** ist ein Team mit eigenen Charakteren, erstellt im **Team-Editor**
und getrennt von deinen eigenen Charakteren. Jeder ist dort eine Karte, und nur dort:
**Neuer Team-Build** erstellt einen, ein dort eingefügter Team-Code lädt einen, der mit dir geteilt
wurde, und ein Klick auf eine Karte oder ihr **Ändern** öffnet ihn. Du schlägst einen in der [Team-Lobby](modes.md#team-lobby) vor.

Jeder Team-Build hat eine Größe, 2v2, 4v4 oder 8v8 (es gibt keine 1v1-Team-Builds):
die **Teamgröße** in der Seitenleiste. Der Team-Editor zeigt die Team-Builds der dort
gewählten Größe, und **Neuer Team-Build** erstellt einen dieser Größe. Die Größe
eines Team-Builds ist fest: Sein Editor zeigt sie gesperrt, und für eine andere Größe
erstellst du einen anderen Team-Build. Ein eingefügtes Team behält seine Größe, und
die Seitenleiste wechselt dorthin.

Ein Team-Build hat immer so viele Mitglieder wie seine Größe: Ein neuer beginnt mit
einem leeren Charakter an jedem Platz. Du fügst nie ein Mitglied hinzu oder entfernst
eines, du ersetzt es. Jede Zeile zeigt den Charakter des Mitglieds mit den Waffen, die
er trägt, einen Punkt für jedes Waffenset, wenn er mehr als eines hat, sein maximales
Leben und seine Energie und seine acht Skills; zieh eine Zeile am ⠿, um umzusortieren.
Halte beim Ablegen einer Zeile auf einem anderen Mitglied **Shift**, um stattdessen ihren
ganzen Build auf dieses Mitglied zu kopieren; die gezogene Zeile bleibt, wie sie war.
Das Panel rechts ist die Bibliothek des Charakter-Editors, mit einem Tab **Meine
Charaktere** vor **Skills** und **Ausrüstung**. Unter **Meine Charaktere** ziehst du
einen deiner Charaktere auf ein Mitglied, oder du tippst ihn an und dann bei einem
Mitglied auf **Hierher**, um es zu einer Kopie zu machen. Tippst du ihn noch einmal
an oder drückst Esc, lässt du ihn wieder los. Eine Kopie
gehört dem Team: Änderst du sie oder den Charakter, von dem sie stammt, bleibt das
andere, wie es war. Umgekehrt ziehst du ein Mitglied auf **Meine Charaktere**
oder auf den Tab, um es als neuen eigenen Charakter zu speichern; ist sein Name
schon vergeben, bekommt er " (copy)", und das Team behält das Mitglied, wie es ist.
Unter **Skills** zeigt die Skill-Bibliothek die Skills des
Mitglieds, das du zuletzt angeklickt hast; zieh einen auf ein beliebiges Feld eines
Mitglieds, um ihn dort auszurüsten. Auf der eigenen Leiste des Mitglieds wandert ein
Skill, der schon darauf ist, in das Feld. Was ein Mitglied nicht nehmen kann, ein
Skill einer anderen Klasse oder einer, der schon auf der Leiste eines anderen
Mitglieds liegt, wird mit einem gestrichelten Feld und dem Grund markiert und tut
nichts. Zieh einen Skill von der Leiste eines Mitglieds auf ein beliebiges Feld, um
ihn dorthin zu verschieben, wobei er mit dem Platz tauscht, auf dem er landet; halte
beim Ablegen auf einem anderen Mitglied **Shift**, um ihn stattdessen zu kopieren.
Eine Leiste hat weiter nur einen Elite-Skill und keinen Skill doppelt, also wird
ein Ablegen, das das verletzen würde, genauso abgelehnt. Die Skills jedes Mitglieds
erscheinen als Symbole; fahre mit der Maus darüber für Details, klick, um jede Kopie
im Team zu finden.
Das **▼** eines Mitglieds öffnet es direkt dort (**▲** schließt es), unter seiner
Zeile: Klassen, Name, Attributränge, Skill-Leiste und Ausrüstung änderst du gleich
da. Wie im Charakter-Editor klickst du eines seiner Leistenfelder an, und
**Ausrüsten** legt einen Skill in dieses Feld; ist keines gewählt, kommt er ins erste
leere. **Ausrüstung** enthält die Waffen und Zweithände des offenen Mitglieds und
ist nur da, solange eines offen ist: Klick auf eine, um sie auszurüsten, oder zieh
sie auf seine Hände. Es ist immer nur ein Mitglied offen; **Esc** schließt es. Eine
neue Klasse verwirft die Skills und Ränge, die sie nicht nutzen kann, mit einem
**Rückgängig**.
Drück auf den Namen eines Mitglieds oder auf seinen **✎**-Knopf, um es im
Build-Editor zu bearbeiten; sein **Speichern** legt es zurück ins Team, und das
eigene **Speichern** des Teams behält alles und bringt dich zum Team-Editor zurück.
**Esc** geht ohne Speichern und fragt vorher. **Teilen**, **Team laden**,
**Duplizieren** und **Löschen** des Teams liegen unter **⋯**. **Team laden** öffnet dort
das geladene Team anstelle von diesem.
Du kannst ein Team jederzeit speichern, auch mit Problemen, aber nur ein Team ohne
Probleme kann in einer Team-Lobby vorgeschlagen werden: Auf der Karte steht **Nicht
spielbar** und warum, und ein Team ohne Namen erscheint als **Unbenanntes Team**.
Dein erster Start würfelt ein vorgefertigtes Team in der gewählten Größe, 4v4, falls
du sie nicht geändert hast, markiert mit **Zufall**: Sein **Würfeln** tauscht es gegen
ein anderes, und **Klonen** gibt dir eine Kopie zum Bearbeiten.
Jeder Team-Build hat eine Größe, 2v2, 4v4 oder 8v8 (es gibt keine 1v1-Team-Builds):
die **Teamgröße** in der Seitenleiste. Der Team-Editor zeigt die Team-Builds der dort
gewählten Größe, und **Neuer Team-Build** erstellt einen dieser Größe. Die
**Teamgröße** in seinem Editor ändert sie: Eine kleinere Größe entfernt die letzten
Mitglieder, eine größere fügt leere hinzu, und Speichern stellt die Seitenleiste auf
die gespeicherte Größe. Ein eingefügtes Team behält seine Größe, und die Seitenleiste
wechselt dorthin.
`;export{e as default};
//# sourceMappingURL=skills-and-builds-DwecEWeX.js.map