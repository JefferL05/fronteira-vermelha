# Expansão Fase 2 — Portal Dimensional e Invasão Alienígena

Entrega na branch `evolucao-visual` (main intacta até validação do Jefferson).
Preserva mecânicas, valores aprovados, save v1, controles, HUD mobile,
eventos da Fase 1 e pixelfx (MIT). Arte e sons originais por código,
telegrafia forma+cor+rótulo, tetos de inimigos/partículas respeitados,
qualidade reduzida corta decoração (nunca o aviso).

## Portal Dimensional (lendário, peso 7, dificuldade mínima 4)
- Alerta: `ALERTA: ANOMALIA DIMENSIONAL DETECTADA`.
- Preparação de 4s: rachaduras luminosas, símbolos tecnológicos girando no
  chão, estrutura holográfica se formando, rótulo com contagem.
- Abertura com explosão de partículas e som próprio; portal circular
  pseudo-3D com redemoinho interno, anéis de distorção, raios azuis/roxos
  do anel para o chão e fumaça energética (partículas do pool).
- Núcleo cristalino com vida própria (440, escala por dificuldade/capítulo)
  e barra de vida: facão/laço/enxada/estilingue/habilidade acertam o núcleo
  (mira assistida também encara o núcleo). Destruir encerra antes com
  recompensa maior (100 moedas, cura 30, 3 de Poeira); sobreviver até o
  portal fechar sozinho (50s) paga a base (55/30/2). Fechamento animado.
- Ondas limitadas do plano em dados (5 ondas, soldados alienígenas e robôs
  de combate) saindo da boca do portal + descargas elétricas telegrafadas
  no chão (também atingem a horda).

## Invasão Alienígena (lendário, peso 6, dificuldade mínima 5)
- Alerta: `INVASÃO ALIENÍGENA IDENTIFICADA`.
- Sombra da nave-mãe atravessando o terreno na preparação e em passagens
  periódicas; feixes de luz marcam cápsulas descendo com anel de impacto
  telegrafado (dano pequeno, esquivável, também atinge bichos da missão).
- 4 grupos em dados ocupando 3 pontos de domínio marcados (triângulos):
  batedor (rápido, zigue-zague e bote), guerreiro (corte corpo a corpo),
  atirador de plasma (projétil visível, mantém distância), tanque (lento,
  blindado, pancada em área). Longe do jogador, guardam o ponto; perto,
  cada classe luta do seu jeito.
- Comandante extraterrestre (miniboss do evento, não chefe de capítulo):
  cápsula de comando aos 22s, barra com nome, fases por vida (rajada de
  plasma 3→5 tiros, velocidade e fúria abaixo de 33%). Cair encerra a
  invasão com recompensa (100/36/3); estourar 80s perde sem recompensa.

## Integração
- Mesmo EventDirector/spawner da Fase 1: composição e posições semeadas pelo
  plano do nó (Desafio do Dia determinístico), nunca em chefe/comerciante/
  descanso, 1 evento maior por vez, inimigos do evento fora da contagem da
  missão principal, teto de 8 vivos do evento e 40 no total.
- Evento maior atravessa a virada de onda legada e pausa nas telas de
  relíquia/comerciante (portal/invasão duram mais que uma onda curta);
  encerra no fim do nó/run ou quando um chefe entra.
- Debug: botões "Evento: portal dimensional" e "Evento: invasão
  alienígena" + "Encerrar evento" (F2 ou 5 toques no selo da onda).

## Balanceamento (hipóteses declaradas, simulação headless)
Valores comparáveis aos atuais: soldado 54 HP/tiro 11, robô 112/14 com
blindagem leve, batedor 34/8, guerreiro 80/13, plasma 46/12, tanque
215/18 com blindagem 0,75, comandante 350/16. Bot habilidoso (foco no
objetivo, esquiva de preparo, habilidade cercado): portal vencido pelo
núcleo (130→119 HP), invasão vencida (130→57 HP em ~38s). Bot fraco (cola
e bate, sem esquivar): morreu no portal numa rodada e venceu a invasão
sofrendo (130→83) — variância alta conforme âncora/horda da missão.
Falta a mão do Jefferson no aparelho para calibrar.

## Testes
Suíte headless 18/18 (Node com stubs de DOM sobre o código real):
preparação→abertura→ondas→núcleo destruído→fechamento+recompensa maior;
portal expirando sozinho com recompensa base; cápsulas→classes→
comandante→fim; tetos de vivos; bots habilidoso/fraco nos dois eventos;
missão principal concluindo com evento ativo; save exportando/importando;
draw() dos dois eventos sem erro. Capturas e FPS na sessão de auditoria.

Reprodutibilidade (bot habilidoso, 3 rodadas de cada, âncoras sorteadas):
portal vencido pelo núcleo 3/3 (HP final 88/108/119, ~13s de evento);
invasão vencida pelo comandante 3/3 (HP final 54/122/96, ~37s).
Capturas na sessão de auditoria: preparação e HUD ativa do portal no
celular (390×844), nave/sombra/pontos de domínio, cápsula descendo e
comandante com objetivo na HUD no desktop. Paisagem não capturada nesta
rodada (a sessão de prova alterna retrato/desktop).
