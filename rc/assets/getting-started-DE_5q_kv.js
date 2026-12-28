var e=`# Bien démarrer

VibeWars est un combat d'équipes dans une petite arène. Chaque joueur amène
un personnage avec huit compétences. L'équipe qui gagne le combat gagne le
match. Pas de compte, rien à installer : le jeu tourne dans cet onglet du
navigateur. Joue au clavier et à la souris, ou au toucher sur téléphone ou
tablette : vois [Tactile](controls.md#tactile).

Sans accélération graphique matérielle, l’arène est dessinée sans ses lumières ni ses ombres, pour rester fluide.

## Le tutoriel

La première fois que tu ouvres VibeWars, il te propose un court tutoriel : une marche dans un canyon qui t'apprend à te déplacer et à combattre. Il continue ensuite dans le menu, une étape à la fois : change la spécialisation de ton personnage, monte une équipe de deux, puis inscris cette équipe dans la file pour un premier match 2v2 en Arène d'équipe. Tant qu'une étape désigne un contrôle, le reste du menu est assombri. Tu peux passer le tutoriel à tout moment avec **Passer le tutoriel**. Tu peux le rejouer à tout moment depuis **Aide → Recommencer le tutoriel**, dans le menu. La marche dans le canyon se termine par un dernier combat qui dure deux minutes au plus. Si personne n'a gagné d'ici là, il se termine par un match nul. La dernière étape du canyon est une salle sacrée : porte la relique au sanctuaire pour la bénédiction du fantôme, puis tire le levier caché qu'il te montre et passe par le téléporteur jusqu'à ce dernier combat.

## La colonne des modes

La colonne à gauche de l'écran principal contient les
[modes](modes.md), de haut en bas : ![Arène aléatoire](../../../apps/web/public/icons/mode/random-arena.svg) **Arène aléatoire**, ![Arène d'équipe](../../../apps/web/public/icons/mode/team-arena.svg) **Arène d'équipe**,
![Ascension des héros](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Ascension des héros**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** et ![Partie hébergée](../../../apps/web/public/icons/mode/hosted-game.svg) **Partie hébergée**. Sous les modes se
trouve la **Taille d'équipe**, \`‹ 4v4 ›\` : les flèches passent à la taille
immédiatement inférieure ou supérieure que l'écran propose. Chaque écran
retient la sienne, et s'ouvre sur une taille qu'il propose (GvG en 8v8).
En dessous se trouvent l'![Atelier de personnages](../../../apps/web/public/icons/mode/characters.svg) **Atelier de personnages**, où tu crées tes
personnages, et l'![Atelier d'équipes](../../../apps/web/public/icons/mode/teams.svg) **Atelier d'équipes**, où tu crées tes
[Builds d'équipe](skills-and-builds.md#builds-déquipe), puis
![Matchs](../../../apps/web/public/icons/mode/matches.svg) **Matchs**, l'[historique des matchs](modes.md#historique-des-matchs) terminés
tels que leurs hôtes les déclarent, et les tiens. Le jeu s'ouvre sur le dernier que tu as
utilisé.
Sur un téléphone tenu à la verticale, la barre est rangée derrière le bouton en haut à gauche de l'écran, qui affiche l'icône du mode actuel.

## Créer un personnage

Tes personnages sont les cartes de l'**Atelier de personnages**, du plus
récent au plus ancien, le personnage tiré à ton premier démarrage toujours en
dernier : un build PvX, nommé d'après celui-ci.

1. Appuie sur **Nouveau personnage**.
2. Choisis une **profession principale**, ce qu'est surtout ton personnage, et
   une **profession secondaire**, qui te prête ses compétences mais pas son
   attribut principal.
   Partout où un personnage apparaît, en match, dans les menus ou dans l'interface, l'icône de sa profession est celle de sa profession principale dans la couleur de sa profession secondaire, ou pâle s'il n'en a pas.
3. Remplis la **barre de compétences** avec huit compétences de la
   bibliothèque de compétences.
4. Dépense tes **points d'attribut**. Un attribut renforce les compétences qui
   l'utilisent ; les nombres dans la description d'une compétence changent à
   mesure que tu dépenses.
5. Appuie sur **Sauver**.

L'éditeur te prévient quand un build n'est pas jouable, par exemple quand deux
compétences d'élite sont sur une même barre. Clique sur la carte d'un
personnage, ou sur son **Éditer**, pour le modifier. Un personnage sans
compétence peut jouer aussi, en attaque automatique seulement.

Un personnage dont les règles du jeu ont changé affiche des bandes rouges et
**Invalide**. Tu ne peux pas le jouer tant que tu ne l'as pas passé par
**Éditer** pour en faire un build légal et enregistré.

Tu ne sais pas quoi prendre ? Le personnage de départ aléatoire est marqué
**Aléatoire**, avec un contour en pointillés. **Relancer** dessus te donne un
nouveau build aléatoire à essayer. Les builds aléatoires sont des builds PvP
bien notés du [wiki PvX](https://gwpvx.fandom.com/), chacun nommé comme sur le
wiki, avec ses professions : « Gust (E/Me) ».

L'**Atelier d'équipes** commence aussi avec un Build d'équipe aléatoire, une
équipe prête pour un Salon d'équipe à chaque taille, 2v2, 4v4 et 8v8, marquée
de la même façon et toujours en dernier. L'Atelier d'équipes liste les Builds
d'équipe de la **Taille d'équipe** de la barre latérale : celui qui s'affiche
est donc de la taille choisie là. **Relancer** met une autre équipe prête à sa
place. Les équipes prêtes sont les builds d'équipe PvP bien notés du wiki PvX ;
une taille que PvX n'a pas reçoit des builds solo PvX assemblés. **Cloner**
enregistre une copie de l'équipe affichée comme ton propre Build d'équipe et
l'ouvre, à modifier comme tu veux.
La taille d'un Build d'équipe se change dans son éditeur : une taille plus
petite retire les derniers membres, une plus grande en ajoute des vierges.

## Jouer une Arène aléatoire

Le moyen le plus rapide d'entrer dans un combat. Sur **Arène aléatoire**,
clique sur la carte du personnage que tu joues, choisis une taille d'équipe,
**1v1**, **2v2** ou **4v4**, avec les flèches de la **Taille d'équipe** de la
colonne, puis appuie sur **Trouver un match** dans la barre de titre, et attends : tu es
placé dans une équipe avec d'autres joueurs, contre une autre équipe, sur une
carte aléatoire. La file attend en arrière-plan : tu restes sur Arène aléatoire
et peux aller partout entre-temps, tes builds, ton équipement, les Options,
l'Aide ou l'éditeur de musique, mais pas changer de personnage, héberger ou
rejoindre un salon, ni changer la taille d'équipe d'un mode. Arène d'équipe et
les autres écrans de salon indiquent que tu es dans une file ;
la taille d'équipe affiche celle de ta file, sur chaque mode. Un anneau qui
tourne à gauche d'**Aide** dans la barre du haut montre que tu es dans une
file ; clique dessus pour voir la file, le temps d'attente, combien de joueurs
cherchent et **Quitter la file**. Quand un match est trouvé, tu es amené à son
écran de versus d'où que tu sois. Fermer l'onglet pendant l'attente te retire
aussitôt de la file.

Quand tu gagnes, le match suivant vient tout seul. Une équipe gagnante reste ensemble et retourne dans la file d'un bloc, sauf si tu appuies sur **Quitter l'équipe** ; un gagnant sans équipe complète retourne seul dans la file au bout de 10 secondes, sauf si tu appuies sur **Arrêter**. Après une défaite ou un match nul, tu peux **Relancer la file**.

Chaque match se termine sur ses scores, en file, hébergé ou dans un salon, et à
côté d'eux deux graphiques racontent le match dans le temps ; l'écran de la
file les montre de nouveau après un match en file. **Regarder**, au-dessus des
scores, quitte le match et le rejoue ; tu le retrouves plus tard sur la page
**Matchs** aussi. **Vous** trace tes dégâts infligés, tes dégâts subis, tes
soins et ton Énergie ; **Équipes** trace la réserve de santé de chaque équipe
au-dessus de ses dégâts totaux. Des repères sous l'axe du temps montrent les
éliminations, les morts, les interruptions, les captures et les résurrections :
pointe sur l'un d'eux, ou atteins-le avec Tab, pour lire ce qui s'est passé.
Appuie sur une entrée de la légende pour masquer ou afficher sa courbe. Sur
téléphone, les graphiques se placent sous les scores, qui te montrent avec deux
autres joueurs jusqu'à **Tout afficher**.

**Mes parties**, sur la page [Matchs](modes.md#historique-des-matchs), liste tes 50 dernières parties, les plus récentes d’abord : ouvres-en une pour voir ses builds et, sous **Statistiques** et **Diagramme**, revoir ses scores et ses graphiques. Elles ne sont gardées que dans ce navigateur, pour ta clé de joueur actuelle.

## Héberger ou rejoindre un match

Tu es toujours dans un salon : dès que la page s'ouvre, elle en héberge un à
toi. Le salon est ton groupe : **Salon** dans la barre du haut, entre Classement
et Musique, ouvre une fenêtre avec le lien d'invitation, Ouvert/Fermé et
Quitter, et la liste de qui s'y trouve ; sa pastille les compte.

- **Inviter :** appuie sur **Copier l'invitation** dans la fenêtre Salon et
  envoie le lien à tes amis. Il contient la clé secrète de ton salon, partage-le
  donc seulement avec les gens que tu veux voir entrer. Si ton navigateur
  refuse de copier, le lien s'affiche sélectionné : copie-le à la main.
- **Ouvre ton salon** avant que tes amis n'entrent : ton salon commence
  **Fermé** (un cadenas fermé), et personne ne peut le rejoindre, même avec le
  lien. Appuie sur **Fermé** dans la fenêtre Salon pour l'ouvrir : il devient
  une porte ouverte mise en évidence, **Ouvert**, et toute personne ayant le
  lien peut alors entrer. Appuie à nouveau pour le fermer : les amis déjà là
  restent, et personne de nouveau n'entre. Un invité voit le cadenas et
  « Salon fermé » dans la fenêtre Salon tant qu'il est fermé.
- **Rejoindre :** ouvre le lien d'invitation reçu, dans un nouvel onglet ou
  collé dans la barre d'adresse d'un onglet déjà ouvert. **Rejoindre un salon**, dans la fenêtre Salon, accepte aussi le lien collé. Ton salon reste
  ouvert jusqu'à ce que tu sois entré. Une fois dedans, la fenêtre Salon
  indique **Salon**, et son **Quitter** te ramène à un nouveau salon à toi, avec
  un nouveau lien d'invitation. Un lien ouvert sur l'écran d'un salon ou en
  match te demande de revenir d'abord au menu. Si ta connexion saute, ou si tu
  recharges ou rouvres la page, ta place est gardée 30 secondes et tu y es
  remis.
- **Retirer quelqu'un :** en tant qu'hôte, appuie sur le **×** à côté du nom
  d'un joueur dans la fenêtre Salon, hors match. On lui dit que l'hôte l'a
  retiré, il reçoit un nouveau salon à lui, et ne peut pas revenir dans le tien
  tant qu'il existe.
- **Quand l'hôte s'en va :** si l'hôte appuie sur **Quitter** pendant que le groupe est dans le salon, sans chercher de partie ni en jouer une, le joueur suivant de la liste devient l'hôte et vous restez ensemble, avec le même mode, la même carte, les mêmes équipes et le même réglage Ouvert/Fermé. Les bots ne restent pas, et les joueurs retirés par l'ancien hôte restent dehors. Tous ceux qui restent apprennent qui est parti et qui est l'hôte désormais. Un hôte seul dans le salon le quitte simplement.
- **Partager ton relais :** certains amis ne peuvent te joindre que par un
  relais TURN. Quand un ami qui en gère un t'envoie son lien de relais, ouvre-le
  et appuie sur **Utiliser** : il devient ton relais, proposé dans tout salon
  où tu es, pas seulement ceux que tu héberges. Un joueur qui ne peut pas
  joindre l'hôte directement passe alors par lui après quelques secondes, sans
  rien configurer. Chaque joueur reçoit son propre accès, valable 1 heure et
  renouvelé tant qu'il reste, 8 joueurs au plus par salon. **Options → relais
  (TURN)** l'affiche : un joueur relayé ainsi y lit **Relais partagé par** et
  le nom de celui qui partage ; pendant que tu partages, il y est indiqué
  **Relais partagé avec** et le nombre de joueurs. Pour arrêter, décoche **Partager mon relais avec mes
  salons** dans **Options → relais (TURN)**. Un relais que tu y saisis à la main
  reste toujours le tien.
- **Ton groupe te suit :** si tu avais des amis dans ton salon, la barre du
  haut demande d'abord (**Entrer** pour y aller, Esc pour rester), et une fois
  dedans, ils te suivent dans le salon de ton ami. Celui qui ne peut pas entrer,
  parce qu'il est plein ou a été fermé entre-temps, reçoit un nouveau salon à
  lui et en apprend la raison.

**L'hôte choisit le mode** dans la colonne, et l'écran de chacun suit ; les
modes d'un invité sont verrouillés. L'**Atelier de personnages**, l'**Atelier
d'équipes** et **Matchs** sont ouverts à tous, et en ouvrir un ne quitte pas le
salon. Sur l'écran d'un mode, rejoins une équipe, et quand tout le monde est
là, l'hôte appuie sur **Lancer le match** ; les bots prennent toutes les places
libres. Le salon liste les joueurs par nom : ce que tu joues, c'est le
personnage que tu prends dans le Salon d'équipe, tu n'as donc pas besoin d'un
personnage à toi pour entrer. L'**Arène aléatoire** ne lance la file que si tu
es seul dans ton salon : quitte le groupe, ou joue une Partie hébergée. Elle
joue le personnage choisi là ; choisis-en un autre, et tu le joues dès le match
suivant.

**Arène d'équipe**, **Ascension des héros** et **GvG** ne proposent que les
cartes de leur mode : **Arène d'équipe** celles d'Annihilation, de Décompte et
d'Annihilation de prêtre, **Ascension des héros** celles de Course aux reliques,
de Roi de la colline et de Points de capture, et **GvG** celles de la Bataille
de guilde. **Partie hébergée** propose toutes les cartes, et son hôte en choisit une au-dessus des équipes. Tes **Builds
d'équipe** ne sont que dans l'**Atelier d'équipes**, et tu n'en choisis aucun
avant le salon. Sur **Partie hébergée**, quand l'hôte lance, le salon ouvre le
[Salon d'équipe](modes.md#salon-déquipe) : propose-y un Build d'équipe, clique
sur une carte, qui montre les armes et compétences de chaque membre, pour voter
pour elle, ou vote pour la carte **Aléatoire**, puis clique sur une place
pour prendre un de ses personnages. Chaque étape attend que tous les joueurs
l'aient faite. Les
places listent les joueurs et leurs professions ; le nom d'un personnage
s'affiche en match.

Sur **Arène d'équipe** (2, 4 ou 8 par camp, la **Taille d'équipe** de l'hôte
dans la colonne),
**Ascension des héros** et **GvG** (8 par camp), ton salon est un camp, ton
groupe, et il n'y a ni Lancer, ni nombre de bots, ni **Trouver un match** : le
Salon d'équipe s'ouvre dès que l'hôte ouvre le mode, pour chaque joueur du
groupe, avec seulement des Builds d'équipe d'exactement cette taille ; chaque
place que personne ne prend est un bot. La colonne reste à côté et sert de
sortie : toute autre entrée de la colonne quitte le salon et ouvre cette
entrée. La recherche démarre d'elle-même une
fois le build choisi et chaque joueur assis à une place : le groupe entre dans la file, et le même anneau à gauche d'**Aide**
l'indique : sa fenêtre nomme la file (**Arène d'équipe 2v2**, **Ascension des
héros · manche 3**, **Guilde contre guilde**) avec le temps d'attente, et en
Arène d'équipe combien d'équipes cherchent, la tienne comprise :
\`2 équipes en recherche\`. Seul l'hôte y a **Quitter la file**. Fermer l'onglet
de l'hôte retire aussitôt le groupe de la file. Quand une autre équipe en file
du même mode arrive, vous jouez sur l'une des cartes du mode, chaque camp avec
ses propres builds, puis vous revenez à votre salon. L'hôte peut quitter la file depuis la fenêtre de l'anneau à tout moment, et le
groupe revient au vote de son Salon d'équipe ; un invité qui part retire tout le groupe de
la file. Tant qu'aucune autre équipe n'arrive, la fenêtre de l'anneau
décompte 30 s jusqu'à un **échauffement**, sur son bouton **Lancer l'échauffement** : un match dans ton propre
salon contre une équipe préréglée de bots au hasard. Il ne compte pour rien,
ni classement ni Historique des parties, et vous restez dans la file tout du
long : le ☰ du match devient un anneau qui tourne et le rappelle, et l'hôte
trouve **Quitter la file** en premier dans sa liste. Quand un
échauffement se termine, vous restez sur son résultat, et le suivant démarre
10 s plus tard ; **Retour au salon** vous ramène entre-temps au salon du groupe,
toujours dans la file. Les échauffements
s'enchaînent jusqu'à ce qu'une équipe soit trouvée ; l'échauffement s'arrête
alors aussitôt et vous partez à votre match. L'hôte peut appuyer sur
**Lancer l'échauffement** plutôt que d'attendre ; un invité voit le bouton grisé.
Il n'y a pas d'échauffement en
[Ascension des héros](modes.md#ascension-des-héros), qui attend une équipe de
ta manche.

![Arène par équipes : les flèches de taille d'équipe au bas du rail, et l'équipe de ton salon à rejoindre](../img/team-arena-1.png)

## Ton nom, ton tag de guilde et ta cape

Ouvre les **Options** avec le ⚙ de la barre du haut : sa section **joueur**
contient ce qui est à toi quoi que tu joues. Le jeu te donne un **Nom** à ta
première visite, comme \`AshenWolf\` ; écris par-dessus pour le changer. Vide, tu
joues sous le nom \`Joueur\`. Tape un **Tag de guilde** de 2 à 4 lettres ou
chiffres à côté, et tout le monde le voit après ton nom, comme \`Ente [VIBE]\`.
Avec un tag, le créateur de **Cape de guilde** apparaît en dessous : choisis la
couleur de cape et de bordure que tu veux, dessine un emblème, et ton corps porte la
cape dans chaque match : elle pend de tes épaules quand tu
es immobile, ondulant un peu au vent, flotte derrière toi quand tu bouges, d'autant plus
loin que tu vas vite, pivote en retard quand tu tournes et se balance vers l'avant quand
tu t'arrêtes. Son emblème s'affiche au
dos de la cape chaque fois que ta figurine se détourne de la caméra. Tes personnages dans le
menu la montrent aussi. **Sans cape** la retire. Une couleur trop proche du bleu de ton équipe ou du rouge de tes adversaires en est un peu écartée quand elle est dessinée, pour qu'aucune cape ne ressemble à une équipe.

Un changement s'applique tout de suite au salon où tu es.

**Dessine ton emblème.** La grille d'emblème de 16×16 est toujours sous les couleurs de la cape et de la bordure. Choisis une couleur ou **Vide**, puis dessine au **Crayon**, efface à la **Gomme** ou colore une zone avec **Remplir**. **Ajouter une couleur** donne une couleur de plus à l'emblème, jusqu'à 15, et le sélecteur de couleur à côté change celle choisie, avec tout ce qui est dessiné dans cette couleur. **Partir de** pose une des huit formes sur la grille dans la couleur choisie. **Miroir** peint les moitiés gauche et droite à la fois. **Tout effacer** vide la grille et **Défaire** revient d'un pas. La petite vue à côté de la grille montre l'emblème à sa taille en match. Chaque trait est gardé dès que tu le termines. Les flèches et Espace dessinent aussi au clavier.

**Copier le lien de guilde**, sous le créateur de cape, copie un lien qui porte ton tag et ta cape. Qui l'ouvre voit **Rejoindre la guilde [VIBE] ?** : **Rejoindre** lui donne ton tag et ta cape, **Non** ne change rien. N'importe qui peut envoyer un tel lien et personne ne possède un tag, donc le jeu demande toujours d'abord.

## Langue

Le jeu démarre dans la langue de ton navigateur s'il l'a, sinon en anglais.
Choisis-en une autre dans **Options → Langue** : la page se recharge dans
celle-ci, et la garde ensuite. Les noms des compétences, des cartes et des
objets sont en anglais pour l'instant. Tant que tu es dans un salon avec
d'autres, dans une file ou en match, le choix est verrouillé, car le
rechargement te ferait sortir. Les noms des joueurs restent tels qu'ils les ont
écrits.

## Regarder un match

Dans un salon dont le match est en cours, toute personne qui n'est pas dans une
équipe peut appuyer sur **Regarder**. Tu vois tout le match, les deux équipes,
tout **10 secondes en retard**, pour que personne ne puisse annoncer les
mouvements de l'autre équipe. Tu ne peux ni bouger, ni cibler, ni lancer. La
caméra suit un joueur : **Tab** suit le suivant en vie, **Shift+Tab** le
précédent, et le cadre de cible montre qui tu suis. **Esc** ou **Quitter** te
ramène au salon ; le match continue sans toi.

## Jouer en ligne

Le jeu en ligne est de pair à pair : les autres joueurs de ton match voient ton
adresse IP.

## En match

- Clique au sol pour y marcher, ou bouge avec **W A S D** ou les flèches.
- Clic droit sur un ennemi pour le cibler, ou appuie sur **Tab** pour le
  suivant. Appuie sur **Space**, ou double-clic sur l'ennemi, pour
  l'attaquer.
- Tes huit compétences sont sur **1** à **8**, emplacement 1 en premier. Tu peux
  aussi cliquer sur une compétence de la barre pour l'utiliser.
- **Esc** annule ce que tu fais. Chaque touche se change dans **Options**, sous
  **commandes** ; le profil VibeWars met les compétences sur Q W E R et A S D F
  et le déplacement sur les flèches. Tout est dans [Commandes](controls.md).

Le bouton [?], en haut à droite, rouvre cette Aide ; en match, il est dans **☰**, en haut à droite.
`;export{e as default};
//# sourceMappingURL=getting-started-DE_5q_kv.js.map