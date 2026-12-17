var e=`# Bots

Un **bot** est un joueur que le jeu contrôle pour toi. Dans un salon que tu
héberges, des bots prennent toutes les places libres : tu peux ainsi
t'entraîner, ou jouer avec moins d'amis.

## Qui joue un bot

Personne n'ajoute de bots : un salon ne liste que ses joueurs. À la fin du
[Salon d'équipe](modes.md#salon-déquipe), chaque camp joue le Build d'équipe
qu'il a choisi, et chacun de ses personnages que personne n'a pris est joué
par un bot, sous le nom de ce personnage. Un camp sans personne joue une
équipe préréglée au hasard, entièrement de bots. Quelqu'un qui part pendant
le Salon d'équipe laisse son personnage à un bot.

Dans le salon et le Salon d'équipe, un bot ressemble à n'importe qui. En
match, il porte l'étiquette **BOT** sur sa plaque de nom, le cadre de cible,
la fenêtre de groupe et le résumé du match. Sur un téléphone, la fenêtre de
groupe retire l'étiquette et le début de nom que partagent les bots, si bien
que chaque bot se lit comme son numéro et son build.

Les bots sont créés pour un seul match : une fois celui-ci fini, le salon
liste de nouveau ses joueurs, et les bots du match suivant sont créés à neuf.

## Comment les bots se battent

Un bot joue le rôle que son build lui donne. Celui qui manie une arme de
mêlée est en **première ligne** : il s'approche et attaque sa cible. Celui
qui a au moins deux soins ou protections à lancer sur un allié est un
**soigneur** : il se place derrière l'allié le plus blessé, loin des
ennemis. Quand au moins deux ennemis se concentrent sur un allié, un
soigneur place sa protection sur cet allié avant que le coup ne tombe. Un
soigneur garde assez d'énergie pour son soin ou sa protection le moins
cher, et ne descend en dessous que pour un allié en réel danger. Un bot qui a
deux maléfices pose son maléfice bon marché par-dessus son maléfice important,
pour que le retrait de maléfice d'un ennemi emporte d'abord le moins cher. Un
bot qui prive d'énergie brûle l'énergie du soigneur ennemi, pas celle du
Guerrier. Tous
les autres bots sont **à distance** : ils restent là où toutes leurs
attaques portent, et tiennent tête à un ennemi qui s'approche trop. Les bots
à distance et les soigneurs se déplacent là où moins d'ennemis peuvent les
atteindre, et utilisent les piliers comme abri. Une équipe se retourne sur
tout ennemi à portée qui passe sous 60% de santé, pour l'achever. En Roi de
la colline, tant que ton équipe ne tient pas l'autel, le Héros fantomatique
adverse sur l'autel passe même avant. Dans une équipe de bots, un bot qui
prend trop d'avance sur son équipe attend les autres avant de continuer. Les
bots de ton équipe restent plutôt avec toi : ceux de première ligne un pas
devant, ceux à distance à tes côtés, les soigneurs derrière, et ils te
suivent où que tu ailles. Une fois que tu es resté inactif un moment, ils
continuent à jouer comme le ferait une équipe de bots.
Tant que tu es actif, un bot qu'un combat a entraîné loin de toi revient vers toi, sauf s'il est gravement blessé ou si un ennemi est collé à lui.
Un bot de première ligne se retourne contre un ennemi qui attaque le soigneur ou les lanceurs de sorts de son équipe, sauf s'il est sur le point d'achever sa propre cible.
Un bot qui a un sort de zone le lance là où trois ennemis ou plus se tiennent ensemble, sauf si l'équipe achève un ennemi ou suit une cible annoncée.
Un bot doté d'une compétence qui estropie ou ralentit l'utilise sur un ennemi à ses côtés, ou sur un ennemi qui fond sur le soigneur ou les lanceurs de sorts de son équipe, avant la cible de l'équipe.

Face à une équipe qui a des compétences de zone, les bots à distance et les soigneurs restent écartés, pour qu'une seule explosion n'en touche pas deux. Ils ne renoncent jamais à un abri pour cela.

Un bot à distance ou un soigneur dont un ennemi s'approche trop se replie d'abord vers son bot de première ligne le plus proche, s'il y en a un assez près, et se bat là. Un attaquant au corps à corps ralenti, estropié par exemple, ne peut pas suivre : face à lui, il recule plutôt entre deux tirs.

Un bot sous un maléfice qui punit l'attaque ou l'incantation, comme Empathy ou Backfire, cesse de le faire jusqu'à la fin du maléfice.

Les archers et les lanciers prennent les hauteurs quand c'est sans danger.
Un bot que deux adversaires prennent pour cible, ou qui est sous la moitié de sa santé et la perd vite, se met hors de leur vue jusqu'à trois secondes : derrière un mur, sous une plateforme ou sur les hauteurs.
Sans ennemi à proximité, un bot actionne le levier qui ouvre un chemin plus court vers les ennemis. Deux bots abattent aussi un mur qui cache un chemin bien plus court, en le frappant de leurs armes.

Les bots attaquants gardent leurs gros coups, compétences d'attaque et sorts
de dégâts, et les lancent ensemble sur la cible de l'équipe : les dégâts
tombent d'un coup au lieu d'arriver au compte-gouttes pour qu'un soigneur
les efface. Le sort le plus lent part en premier, un plus rapide d'autant
plus tard qu'il est rapide. Pendant ce temps, ils continuent de frapper et
de lancer leurs maléfices et altérations. Un bot attend ses coéquipiers
quatre secondes au plus, et n'attend pas du tout pour achever un ennemi sous
30% de santé. Quand la cible est sous un enchantement protecteur comme
Protective Spirit ou Aegis, un bot qui a un retrait d'enchantement, comme
Strip Enchantment, l'enlève d'abord, et les autres retiennent leurs coups
en attendant. Sans retrait d'enchantement dans l'équipe, les bots laissent
un ennemi protégé et se tournent vers un autre jusqu'à la fin de
l'enchantement.

Un bot gravement blessé qui perd son combat se replie derrière son soigneur,
ou à sa base, et se repose hors de portée jusqu'à avoir récupéré l'essentiel
de sa santé.

Un bot ne ressuscite un allié tombé que si les ennemis ne sont pas sur le
corps, avec plus de ses alliés que d'ennemis autour, et jamais tant qu'un
ennemi proche cible le bot lui-même.

Les bots esquivent environ la moitié des projectiles qui les visent, comme
une Fireball ou la flèche d'une compétence d'attaque : s'arrêter ou tourner
marche pour eux comme pour toi.

Les bots contournent le sol en feu et les autres zones nocives quand le
détour n'est pas beaucoup plus long, et sortent de celle où ils se trouvent.
Ils sortent aussi d'une zone nuisible d'un adversaire, comme un puits, une protection contre eux ou une tempête, et combattent depuis son bord.

Un bot avec une interruption la garde pour les incantations qui comptent :
d'abord une résurrection ou un Héros fantomatique qui prend l'autel, puis un
soin ou une protection, une compétence d'élite, ou un gros coup comme une
compétence d'attaque ou un sort de dégâts. Il laisse passer tout le reste,
et un simple coup d'arme. Comme un joueur, il rate environ une de ces
incantations sur quatre.

Un bot prend un temps de réaction humain, une fraction de seconde, face à ce
qui se passe : une interruption rapide ou une esquive tardive peut le battre.

Quand personne dans ton équipe n'a annoncé de cible, un de tes bots annonce
l'ennemi sur lequel tes bots se concentrent, comme tu le ferais : tu vois le
marqueur et le nom du bot, pour pouvoir te joindre à eux. L'annonce d'un bot
montre seulement où vont les bots ; ils protègent quand même un coéquipier et
achèvent un ennemi mourant. Ton annonce l'emporte toujours : tous les bots de
l'équipe se concentrent sur ta cible, aucun bot ne remplace ton annonce, et
les bots n'annoncent à nouveau qu'une fois sa cible morte ou partie.

Dans un combat à trois équipes, les bots affrontent une équipe ennemie à la
fois : celle qui les attaque, ou, si personne ne le fait, la plus blessée à
portée. Ils restent sur cette équipe jusqu'à ce qu'une autre envoie nettement
plus de joueurs sur eux, et ne chargent pas une équipe fraîche tant qu'une
autre les attaque. Une cible annoncée par leur équipe passe en premier,
quelle que soit son équipe. Seuls les joueurs comptent : le fantôme ou les
gardes d'une équipe qui se trouvent à proximité ne poussent pas les bots à
se retourner contre elle.

## Bataille de guilde

Dans une Bataille de guilde, les bots jouent pour le drapeau et le
Seigneur de guilde. Un bot de chaque équipe, jamais un soigneur, va
chercher le drapeau de l'équipe et le plante sur le socle ; s'il meurt,
un autre prend le relais. Un bot te laisse le drapeau quand tu es sur le
point de le prendre toi-même, et te suit pendant que tu le portes. Les
bots renvoient chez lui un drapeau ennemi tombé quand aucun ennemi n'est
proche. Ils s'attaquent au Seigneur de guilde ennemi quand leur équipe a
deux joueurs ou plus d'avance, ou après 20 minutes si leur équipe n'a
pas infligé à ce Seigneur plus de dégâts que l'ennemi n'en a infligé au
leur. Quand ton propre Seigneur de guilde est attaqué, les bots
reviennent le défendre.

## Arène aléatoire

Une Arène aléatoire n'a aucun bot : chaque place est un vrai joueur, et tu
attends qu'il y en ait assez dans la file.
`;export{e as default};
//# sourceMappingURL=bots-DdDZjxum.js.map