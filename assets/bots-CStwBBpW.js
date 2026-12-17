var e=`# Bots

Um **bot** é um jogador controlado pelo jogo. Em uma sala que você
hospeda, os bots ocupam toda vaga que ninguém pegar, para você treinar ou
jogar com menos amigos.

## Quem joga como bot

Ninguém adiciona bots: uma sala lista só as pessoas. Quando a
[Sala de Equipe](modes.md#sala-de-equipe) termina, cada lado joga a Build
de Equipe que escolheu, e cada personagem que ninguém pegou é jogado por
um bot, com o nome desse personagem. Um lado sem ninguém joga uma equipe
predefinida aleatória, só de bots. Quem sai durante a Sala de Equipe deixa
seu personagem para um bot.

Na sala e na Sala de Equipe, um bot parece um jogador qualquer. Na
partida, ele leva a marca **BOT** na placa de nome, no quadro do alvo, na
janela do grupo e no resumo da partida. No celular, a janela do grupo tira
a marca e o começo do nome que os bots compartilham, então cada bot aparece
como seu número e sua build.

Os bots são feitos para uma partida: quando ela acaba, a sala volta a
listar só as pessoas, e os bots da próxima partida são criados do zero.

## Como os bots lutam

Um bot joga o papel que a build dele dá. Quem usa arma corpo a corpo é da
**linha de frente**: avança e ataca o alvo. Quem tem duas ou mais curas
ou proteções para usar em um aliado é **curandeiro**: fica atrás do
aliado mais ferido, longe dos inimigos. Quando dois ou mais inimigos
focam um aliado, o curandeiro coloca a proteção nele antes do golpe
acertar. O curandeiro guarda energia suficiente para sua cura ou
proteção mais barata, e só gasta abaixo disso com um aliado em perigo real. Um
bot com duas maldições põe a maldição barata por cima da importante, para que a
remoção de maldições de um inimigo leve primeiro a barata. Um bot com negação de
energia queima a energia do curandeiro inimigo, não a do Guerreiro. Todos os
outros bots
são **à distância**: ficam onde todos os
seus ataques alcançam e param para lutar com um inimigo que chega perto
demais. Bots à distância e curandeiros vão para onde menos inimigos os
alcançam e usam pilares como cobertura. Uma equipe se volta contra
qualquer inimigo ao alcance que caia abaixo de 60% de vida, para
acabar com ele. Em Rei da Colina, enquanto sua equipe não controla o
altar, o Herói Fantasmagórico da outra equipe no altar vem antes até
disso. Em uma equipe só de bots, um bot que se adianta demais espera os
outros antes de seguir. Já os bots da sua equipe ficam com você: os da
linha de frente um passo à frente, os à distância ao seu lado, os
curandeiros atrás, e eles seguem você aonde você for. Depois que você
fica parado por algum tempo, eles continuam jogando como uma equipe só de
bots jogaria.
Enquanto você estiver ativo, um bot que uma luta afastou de você volta para perto de você, a menos que esteja muito ferido ou tenha um inimigo colado nele.
Um bot da linha de frente se volta contra um inimigo que ataca o curandeiro ou os conjuradores do seu time, a menos que esteja prestes a acabar com o próprio alvo.
Um bot com um feitiço de área o lança onde três ou mais inimigos estão juntos, a menos que o time esteja acabando com um inimigo ou seguindo um alvo marcado.
Um bot com uma habilidade que aleija ou abranda usa-a num inimigo ao seu lado, ou num que ataca o curandeiro ou os conjuradores da equipa, antes do alvo da equipa.

Contra uma equipe com habilidades de área, os bots à distância e os curandeiros ficam afastados, para que uma explosão não atinja dois deles. Nunca abrem mão de cobertura para isso.

Um bot à distância ou curandeiro de quem um inimigo chega perto demais recua primeiro até o seu bot da linha de frente mais próximo, se houver um perto o bastante, e luta ali. Um atacante corpo a corpo desacelerado, aleijado por exemplo, não consegue acompanhar, então diante dele o bot recua entre os disparos.

Um bot sob uma maldição que pune atacar ou lançar feitiços, como Empathy ou Backfire, para de fazê-lo até a maldição acabar.

Arqueiros e lanceiros tomam o terreno alto quando é seguro.
Um bot que dois inimigos focam, ou que está abaixo de metade da vida e a perde depressa, esconde-se da vista deles até três segundos: atrás de um muro, sob uma plataforma ou em terreno alto.
Sem nenhum inimigo por perto, um bot puxa a alavanca que abre um caminho mais curto até os inimigos. Dois bots também derrubam uma parede que esconde um caminho muito mais curto, golpeando-a com as suas armas.

Os bots de dano guardam os golpes grandes, habilidades de ataque e
feitiços de dano, e os soltam juntos no alvo da equipe, para que o dano
caia de uma vez em vez de pingar devagar e ser curado: o feitiço mais
lento sai primeiro, e um mais rápido sai depois na medida em que é mais
rápido. Enquanto isso, eles continuam golpeando e conjurando maldições e
condições. Um bot espera os colegas no máximo quatro segundos e nem
espera para acabar com um inimigo abaixo de 30% de vida. Quando o alvo
está sob um encantamento protetor, como Protective Spirit ou Aegis, um
bot que remove encantamentos, como com Strip Enchantment, tira esse
encantamento primeiro, e os outros seguram os golpes para isso. Sem
ninguém na equipe que remova encantamentos, os bots deixam o inimigo
protegido e passam para outro até o encantamento acabar.

Um bot muito ferido que está perdendo a luta recua para trás do
curandeiro ou para a base e descansa fora de alcance até recuperar a
maior parte da vida.

Um bot só ressuscita um aliado caído quando os inimigos não estão em cima
do corpo, quando há mais gente da equipe dele do que da deles perto do
corpo, e nunca enquanto um inimigo próximo está mirando nele.

Os bots desviam de cerca de metade dos disparos mirados neles, como um
Fireball ou a flecha de uma habilidade de ataque, então parar ou virar
funciona com eles como funciona com você.

Os bots contornam o chão em chamas e outras zonas nocivas quando o desvio
não é muito mais longo, e saem de qualquer uma em que estejam.
Também saem da área nociva de um adversário, como um poço, uma proteção contra eles ou uma tempestade, e lutam a partir da borda.

Um bot com interrupção a guarda para as conjurações que importam: uma
ressurreição ou um Herói Fantasmagórico tomando o altar primeiro, depois
uma cura ou proteção, uma habilidade de elite ou um golpe grande, como
uma habilidade de ataque ou um feitiço de dano. Todo o resto, e um golpe
simples de arma, ele deixa passar. Como um jogador, ele erra cerca de uma
em cada quatro dessas conjurações.

Um bot leva um instante humano, uma fração de segundo, para reagir ao que
acontece, então uma interrupção rápida ou uma esquiva de última hora
podem vencê-lo.

Quando ninguém da sua equipe tem um alvo anunciado, um dos seus bots
anuncia o inimigo em que os seus bots estão concentrados, assim como
você faria: você vê o marcador e o nome do bot, para poder se juntar a
eles. O anúncio de um bot só mostra para onde os bots estão indo; eles
ainda protegem um colega de equipe e finalizam um inimigo quase morto.
Um anúncio seu sempre vence: todos os bots da equipe se concentram no
seu alvo, nenhum bot substitui o seu anúncio, e os bots só anunciam de
novo quando o alvo dele estiver morto ou tiver sumido.

Em uma luta de três equipes, os bots enfrentam uma equipe inimiga por
vez: a que os está atacando ou, se ninguém estiver, a mais ferida ao
alcance. Eles continuam nessa equipe até outra colocar claramente mais
jogadores sobre eles, e não avançam contra uma equipe descansada enquanto
outra os ataca. Um alvo anunciado pela equipe deles vem primeiro, seja de
qual equipe for. Só jogadores contam: o fantasma ou os guardas de uma
equipe por perto não fazem os bots se voltarem contra ela.

## Batalha de Guildas

Em uma Batalha de Guildas, os bots jogam pela bandeira e pelo Lorde da
Guilda. Um bot de cada equipe, nunca um curandeiro, busca a bandeira da
equipe e a finca no suporte; se ele morrer, outro assume. Um bot deixa a
bandeira para você quando você está prestes a pegá-la, e segue você
enquanto a carrega. Os bots mandam de volta para casa uma bandeira
inimiga caída quando não há inimigo por perto. Eles vão atrás do Lorde
da Guilda inimigo quando a equipe deles tem dois ou mais jogadores a
mais, ou depois de 20 minutos se a equipe deles não causou mais dano a
esse Lorde do que o inimigo causou ao deles. Quando o seu próprio Lorde
da Guilda é atacado, os bots voltam para defendê-lo.

## Arena Aleatória

Uma Arena Aleatória não tem bots: toda vaga é de um jogador de verdade, e
você espera até haver gente suficiente na fila.
`;export{e as default};
//# sourceMappingURL=bots-CStwBBpW.js.map