# Rodada 2 dos vídeos — procedural, mira, pixel e iluminação (2026-12-13)

Jefferson aprovou aplicar agora a rodada 2 inteira
(`fronteira-vermelha-studio/videos-rodada2-melhorias.md`), na branch
`evolucao-visual`, main intacta. Método dos vídeos apenas, arte original.
**Nenhum número de gameplay mudou**: dano, vida, velocidade, cooldown,
preços e save intactos (armas conferidas em teste: facão 24/0,34 ·
laço 23/0,38 · estilingue 28/0,46 · enxada 33/0,58).

## O que entrou

### 1. Procedural 2ª ordem
- **Câmera com mola + look-ahead**: `SecondOrder` (f 2,4 · ζ 0,88) atrás
  do jogador, look-ahead suave na direção do movimento (teto 92×64 px,
  medido ~57–63 px andando), retorno elástico com leve overshoot ao
  parar, trava de visibilidade (jogador nunca sai da tela) e clamp nas
  bordas do mapa (nunca mostra fora). Tremida existente preservada.
  Reduced-motion reduz o look-ahead a 30%.
- **Pop elástico de UI**: contador de moedas ao ganhar, pílula de evento
  ao aparecer/mudar de fase, pílula de missão/segredo/resultado ao
  surgir/cumprir. CSS com overshoot, sem mexer em layout; desligado em
  reduced-motion/toggle de tremida e clarões.
- **Corda do Laço com Verlet**: 11 pontos, catenária viva com gravidade,
  vento e slack; ao lançar voa, ao laçar (3º golpe) segura o bicho
  enquanto ele está preso e solta com queda. Estável com dt grande
  (clamp + subpassos; teste de unidade sem NaN).
- **Boitatá por cadeia de molas**: 13 segmentos cabeça→cauda com mola
  cada vez mais mole, ondulação de serpente, trava de distância e chama
  inclinando com a velocidade do segmento. Substitui o rastro amostrado.
- **Bandeirinhas/varal no vento**: campo de vento (brisa + vórtice do
  tornado/mini-tornado) deforma bandeirinhas das bancas, varal das
  cercas, bandeirinha dos postes e a copa das árvores.
- **Grama que entorta**: tufos dinâmicos com mola (ζ 0,42, volta
  passando do ponto) empurrados por jogador/inimigos/NPC próximos e
  pelo vento. Desenho em lote por cor; tier reduzido só sente o jogador.

### 2. Animações convincentes
- **Smear/rastro**: leque translúcido no golpe do jogador e silhueta
  esticada nas investidas (strike/charge/lunge/dive/touro rápido), com
  teto por qualidade.
- **Arma descreve arco**: leque do arco + fio da ponta + lâminas
  fantasma atrás do movimento; mola da arma com peso por tipo (enxada
  lenta/pesada, estilingue rápido).
- **Timing visual por peso**: no preparo, pesado (brutamontes, tanque,
  blindado, chefes) chega à pose extrema tarde e rápido; leve
  (cão, marimbondo, carcará) antecipa cedo. Só a pose — `stateT` e
  timing de gameplay intactos (medido: prog 0,5 → pesado 0,32 × leve 0,58).
- **Silhueta/contorno por ameaça**: blob escuro sob cada inimigo (mais
  forte à noite) + anel no chão por tipo — dourado chefe, violeta elite,
  verde-água tracejado tocador de berrante/comandante/colosso.

### 3. Aim assist do estilingue
- **Fricção + adesão**: mira contínua que nasce na direção pedida,
  desacelera perto do alvo e acompanha alvo em movimento com lead
  (fator 0,85 do tempo de voo), correção total limitada ao declarado
  (`AIM_ASSIST.rangedMaxCorrection` 0,78 rad; medido máx. 0,76).
- **Prioridade por ameaça no score**: chefe 0,40 · comandante 0,34 ·
  colosso 0,30 · elite 0,26 · berrante 0,23 · núcleo do portal 0,20.
  Teste: elite, berrante e chefe vencem comum mais perto; atrás do
  cone continua nunca mirando.
- **Indicador discreto** do alvo assistido (losango pequeno), sempre
  mínimo no estilingue, desligável no debug
  ("Mira: indicador do alvo liga/desliga").

### 4. Pixel nítido
- **Dithering** Bayer nas sombras do entardecer/noite, **paleta
  quantizada por clima** (6 faixas discretas por horário), **vinheta
  por clima** (noite mais fechada), **grão sutil** só no tier alto e
  sem reduced-motion, contorno seletivo (item 2). Tint+paleta+dither
  pré-renderizados em cache: 1 blend de tela cheia por quadro.
- **WebGL não entrou** (decisão da rodada): camada de pós-processo
  WebGL fica como opção futura declarada, com custo de performance a
  avaliar no aparelho antes.

### 5. Iluminação
- **Sombras projetadas** de props/obstáculos/entidades a partir das
  fontes próximas: direção oposta à luz, comprimento pela altura e
  distância, teto de fontes (5/4/2) e de projetores (68/48/30) por
  qualidade. **Oclusão simples**: obstáculo alto entre luz e corpo
  reduz a sombra (luz não atravessa banca/muro/poço/árvore).
- **Reflexo no rio** (cap. 2): coluna cintilante segmentada das
  lamparinas/cogumelos + coluna da lua/sol baixo, recortado fora da
  ponte. Desliga no tier reduzido.
- **God rays falsos** no entardecer (5 feixes diagonais à deriva,
  desligam no tier reduzido) e **bloom falso** (núcleo brilhante +
  faísca em cruz nas fontes fortes).
- **Relâmpago da tempestade**: impacto acende a cena por um instante
  com raio desenhado e fonte de luz temporária; clarão distante
  ocasional durante o evento. Flash contido (máx. ~0,21 de alfa) e
  bem menor sem duplo pulso com toggle de clarões/reduced-motion.

## Performance (honestidade de medição)
Headless com rasterização por software e CPU compartilhada não é o
celular: FPS absoluto ali (~18–19 com 40 inimigos à noite) não prova o
aparelho. O comparável é o trabalho por quadro no mesmo harness:
versão anterior 18,4 ms × rodada 2 **13,5–17,2 ms** (após cache de
atmosfera e grama em lote), sem regressão grosseira; qualidade
adaptativa rebaixa para o tier 2 e desliga primeiro reflexo/god
rays/grão/sombras de horda. **Teste no aparelho decide** amplitudes.

## Testes (headless, zero erro de console)
- Unidade: Verlet estável com dt 0,25 (finito, catenária), mola da
  câmera estável e assentando, prioridade de mira (elite/berrante/
  chefe), nunca mira atrás, timing por peso.
- Gameplay: praça dia/entardecer/noite 390×844 (sombras da fogueira e
  postes), câmera look-ahead andando/parando, adesão do estilingue com
  tiro disparado, corda do laço ativa segurando, tempestade com
  relâmpago disparado, rio+Boitatá à noite e entardecer (reflexo e
  cadeia), 40 inimigos à noite, paisagem 844×390, desktop 1440×900.
- Save íntegro e valores de arma intactos.
- Capturas e scripts em `fronteira-vermelha-studio/rodada2-capturas/`
  (`r2_test.mjs`, `resultado.json`).

## Como testar no aparelho (debug: 5 toques no selo da onda)
- Andar e parar: câmera olha pra frente e volta elástica.
- Estilingue mirando bicho em movimento: losango no alvo, tiro adere;
  botão de debug desliga o indicador.
- Laço 3º golpe: corda segura o bicho preso.
- Evento tempestade elétrica: relâmpago no impacto (toggle de clarões
  na pausa deixa o flash mínimo).
- Noite na praça e no rio: sombras fugindo da fogueira/lamparinas,
  reflexo cintilando na água, Boitatá com corpo ondulando.
- Tornado perto de banca/cerca: bandeirinhas e varal no vórtice;
  atravessar o mato entorta a grama.
