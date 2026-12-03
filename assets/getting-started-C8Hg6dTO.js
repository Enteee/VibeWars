var e=`# Primi passi

VibeWars è uno scontro a squadre in una piccola arena. Ogni giocatore porta un personaggio con otto abilità. La squadra che vince lo scontro vince la partita. Non servono account né installazioni: il gioco funziona in questa scheda del browser. Giocalo con tastiera e mouse, oppure al tocco su un telefono o un tablet: vedi [Tocco](controls.md#tocco).

Senza accelerazione grafica hardware, l’arena viene disegnata senza le sue luci e ombre, perché resti fluida.

## Il tutorial

La prima volta che apri VibeWars, ti propone un breve tutorial: una camminata in un canyon che ti insegna a muoverti e a combattere. Poi prosegue nel menu, un passo alla volta: cambia la specializzazione del tuo personaggio, crea una squadra di due, scopri a cosa serve ogni modalità e metti quella squadra in coda per una prima partita 2v2 dell'Arena a squadre. Mentre un passo indica un comando, il resto del menu è oscurato. Puoi saltare il tutorial in qualsiasi momento con **Salta tutorial**. Puoi rigiocarlo quando vuoi da **Aiuto → Ricomincia il tutorial**, nel menu. La camminata nel canyon finisce con un ultimo scontro che dura al massimo due minuti. Se nessuno ha vinto entro allora, finisce in pareggio.

## La barra delle modalità

La barra sul lato sinistro della schermata principale contiene le [modalità](modes.md), dall'alto in basso: ![Arena casuale](../../../apps/web/public/icons/mode/random-arena.svg) **Arena casuale**, ![Arena a squadre](../../../apps/web/public/icons/mode/team-arena.svg) **Arena a squadre**, ![Ascesa degli Eroi](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Ascesa degli Eroi**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** e ![Partita ospitata](../../../apps/web/public/icons/mode/hosted-game.svg) **Partita ospitata**. In fondo alle modalità c'è **Dim. squadra**, \`‹ 4v4 ›\`: le frecce passano alla dimensione più piccola o più grande che la schermata può giocare. Ogni schermata ricorda la sua e si apre su una dimensione che può giocare (GvG su 8v8). Più in basso ci sono ![Editor personaggi](../../../apps/web/public/icons/mode/characters.svg) **Editor personaggi**, dove crei i tuoi personaggi, e ![Editor squadre](../../../apps/web/public/icons/mode/teams.svg) **Editor squadre**, dove crei le tue [Build di squadra](skills-and-builds.md#build-di-squadra), poi ![Partite](../../../apps/web/public/icons/mode/matches.svg) **Partite**, le [partite concluse](modes.md#registri-delle-partite) come le riportano i loro host, e le tue. Il gioco si apre sull'ultima che hai usato.
Su un telefono tenuto in verticale, la barra è nascosta dietro il pulsante in alto a sinistra dello schermo, che mostra l'icona della modalità attuale.

## Crea un personaggio

I tuoi personaggi sono le carte di **Editor personaggi**, dal più recente, con il personaggio generato al tuo primo avvio sempre per ultimo: una build PvX, che porta il suo nome.

1. Premi **Nuovo personaggio**.
2. Scegli una **professione primaria**, ciò che il tuo personaggio è soprattutto, e una **professione secondaria**, che ti presta le sue abilità ma non il suo attributo primario. Ovunque si veda un personaggio, in partita, nei menu o nell'interfaccia, l'icona della sua professione è quella della sua professione primaria nel colore della sua professione secondaria, o pallida se non ne ha.
3. Riempi la **Barra abilità** con otto abilità dalla libreria.
4. Spendi i **punti attributo**. Un attributo rende più forti le abilità che lo usano; i numeri nella descrizione di un'abilità cambiano mentre spendi.
5. Premi **Salva**.

L'editor ti avvisa quando una build non si può giocare, per esempio quando su una barra ci sono due abilità élite. Clicca sulla carta di un personaggio, o sul suo **Modifica**, per cambiarlo. Anche un personaggio senza abilità può giocare, solo con l'attacco automatico.

Un personaggio che le regole del gioco hanno reso non valido mostra strisce rosse e **Non valido**. Non puoi giocarlo finché non lo **Modifica** in una build valida e lo salvi.

Non sai cosa scegliere? Il personaggio iniziale casuale è segnato **Casuale**, con un bordo tratteggiato. **Rigenera** ti dà una nuova build casuale da provare. Le build casuali sono build PvP ben valutate del [wiki PvX](https://gwpvx.fandom.com/), ognuna con il nome del wiki e le sue professioni: "Gust (E/Me)".

Anche **Editor squadre** parte con una Build di squadra casuale, una squadra già pronta per una Lobby squadra per ogni dimensione, 2v2, 4v4 e 8v8, segnata allo stesso modo e sempre per ultima. Editor squadre elenca le Build di squadra della **Dim. squadra** della barra laterale, quindi quella casuale mostrata è della dimensione scelta lì. **Rigenera** mette al suo posto un'altra squadra pronta. Le squadre pronte sono le build PvP di squadra ben valutate del wiki PvX; una dimensione per cui PvX non ne ha riceve build PvX singole messe insieme. **Clona** salva una copia della squadra mostrata come tua Build di squadra e la apre, per cambiarla come vuoi. La dimensione di una Build di squadra si cambia nel suo editor: una dimensione minore toglie gli ultimi membri, una maggiore ne aggiunge di vuoti.

## Gioca un'Arena casuale

Il modo più rapido per entrare in uno scontro. In **Arena casuale**, clicca sulla carta del personaggio con cui vuoi giocare, scegli una dimensione, **1v1**, **2v2** o **4v4**, con le frecce di **Dim. squadra** nella barra, poi premi **Trova partita** nella barra del titolo e aspetta: finisci in una squadra con altri giocatori, contro un'altra squadra, su una mappa casuale. La coda aspetta in sottofondo: resti in Arena casuale e nel frattempo puoi andare ovunque, tra le tue build, l'equipaggiamento, Opzioni, Aiuto o l'editor musicale, ma non puoi cambiare personaggio, ospitare o entrare in una lobby, né cambiare la dimensione di una modalità. Arena a squadre e le altre schermate di lobby dicono che sei in coda; la dimensione indica quella con cui sei in coda, in ogni modalità. Un anello che gira a sinistra di **Aiuto** nella barra superiore indica che sei in coda; cliccalo per vedere la coda, il tempo atteso, quanti stanno cercando ed **Esci dalla coda**. Quando si trova una partita vieni portato alla sua schermata di sfida da dovunque tu sia. Se chiudi la scheda mentre aspetti, esci subito dalla coda.

A fine partita puoi scegliere **Di nuovo in coda**, o **Restate uniti** con la squadra con cui hai appena giocato.

Ogni partita termina sui suoi punteggi, in coda, ospitata o in una lobby, e accanto a essi due grafici raccontano la partita nel tempo; la schermata della coda li mostra di nuovo dopo una partita in coda. **Tu** traccia i danni inflitti, i danni subiti, le cure e l'Energia; **Squadre** traccia la riserva di salute di ogni squadra sopra i suoi danni totali. I segni sotto l'asse del tempo mostrano uccisioni, morti, interruzioni, conquiste e resurrezioni: punta su uno, o raggiungilo con Tab, per leggere cosa è successo. Premi una voce della legenda per nascondere o mostrare la sua linea. Su telefono i grafici stanno sotto i punteggi, che mostrano te e altri due finché non premi **Mostra tutto**.

**Le mie partite**, nella pagina [Partite](modes.md#registri-delle-partite), elenca le tue ultime 50 partite, dalla più recente: aprine una per vederne le build e, sotto **Statistiche** e **Diagramma**, rivederne punteggi e grafici. Sono conservate solo in questo browser, per la tua chiave giocatore attuale.

## Ospita o entra in una partita

Sei sempre in una lobby: dal momento in cui apri la pagina ne ospiti una tua. La lobby è il tuo gruppo: **Lobby** nella barra superiore, tra Classifica e Musica, apre una finestra con il link d'invito, Aperta/Chiusa ed Esci, e l'elenco di chi c'è; il badge li conta.

- **Invita:** premi **Copia link d'invito** nella finestra Lobby e manda il link ai tuoi amici. Contiene la chiave segreta della tua lobby, quindi condividilo solo con chi vuoi far entrare. Se il browser rifiuta di copiare, il link appare selezionato: copialo a mano.
- **Apri la tua lobby** prima che gli amici entrino: la tua lobby parte **Chiusa** (un lucchetto chiuso), e nessuno può entrare, nemmeno col link. Premi **Chiusa** nella finestra Lobby per aprirla: diventa una porta aperta evidenziata, **Aperta**, e chiunque abbia il link può entrare. Premilo di nuovo per chiuderla: gli amici già dentro restano, e non entra nessun altro. Un ospite vede il lucchetto e "Lobby chiusa" nella finestra Lobby finché è chiusa.
- **Entra:** apri il link d'invito che hai ricevuto, in una nuova scheda o incollato nella barra degli indirizzi di una già aperta. **Entra in una lobby**, nella finestra Lobby, accetta anche il link incollato. La tua lobby resta aperta finché non sei dentro. Una volta dentro, la finestra Lobby dice **Lobby**, e il suo **Esci** ti riporta a una nuova lobby tua, con un nuovo link d'invito. Un link aperto dalla schermata di una lobby o in partita ti chiede prima di tornare al menu. Se la connessione cade, o ricarichi o riapri la pagina, il tuo posto resta riservato per 30 secondi e ci vieni rimesso.
- **Rimuovi qualcuno:** da host, premi la **×** accanto al nome di un giocatore nella finestra Lobby, fuori dalla partita. Gli viene detto che l'host l'ha rimosso, riceve una nuova lobby sua e non può rientrare nella tua finché dura.
- **Condividi il tuo relay:** alcuni amici possono raggiungerti solo tramite un relay TURN. Quando un amico che ne gestisce uno ti manda il suo link relay, aprilo e premi **Usa**: diventa il tuo relay, ed è offerto in ogni lobby in cui ti trovi, non solo in quelle che ospiti. Un giocatore che non riesce a raggiungere direttamente l'host entra tramite il relay dopo qualche secondo, senza dover configurare nulla. Ogni giocatore riceve un proprio accesso, valido 1 ora e rinnovato finché resta, al massimo 8 giocatori per lobby. Lo mostra **Opzioni → relay (TURN)**: un giocatore che passa dal relay vi legge **Relay condiviso da** e il nome di chi lo condivide; mentre condividi, vi si legge **Relay condiviso con** quanti giocatori. Per smettere, togli la spunta da **Condividi il mio relay nelle mie lobby** in **Opzioni → relay (TURN)**. Un relay inserito lì a mano resta solo tuo.
- **Il tuo gruppo viene con te:** se nella tua lobby avevi degli amici, la barra superiore chiede prima (**Entra** per andare, Esc per restare), e una volta dentro loro ti seguono nella lobby del tuo amico. Chi non riesce a entrare, perché è piena o è stata chiusa nel frattempo, riceve una nuova lobby sua e il motivo.

**L'host sceglie la modalità** nella barra, e la schermata di tutti lo segue; le modalità di un ospite sono bloccate. **Editor personaggi**, **Editor squadre** e **Partite** sono aperti a tutti, e aprirli non fa uscire dalla lobby. Nella schermata di una modalità, entra in una squadra, e quando ci sono tutti l'host preme **Inizia partita**; i bot prendono ogni posto rimasto libero. La lobby elenca i giocatori per nome: quello che giochi è il personaggio che prendi nella Lobby squadra, quindi non ti serve un personaggio tuo per entrare. **Arena casuale** mette in coda solo se sei da solo nella tua lobby: lascia il gruppo o gioca una Partita ospitata. Gioca il personaggio scelto lì; se ne scegli un altro, lo giocherai dalla partita successiva.

**Arena a squadre**, **Ascesa degli Eroi** e **GvG** offrono solo le mappe della loro modalità: **Arena a squadre** quelle di Annientamento, Conta uccisioni e Annientamento del sacerdote, **Ascesa degli Eroi** quelle di Corsa alla reliquia, Re della collina e Conquista, e **GvG** quelle della Battaglia di gilda. **Partita ospitata** offre ogni mappa, e il suo host ne sceglie una sopra le squadre. Le tue **Build di squadra** stanno solo in **Editor squadre**, e non ne scegli nessuna prima della lobby. In **Partita ospitata**, quando l'host avvia, la lobby apre la [Lobby squadra](modes.md#lobby-squadra): lì proponi una Build di squadra, clicca su una carta, che mostra armi e abilità di ogni membro, per votarne una, o vota **Squadra predefinita casuale**, poi clicca su un posto per prendere uno dei suoi personaggi. Ogni passo aspetta che tutti i giocatori l'abbiano fatto. I posti elencano i giocatori e le loro professioni; il nome di un personaggio appare in partita.

In **Arena a squadre** (2, 4 o 8 per lato, la **Dim. squadra** dell'host), **Ascesa degli Eroi** e **GvG** (8 per lato) la tua lobby è uno schieramento, il tuo gruppo, e non ci sono Avvio né numero di bot: l'host preme **Trova partita**. Prima viene la Lobby squadra, solo con Build di squadra esattamente di quella dimensione; ogni posto che nessuno prende è un bot. Poi il gruppo va in coda, e lo stesso anello che gira a sinistra di **Aiuto** lo mostra: la sua finestra indica la coda (**Arena a squadre 2v2**, **Ascesa degli Eroi · turno 3**, **Gilda contro Gilda**) con il tempo atteso e, in Arena a squadre, quante squadre stanno cercando, la tua compresa: \`2 squadre in ricerca\`. Lì solo l'host ha **Esci dalla coda**. Se l'host chiude la sua scheda, il gruppo esce subito dalla coda. Quando si presenta un'altra squadra in coda per la stessa modalità, giocate contro su una delle mappe della modalità, ognuno con le proprie build, e poi tornate alla vostra lobby. L'host può uscire dalla coda dalla finestra dell'anello in qualsiasi momento; un ospite che esce porta fuori dalla coda tutto il gruppo. Finché non arriva un'altra squadra, la finestra dell'anello conta 30 s alla rovescia fino a un **riscaldamento**, sul suo pulsante **Inizia il riscaldamento ora**: una partita nella tua lobby contro una squadra di bot predefinita casuale. Non conta nulla, né punteggio né Cronologia partite, e per tutto il tempo resti in coda: il ☰ della partita diventa un anello che gira e lo indica, e l'host trova **Esci dalla coda** per primo nel suo elenco. Un riscaldamento segue l'altro finché non si trova una squadra; allora il riscaldamento finisce subito e vai alla tua partita. Invece di aspettare, l'host può premere **Inizia il riscaldamento ora**; un ospite vede il pulsante in grigio. Non ci sono riscaldamenti in [Ascesa degli Eroi](modes.md#ascesa-degli-eroi), che aspetta una squadra al tuo stesso turno.

![Arena a squadre: le frecce della dimensione della squadra in fondo alla barra e la squadra della tua lobby a cui unirti](../img/team-arena-1.png)

## Nome, tag di gilda e mantello

Apri **Opzioni** con la ⚙ nella barra superiore: la sezione **giocatore** contiene ciò che è tuo qualunque cosa giochi. Alla prima visita il gioco ti dà un **Nome**, come \`AshenWolf\`; scrivici sopra per cambiarlo. Se lo lasci vuoto, giochi come \`Giocatore\`. Scrivi accanto un **Tag gilda** di 2-4 lettere o cifre, e tutti lo vedranno dopo il tuo nome, come \`Ente [VIBE]\`. Con un tag impostato, sotto compare il designer di **Mantello gilda**: scegli qualsiasi colore per mantello e bordo, disegna un emblema, e il tuo corpo porterà il mantello in ogni partita: quando sei fermo pende dalle tue spalle, ondeggiando un po' al vento, quando ti muovi si stende dietro di te, tanto più lontano quanto più vai veloce, quando ti giri si volta in ritardo e quando ti fermi oscilla in avanti. Il suo emblema compare sul retro del mantello ogni volta che la tua figura volta le spalle alla telecamera. Lo mostrano anche i tuoi personaggi nel menu. **Nessun mantello** lo toglie. Un colore troppo vicino al blu della tua squadra o al rosso dei tuoi avversari viene spostato un po' lontano da esso quando è disegnato, così nessun mantello sembra una squadra.

Una modifica vale subito per la lobby in cui sei.

**Disegna il tuo emblema.** La griglia 16×16 dell'emblema è sempre sotto i colori del mantello e del bordo. Scegli un colore o **Vuoto**, poi disegna con la **Matita**, cancella con la **Gomma** o colora un'area con **Riempi**. **Aggiungi colore** dà all'emblema un altro colore, fino a 15, e il selettore di colore accanto cambia quello scelto, insieme a tutto ciò che vi è disegnato. **Parti da** mette sulla griglia una di otto forme nel colore scelto. **Specchio** dipinge insieme la metà sinistra e la destra. **Cancella tutto** svuota la griglia e **Indietro** torna indietro di un passo. La piccola vista accanto alla griglia mostra l'emblema grande come in partita. Ogni tratto viene tenuto appena lo finisci. Frecce e Spazio disegnano anche da tastiera.

**Copia link della gilda**, sotto il designer del mantello, copia un link con il tuo tag e il tuo mantello. Chi lo apre si vede chiedere **Unirti alla gilda [VIBE]?**: **Unisciti** gli dà il tuo tag e il tuo mantello, **No** non cambia nulla. Chiunque può inviare un link così e nessuno possiede un tag, quindi il gioco chiede sempre prima.

## Lingua

Il gioco parte nella lingua del tuo browser, se disponibile, altrimenti in inglese. Scegline un'altra in **Opzioni → lingua**: la pagina si ricarica in quella lingua e la mantiene da quel momento. Per ora i nomi di abilità, mappe e oggetti sono in inglese. Mentre sei in una lobby con altri, in coda o in partita la scelta è bloccata, perché ricaricare ti farebbe uscire. I nomi dei giocatori restano come li hanno scritti loro.

## Guardare una partita

In una lobby con una partita in corso, chiunque non sia in una squadra può premere **Guarda**. Vedi tutta la partita, entrambe le squadre, tutto **10 secondi dopo**, così chi guarda non può rivelare le mosse dell'altra squadra. Non puoi muoverti, bersagliare o lanciare. La telecamera segue un giocatore: **Tab** segue il prossimo vivo, **Shift+Tab** il precedente, e il riquadro del bersaglio mostra chi segui. **Esc** o **Esci** ti riporta alla lobby; la partita continua senza di te.

## Giocare online

Il gioco online è peer to peer: gli altri giocatori della tua partita vedono il tuo indirizzo IP.

## In partita

- Clicca sul terreno per camminare fin lì, o muoviti con **W A S D** o i tasti freccia.
- Clicca col destro su un nemico per bersagliarlo, o premi **Tab** per il prossimo. Premi **Space**, o clicca di nuovo col destro sul nemico, per attaccarlo.
- Le tue otto abilità sono da **1** a **8**, a partire dallo slot 1. Puoi anche cliccare su un'abilità nella barra per usarla.
- **Esc** annulla ciò che stai facendo. Ogni tasto si può cambiare in **Opzioni**, nella sezione comandi; il preset VibeWars mette le abilità su Q W E R e A S D F e muove con i tasti freccia. Li trovi tutti in [Comandi](controls.md).

Il pulsante [?], in alto a destra, riapre questo Aiuto; in partita sta in **☰**, in alto a destra.
`;export{e as default};
//# sourceMappingURL=getting-started-C8Hg6dTO.js.map