# Câmera alta (altura do reel)

Referência do Jefferson (reel de Ember and Blade, roguelite): câmera alta e
afastada, top-down inclinada, personagem pequeno no centro e uma horda
enorme visível ao redor — campo de visão bem amplo. Só o enquadramento foi
aproveitado; nenhum asset, som ou texto do reel entrou no jogo.

## O que mudou

- **Zoom de câmera padrão bem mais afastado.** Presets de altura:
  - **Perto** — zoom 1,00 (o enquadramento antigo);
  - **Média** — zoom 0,78;
  - **Alta** — zoom 0,58, **padrão novo**. No celular retrato (390×844)
    a área visível vai de 390×844 para **672×1455** unidades de mundo:
    **1,72× mais mundo em cada eixo** (~2,97× de área). O personagem,
    com ~52 unidades de altura, cai de ~52px para **~30px** na tela e a
    horda inteira fica legível ao redor.
- Vale nos **nós** (campanha/run), no **EXPLORAR** e no **EXPLORAR 2.5D**
  (inclinação `k=0,75` mantida; o fator discreto do 2.5D — 0,92 em tela
  estreita, 1,08 em tela larga — multiplica o preset).
- **Configurações → Altura da câmera** (Perto / Média / Alta), persistido
  no save v1 de forma aditiva (`settings.cameraHeight` +
  `settings.cameraZoom`; save antigo entra em Alta, nada se perde).
- **Pinça com 2 dedos** no celular e **roda do mouse** no PC ajustam ao
  vivo (multiplicador 0,72–1,9 sobre o preset, zoom efetivo limitado a
  0,42–1,30), com selo "CÂMERA ALTA · 58%" na tela e persistência.
  Escolher um preset nas Configurações zera o ajuste fino. A pinça só
  escuta o canvas livre: joystick e botões têm captura própria e não são
  afetados. O HUD é DOM e **não encolhe**.
- **Mola + look-ahead** da câmera preservados: o zoom persegue o alvo com
  amortecimento (sem salto ao pinçar/girar a roda), o look-ahead e a
  margem de visibilidade do jogador foram convertidos para px de tela, e
  os limites do mundo continuam valendo (mundo menor que a vista fica
  centrado, com o fundo distante ao redor — no desktop em Alta a arena
  inteira aparece como diorama).
- **Conversões tela↔mundo** centralizadas em `worldToScreen` /
  `screenToWorld`: indicadores fora da tela, halos de luz, partículas de
  cena, relâmpago, halo do apagão e o feixe do portal da exploração usam
  a nova escala. Minimapa do 2.5D ganhou o retângulo da área visível.
- **Legibilidade com personagem menor:** rótulos de mundo e números de
  dano compensam parte do zoom (rótulo ~10px e dano ~78% do tamanho
  antigo na tela, em vez de encolher junto), barra de vida do inimigo tem
  altura mínima na tela, e contornos/marcador do jogador/mira assistida
  têm traço reforçado. Telegrafias continuam em unidades de mundo (a área
  do golpe é a área real).
- **Performance:** todo o culling (inimigos, props, obstáculos, sombras,
  luzes, grama, partículas, chunks da exploração) passou a usar a área
  visível real (`camViewW/H`). O LRU de chunks da exploração acompanha a
  área visível (desktop em Alta enxergava mais chunks que o teto antigo e
  reconstruía chão todo quadro). A qualidade adaptativa desce um degrau
  um pouco antes na câmera alta e o teto de partículas de combate cai
  para 320 com zoom < 0,7 — gameplay, valores e save nunca mudam.

Nenhum número de gameplay mudou: dano, vida, velocidade, alcance, spawn,
preços, cooldowns e save v1 intactos. Spawn continua nas mesmas
distâncias — com a câmera alta a horda nasce visível, com o anel de
surgimento avisando, que é justamente a leitura do reel.

## Testes (headless, Chromium)

- Capturas antes/depois em 390×844 e 1440×900 medindo área visível e
  tamanho do personagem (390×844 → 672×1455; personagem ~52px → ~30px).
- Bateria automatizada (27 verificações): padrão Alta, preset Média pela
  UI de Configurações, persistência após reload, pinça simulada
  abrindo/fechando até os limites, selo da câmera, joystick e botão de
  ataque respondendo na câmera alta, ida-e-volta mundo↔tela, EXPLORAR e
  EXPLORAR 2.5D (k=0,75, zoom 0,5336 no celular, minimapa visível), roda
  do mouse aproximando/afastando até os limites, presets extremos e
  estresse com 50 inimigos no desktop — sem erros de página.
- Regressão: fluxo build → diálogo → onda, arma temporária forçada,
  paisagem 844×390 e tela de Configurações com a nova linha.

Sincronizado com o repositório local (index.html + este doc), **sem
publicar** — site e link de teste seguem na versão anterior até o
Jefferson aprovar no aparelho.
