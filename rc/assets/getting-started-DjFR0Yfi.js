var e=`# Primeiros passos

VibeWars é uma luta em equipe em uma arena pequena. Cada jogador leva um
personagem com oito habilidades. A equipe que vence a luta vence a
partida. Você não precisa de conta nem de instalar nada: o jogo roda
nesta aba do navegador. Jogue com teclado e mouse, ou no celular ou
tablet por toque: veja [Toque](controls.md#toque).

Sem aceleração gráfica por hardware, a arena é desenhada sem as suas luzes e sombras, para continuar fluida.

## O tutorial

Na primeira vez que você abre o VibeWars, ele oferece um tutorial curto: uma caminhada por um cânion que ensina a se mover e a lutar. Depois ele continua no menu, um passo de cada vez: mude a especialização do seu personagem, monte uma equipe de dois e coloque essa equipe na fila para uma primeira partida 2v2 na Arena de Equipes. Enquanto um passo aponta para um controle, o resto do menu fica escurecido. Você pode pular o tutorial a qualquer momento com **Saltar tutorial**. Podes jogá-lo de novo a qualquer momento em **Ajuda → Reiniciar tutorial**, no menu. A caminhada pelo desfiladeiro termina em uma última luta que dura no máximo dois minutos. Se ninguém tiver vencido até lá, termina empatada. A última paragem do desfiladeiro é um salão sagrado: leva a relíquia ao santuário para receber a bênção do fantasma, depois puxa a alavanca escondida que ele te mostra e entra pelo teletransportador nesse último combate.

## A barra de modos

A barra à esquerda da tela principal tem os [modos](modes.md), de cima
para baixo: ![Arena Aleatória](../../../apps/web/public/icons/mode/random-arena.svg) **Arena Aleatória**, ![Arena de Equipes](../../../apps/web/public/icons/mode/team-arena.svg) **Arena de Equipes**,
![Ascensão dos Heróis](../../../apps/web/public/icons/mode/heroes-ascent.svg) **Ascensão dos Heróis**, ![GvG](../../../apps/web/public/icons/mode/gvg.svg) **GvG** e ![Partida Hospedada](../../../apps/web/public/icons/mode/hosted-game.svg) **Partida Hospedada**. Abaixo dos
modos fica o **Tamanho**, \`‹ 4v4 ›\`: as setas passam para o próximo
tamanho menor ou maior que a tela joga. Cada tela lembra o seu e abre em
um tamanho que ela joga (GvG em 8v8). Mais abaixo ficam ![Criador de Personagem](../../../apps/web/public/icons/mode/characters.svg) **Criador de
Personagem**, onde você faz seus personagens, e ![Criador de Equipes](../../../apps/web/public/icons/mode/teams.svg) **Criador de Equipes**,
onde você faz suas [Builds de Equipe](skills-and-builds.md#builds-de-equipe),
e depois ![Partidas](../../../apps/web/public/icons/mode/matches.svg) **Partidas**, as [partidas terminadas](modes.md#registros-de-partidas),
como os hosts as informam, e as suas. O jogo abre na última que você usou.
Num telemóvel na vertical, a barra fica recolhida atrás do botão no canto superior esquerdo do ecrã, que mostra o ícone do modo atual.

## Crie um personagem

Seus personagens são os cartões do **Criador de Personagem**, os mais
novos primeiro, e o personagem sorteado no seu primeiro início fica sempre
por último: uma build PvX, com o nome dela.

1. Pressione **Novo personagem**.
2. Escolha uma **profissão primária**, o que seu personagem é
   principalmente, e uma **profissão secundária**, que empresta as
   habilidades dela, mas não o atributo primário.
   Onde quer que um personagem apareça, numa partida, nos menus ou na interface, o ícone da sua profissão é o da sua profissão primária na cor da sua profissão secundária, ou pálido se não tiver.
3. Preencha a **Barra de habilidades** com oito habilidades da biblioteca
   de habilidades.
4. Gaste seus **pontos de atributo**. Um atributo deixa mais fortes as
   habilidades que o usam; os números na descrição de uma habilidade
   mudam conforme você gasta.
5. Pressione **Salvar**.

O editor avisa quando uma build não pode ser jogada, por exemplo quando
há duas habilidades de elite na mesma barra. Clique no cartão de um
personagem, ou em **Editar**, para mudá-lo. Um personagem ainda sem
habilidades também joga, só com ataque automático.

Um personagem que ficou fora das regras do jogo mostra listras vermelhas
e **Inválido**. Você não pode jogar com ele até usar **Editar**, deixá-lo
em uma build válida e salvar.

Não sabe o que levar? O personagem inicial aleatório é marcado com
**Aleatório** e um contorno tracejado. **Sortear** nele dá uma nova build
aleatória para testar. As builds aleatórias são builds de PvP bem
avaliadas da [wiki PvX](https://gwpvx.fandom.com/), cada uma com o nome
que a wiki dá e suas profissões: "Gust (E/Me)".

O **Criador de Equipes** também começa com uma Build de Equipe aleatória,
uma equipe pronta para a Sala de Equipe em cada tamanho, 2v2, 4v4 e 8v8,
marcada do mesmo jeito e sempre por último. O Criador de Equipes lista as
Builds de Equipe do **Tamanho** da barra lateral, então a aleatória
mostrada é do tamanho escolhido ali. **Sortear** coloca outra equipe
pronta no lugar. As equipes prontas são as builds de equipe de PvP bem
avaliadas da wiki PvX; um tamanho que a PvX não tem recebe builds solo da
PvX reunidas. **Clonar** salva uma cópia da equipe mostrada como sua
própria Build de Equipe e a abre, para você mudar como quiser.
O tamanho de uma Build de Equipe muda no editor dela: um tamanho menor
remove os últimos membros, um maior acrescenta membros em branco.

## Jogue uma Arena Aleatória

O jeito mais rápido de entrar em uma luta. Em **Arena Aleatória**, clique
no cartão do personagem com que vai jogar, escolha um tamanho de equipe,
**1v1**, **2v2** ou **4v4**, com as setas do **Tamanho** da barra, depois
pressione **Buscar partida** na barra de título e espere: você entra em uma
equipe com outros jogadores, contra outra equipe, em um mapa aleatório. A
fila espera em segundo plano: você fica em Arena Aleatória e pode ir a
qualquer lugar enquanto isso, suas builds, equipamento, Opções, Ajuda ou
o editor de música, mas não pode trocar de personagem, hospedar ou entrar
em uma sala, nem mudar o tamanho de equipe de um modo. Arena de Equipes e
as outras telas de sala dizem que você está em uma fila; o
tamanho mostra aquele com que você entrou na fila, em todos os modos. Um
anel girando à esquerda de **Ajuda** na barra superior mostra que você
está na fila; clique nele para ver a fila, o tempo de espera, quantos
estão buscando e **Sair da fila**. Quando uma partida é encontrada, você
é levado à tela de confronto de onde estiver. Fechar a aba enquanto
espera tira você da fila na hora.

Quando você vence, a próxima partida vem sozinha. Uma equipe vencedora fica junta e volta à fila como uma só, a menos que você aperte **Sair da equipe**; um vencedor sem a equipe completa volta à fila sozinho após 10 segundos, a menos que você aperte **Parar**. Depois de uma derrota ou empate, você pode usar **Entrar de novo**.

Toda partida termina em suas pontuações, na fila, hospedada ou num lobby, e ao
lado delas dois gráficos contam a partida ao longo do tempo; a tela da fila
mostra-os de novo após uma partida na fila. **Assistir**, acima das
pontuações, sai da partida e a reproduz de novo; mais tarde você também a
encontra na página **Partidas**. **Tu** mostra seu dano causado, dano
recebido, cura e Energia; **Equipas** mostra a reserva de vida de cada equipe
acima do seu dano total. Marcas abaixo do eixo do tempo indicam abates,
mortes, interrupções, capturas e ressurreições: aponte para uma, ou chegue a
ela com Tab, para ler o que aconteceu. Pressione um item da legenda para
ocultar ou mostrar sua linha. No celular, os gráficos ficam abaixo das
pontuações, que mostram você e mais dois até **Mostrar tudo**.

**Minhas partidas**, na página [Partidas](modes.md#registros-de-partidas), lista suas últimas 50 partidas, da mais nova para a mais antiga: abra uma para ver as builds e, em **Estatísticas** e **Diagrama**, de novo o placar e os gráficos. Elas ficam guardadas só neste navegador, para sua chave de jogador atual.

## Hospedar ou entrar em uma partida

Você está sempre em uma sala: desde que a página abre, ela hospeda uma
sala sua. A sala é o seu grupo: **Sala** na barra superior, entre Tabela de líderes e
Música, abre uma janela com o link de convite, Aberta/Fechada e Sair, e
uma lista de quem está nela; o selo conta as pessoas.

- **Convidar:** pressione **Copiar link de convite** na janela da Sala e
  envie o link aos seus amigos. Ele contém a chave secreta da sua sala,
  então compartilhe só com quem você quer lá. Se o navegador se recusar a
  copiar, o link aparece selecionado: copie à mão.
- **Abra sua sala** antes de os amigos entrarem: sua sala começa
  **Fechada** (um cadeado fechado), e ninguém entra, nem com o link.
  Pressione **Fechada** na janela da Sala para abrir: vira uma porta
  aberta destacada, **Aberta**, e qualquer pessoa com o link pode entrar.
  Pressione de novo para fechar: amigos que já estão ficam, e ninguém novo
  entra. Um convidado vê o cadeado e "Sala fechada" na janela da Sala
  enquanto ela estiver fechada.
- **Entrar:** abra o link de convite que você recebeu, em uma aba nova ou
  colado na barra de endereço de uma já aberta. **Entrar em uma sala**, na janela Sala, também aceita o link colado. Sua própria sala continua
  aberta até você entrar. Lá dentro, a janela diz **Sala**, e **Sair** leva
  você de volta a uma sala nova só sua, com um novo link de convite. Um
  link aberto na tela de uma sala ou em uma partida pede que você volte ao
  menu primeiro. Se sua conexão cair, ou você recarregar ou reabrir a
  página, sua vaga fica guardada por 30 segundos e você é colocado de volta
  nela.
- **Remover alguém:** como host, pressione o **×** ao lado do nome de um
  jogador na janela da Sala, fora de uma partida. Ele é avisado de que o
  host o removeu, recebe uma sala nova só dele e não pode voltar à sua
  enquanto ela durar.
- **Quando o host sai:** se o host pressionar **Sair** enquanto o grupo está no lobby, sem procurar partida nem jogar, o próximo jogador da lista vira o host e o resto de vocês continua junto, com o mesmo modo, mapa, times e ajuste Aberto/Fechado. Os bots não ficam, e quem o host antigo removeu continua de fora. Todos que ficam são avisados de quem saiu e de quem é o host agora. Um host sozinho no lobby simplesmente sai.
- **Compartilhar seu relay:** alguns amigos só conseguem chegar até você
  por um relay TURN. Quando um amigo que tem um mandar o link do relay,
  abra e pressione **Usar**: ele vira o seu relay e é oferecido em
  qualquer sala em que você estiver, não só nas que você hospeda. Um
  jogador que não alcança o host diretamente entra por ele depois de
  alguns segundos, sem configurar nada. Cada jogador recebe seu próprio
  login, válido por 1 hora e renovado enquanto ele ficar, no máximo 8
  jogadores por sala. **Opções → relay (TURN)** mostra isso: um jogador
  nesse relay lê ali **Relay compartilhado por** e o nome de quem
  compartilha; enquanto você compartilha, ali diz **Compartilhando seu
  relay com** quantos jogadores. Para parar,
  desmarque **Compartilhar meu relay com minhas salas** em **Opções → relay (TURN)**.
  Um relay que você digita ali à mão é só seu.
- **Seu grupo vai junto:** se você tinha amigos na sua sala, a barra
  superior pergunta primeiro (**Entrar** para ir, Esc para ficar) e, depois
  que você entra, eles seguem você até a sala do seu amigo. Quem não
  conseguir entrar, porque está cheia ou foi fechada nesse meio-tempo,
  recebe uma sala nova só para si e é avisado do motivo.

**O host escolhe o modo** na barra, e a tela de todos acompanha; os modos
de um convidado ficam travados. **Criador de Personagem**, **Criador de
Equipes** e **Partidas** estão abertos para todos, e abrir um deles não
tira você da sala. Na tela de um modo, entre em uma equipe e, quando
todos estiverem, o host pressiona **Iniciar partida**; os bots ocupam
toda vaga que ninguém pegar. A sala lista os jogadores pelo nome: com o
que você joga é o personagem que você pega na Sala de Equipe, então você
não precisa ter um personagem próprio para entrar. **Arena Aleatória** só
entra na fila enquanto você está sozinho na sua sala: saia do grupo ou
jogue uma Partida Hospedada. Ela joga o personagem escolhido ali; escolha
outro e você joga com ele a partir da próxima partida.

**Arena de Equipes**, **Ascensão dos Heróis** e **GvG** oferecem só os
mapas desse modo: **Arena de Equipes**, os mapas de Aniquilação,
Contagem de Abates e Aniquilação de Sacerdotes; **Ascensão dos Heróis**,
os de Corrida da Relíquia, Rei da Colina e Captura de Pontos; e **GvG**,
os de Batalha de Guildas. **Partida Hospedada** oferece todos os mapas, e o host dela escolhe um acima das equipes.
Suas **Builds de Equipe** ficam só no **Criador de Equipes**, e você não
escolhe nenhuma antes da sala. Em **Partida Hospedada**, quando o host
inicia, a sala abre a [Sala de Equipe](modes.md#sala-de-equipe): proponha
ali uma Build de Equipe, clique em um cartão, que mostra as armas e
habilidades de cada membro, para votar em uma, ou vote no cartão **Aleatória**, e
depois clique em um assento para pegar um dos personagens. Cada etapa
espera até todos os jogadores a terem feito. Os assentos listam os jogadores e
suas profissões; o nome de um personagem aparece na partida.

Em **Arena de Equipes** (2, 4 ou 8 por lado, o **Tamanho** do host
na barra),
**Ascensão dos Heróis** e **GvG** (8 por lado), sua sala é um lado, o seu
grupo, e não há Iniciar, número de bots nem **Buscar partida**: a Sala de
Equipe abre no momento em que o host abre o modo, para cada jogador do
grupo, só com Builds de Equipe exatamente desse tamanho; cada assento que
ninguém pegar é um bot. A barra fica ao lado e é a saída: qualquer outra entrada
nela sai da sala e abre essa entrada. A busca começa sozinha assim que a build é
escolhida e cada jogador pegou um assento: o grupo entra na fila, e o mesmo anel girando à esquerda de **Ajuda**
mostra isso: a janela dele diz o nome da fila (**Arena de Equipes 2v2**,
**Ascensão dos Heróis · rodada 3**, **Guilda contra Guilda**) com o tempo
de espera e, em Arena de Equipes, quantas equipes estão buscando,
incluindo a sua: \`2 equipes
buscando\`. Só o host tem **Sair da fila** ali. Fechar a aba do host tira
o grupo da fila na hora. Quando aparece outra equipe na fila do mesmo
modo, vocês jogam em um dos mapas do modo, cada lado com suas builds, e
voltam à sua sala depois. O host pode sair da fila pela janela do anel a qualquer momento, e o
grupo volta à votação da sua Sala de Equipe; um convidado que sai tira todo o grupo dela. Enquanto
nenhuma outra equipe aparece, a janela do anel faz uma contagem
regressiva de 30 s até um **aquecimento**, no seu botão **Começar aquecimento agora**: uma partida na sua própria sala
contra uma equipe predefinida aleatória de bots. Ele não conta para nada, nem
classificação nem Histórico de partidas, e você continua na fila o tempo todo: o ☰
da partida vira um anel giratório que avisa isso, e o host encontra **Sair da
fila** em primeiro lugar na lista dele. Quando um
aquecimento termina, você fica no resultado dele, e o próximo começa 10 s depois;
**Voltar ao lobby** leva você à sala do grupo enquanto isso, ainda na fila. Um aquecimento segue o outro até uma equipe ser
encontrada; então o aquecimento termina na hora e você vai para a sua partida.
Em vez de esperar, o host pode pressionar **Começar aquecimento agora**;
um convidado vê o botão acinzentado. Não há aquecimentos em
[Ascensão dos Heróis](modes.md#ascensão-dos-heróis), que espera uma
equipe da sua rodada.

![Arena de Equipes: as setas de tamanho da equipe no pé da barra e a equipe da sua sala para entrar](../img/team-arena-1.png)

## Seu nome, tag de guilda e capa

Abra **Opções** com o ⚙ na barra superior: a seção **jogador** guarda o
que é seu em qualquer modo. O jogo dá a você um **Nome** na primeira
visita, como \`AshenWolf\`; digite por cima para mudar. Se ficar vazio, você
joga como \`Jogador\`. Digite ao lado uma **Tag da guilda** de 2 a 4 letras
ou dígitos, e todos a veem depois do seu nome, como \`Ente [VIBE]\`. Com
uma tag definida, o criador de **Capa da guilda** aparece embaixo: escolha
a cor que quiser para a capa e a barra, desenhe um emblema, e seu corpo usa a capa em toda
partida: ela pende dos seus ombros quando você está parado, balançando um pouco ao vento,
esvoaça atrás de você quando anda, tanto mais longe quanto mais rápido você vai, gira
atrasada quando você vira e balança para a frente quando você para. O emblema dela aparece nas costas da capa
sempre que sua figura se vira de costas para a câmera. Seus personagens no menu também a
mostram. **Sem capa** a remove. Uma cor perto demais do azul do seu time ou do vermelho dos seus inimigos é desviada um pouco dele ao ser desenhada, para que nenhuma capa pareça um time.

Uma mudança vale na hora para a sala em que você está.

**Desenhe seu emblema.** A grade de 16×16 do emblema fica sempre abaixo das cores da capa e da barra. Escolha uma cor ou **Vazio**, depois desenhe com o **Lápis**, apague com a **Borracha** ou pinte uma área com **Preencher**. **Adicionar cor** dá ao emblema mais uma cor, até 15, e o seletor de cor ao lado muda a escolhida, junto com tudo o que foi desenhado nela. **Começar de** coloca uma de oito formas na grade com a cor escolhida. **Espelhar** pinta as metades esquerda e direita ao mesmo tempo. **Limpar** esvazia a grade e **Desfazer** volta um passo. A pequena vista ao lado da grade mostra o emblema do tamanho que ele tem numa partida. Cada traço é guardado assim que você o termina. As setas e o Espaço também desenham pelo teclado.

**Copiar link da guilda**, abaixo do designer de capa, copia um link com sua tag e sua capa. Quem abrir verá **Entrar na guilda [VIBE]?**: **Entrar** dá a essa pessoa sua tag e sua capa, **Não** não muda nada. Qualquer pessoa pode enviar um link assim e ninguém é dono de uma tag, por isso o jogo sempre pergunta antes.

## Idioma

O jogo começa no idioma do seu navegador quando o tem; caso contrário, em
inglês. Escolha outro em **Opções → Idioma**: a página recarrega nele e o
mantém daí em diante. Os nomes de habilidades, mapas e itens estão em
inglês por enquanto. Enquanto você estiver em uma sala com outras
pessoas, em uma fila ou em uma partida, a escolha fica travada, pois
recarregar tiraria você de lá. Os nomes de jogadores ficam como eles
escreveram.

## Assistir a uma partida

Em uma sala cuja partida está rolando, qualquer pessoa fora de uma equipe
pode pressionar **Assistir**. Você vê a partida inteira, as duas equipes,
tudo com **10 segundos de atraso**, para que ninguém assistindo possa
contar os movimentos da outra equipe. Você não pode andar, mirar nem
conjurar. A câmera segue um jogador: **Tab** segue o próximo vivo,
**Shift+Tab** o anterior, e o quadro do alvo mostra quem você segue.
**Esc** ou **Sair** leva você de volta à sala; a partida continua sem
você.

## Jogar online

O jogo online é ponto a ponto: os outros jogadores da sua partida veem
seu endereço IP.

## Em uma partida

- Clique no chão para andar até lá, ou ande com **W A S D** ou as setas.
- Clique com o botão direito em um inimigo para mirar nele, ou pressione
  **Tab** para o próximo. Pressione **Space**, ou clique duas vezes
  nele, para atacar.
- Suas oito habilidades ficam em **1** a **8**, com o espaço 1 primeiro. Você
  também pode clicar em uma habilidade na barra para usá-la.
- **Esc** cancela o que você está fazendo. Toda tecla pode ser trocada em
  **Opções**, em controles; o perfil VibeWars coloca as habilidades em Q W E R e
  A S D F e anda com as setas. Todas estão em [Controles](controls.md).

O botão [?], no canto superior direito, abre esta Ajuda de novo; em uma
partida, ele fica em **☰**, no canto superior direito.
`;export{e as default};
//# sourceMappingURL=getting-started-DjFR0Yfi.js.map