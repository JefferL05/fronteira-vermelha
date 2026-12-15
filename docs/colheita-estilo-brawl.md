# Colheita da Fronteira — arena estilo arena mobile

Rodada de 2026-12-15, a pedido do Jefferson depois de testar a primeira
versão da Colheita ("não ficou igual ao Brawl Stars, bora fazer parecido").
Método e sensação de arena mobile, com arte, nomes, mapa e personagens
100% do Fronteira Vermelha — nada copiado de outro jogo.

## O que mudou

### Arena de verdade
- Mapa fechado e **simétrico** (rotação de 180°), pensado pra paisagem:
  sua base à esquerda (verde), base rival à direita (vermelha), **mina de
  cristais no centro** soltando um cristal a cada ~5,5 s.
- Chão quadriculado vivo de grama com trilha de terra ligando as bases,
  círculo da mina e pads das bases.
- **Paredes e cercas altas** com topo claro, face lateral escura, sombra e
  contorno grosso; caixas e barris destrutíveis nos corredores.
- **Capim alto** em 12 manchas simétricas: quem está dentro some (rival só
  aparece ao atacar ou chegar perto; o jogador também se esconde e ganha o
  selo "ESCONDIDO NO CAPIM"). A copa balança quando alguém está dentro.

### Controles de arena
- Joystick esquerdo move; botões em diagonal à direita: **ATAQUE** grande,
  **SUPER** acima-esquerda, **ESQUIVA** menor.
- **Arrastar o ATAQUE** mostra o setor/linha de alcance e solta o golpe na
  direção; **toque rápido** = auto-mira no rival visível mais próximo;
  segurar = auto-mira repetida.
- **SUPER** carrega acertando rivais (enche de dourado), brilha e pulsa
  quando pronta; arrastar mostra a área, soltar usa. Cada personagem mantém
  sua habilidade (grito = área, redemoinho = tornado no ponto,
  benzimento = cura + escudo).
- Teclado/mouse (mouse mira, clique ataca, botão direito SUPER) e Xbox
  (analógico direito mira) equivalentes.

### Personagens e leitura
- Sprites ~1,34× maiores na arena, sombra elíptica marcada, **anel de
  facção** no chão (verde você, vermelho rival) e **placa grossa de
  nome + vida** sobre a cabeça.
- Número de dano grande que pula; morte de rival explode em partículas.
- Caiu na Colheita? **Não acaba**: os cristais se espalham pelo chão e você
  **renasce na base em 3 s** com contagem na tela.

### Cara de partida
- Tela **VS** (você × time rival) e contagem **3-2-1-VAI!** com apitos.
- **Placar grande no topo**: cristais seus/meta, tempo e rivais vivos;
  ao completar os 8, o lado fica dourado e a contagem de segurar (15 s)
  aparece gigante. Avisos centrais curtos: "CRISTAIS COMPLETOS!",
  "SEGURE!", "SUPER PRONTA!", "VOCÊ CAIU!".
- Tela grande de **VITÓRIA!/DERROTA** com cristais, rivais derrubados,
  tempo, quedas, recompensa e botões Jogar de novo / Voltar ao menu.
- Sons sintetizados de apito, contagem e vitória/derrota.

### Time rival com papéis
Reforços saem da base rival (teto de vivos sobe com o tempo e durante a
contagem) com papéis próprios:
- **Atirador** — mantém distância, orbita e telegrafa a mira com linha
  vermelha antes de atirar.
- **Tanque** — lento, pancada em área telegrafada com círculo no chão.
- **Flanqueador** — rápido, vem pelo capim e morde de bote.
- **Investidor** (após 35 s) — telegrafa e investe em linha reta.
- **Vespa** (após 70 s) — rápida, ziguezagueia.
Objetivo deles: te derrubar pra espalhar os cristais. Vida e dano sobem
devagar com o tempo da partida.

### Leitura geral
- Véu quente leve de saturação no combate (mais forte na arena).
- Telegrafia de mira dos atiradores também nos nós da run/campanha.

## O que foi preservado
Save, valores e funcionamento da run clássica, campanha dos 15 mapas e
exploração intactos: a arena é uma camada aditiva que só age dentro da
Colheita (câmera de arena restaura ao sair; botão volta a HABIL.).
Recompensas da Colheita iguais às da versão anterior.

## Testes (headless)
- Paisagem 844×390: VS/contagem congelando a partida, mina soltando
  cristal, auto-mira no toque, mira arrastada, SUPER carregando/brilhando/
  soltando na área, capim escondendo rival e jogador, telegrafia do
  atirador, morte espalhando cristais + renascimento na base, vitória
  segurando a contagem, derrota por tempo, menu limpo e câmera restaurada.
- Retrato 390×844: arena jogável, placar/botões dentro da tela, joystick.
- Regressão: run clássica (mapa de nós + nó jogável), campanha (mapas +
  nó jogável) e exploração entrando/saindo, sem modo arena vazando.
- Zero erro de página nas três baterias.

## Estado
Prévia para teste no aparelho. Site e link de teste seguem na versão
anterior até o Jefferson aprovar e pedir para publicar.
