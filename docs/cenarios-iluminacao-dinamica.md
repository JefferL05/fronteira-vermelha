# Cenários em Camadas + Iluminação Dinâmica por Partículas

Pedido do Jefferson a partir do vídeo "Dynamic 3D Pixel Art Particle
Lighting" — método/estilo apenas, arte original por código, sem copiar
cena nem assets. **Adaptação declarada ao nosso Canvas 2D top-down:
não é 3D nem shader.** Entrega na branch `evolucao-visual` (main
intacta), preservando mecânicas, valores, save v1, HUD, pílulas de
evento/missão e animação procedural.

## Diorama em camadas (pseudo-3D)
1. **Fundo distante com parallax leve**: céu por horário (sol, lua e
   estrelas), duas camadas de silhueta pixel (serra em degraus /
   copas da mata) e cidadezinha com janelas acesas no Cap. 1 —
   parallax 0,05/0,11/0,16 sobre a câmera. Aparece nas bordas do
   mundo, no menu e em telas largas.
2. **Chão pixel detalhado em cache**: grão, pedrinhas, folhas,
   rachaduras e manchas assados no cache do chão (chave = bioma +
   preset + horário); a paleta do horário também é assada no cache.
3. **Props com altura e sombra projetada**, ordenados por
   profundidade junto das entidades: postes com lamparina e cercas na
   praça; árvores de fundo grandes, arbustos, pedras e cogumelos
   brilhantes na mata. Decorativos declarados, **sem colisão nova**,
   posicionados fora do caminho principal de combate.
4. **Primeiro plano ocasional nas bordas**: galhos desfocados nos
   cantos superiores (mata) e cerca desfocada na borda inferior
   (praça), alfa baixo, sem tampar combate nem botões; some na
   qualidade reduzida.

## Iluminação dinâmica por partículas
- Fontes de luz reais do cenário projetam **brilho radial aditivo no
  chão** (achatado, pseudo-3D) e **halo que tinge entidades próximas**:
  fogueira do poço, lamparinas da feira e dos postes (Cap. 1),
  lamparinas da ponte e cogumelos (Cap. 2), portal (roxo), feixes e
  cápsulas da invasão (verde-água), baú do tesouro (dourado), área
  contaminada (verde), olhos da infecção (vermelho), zonas de
  meteoro/tempestade, fogo da Boitatá, touro de fogo, Titã/Imperador,
  poças de fogo e lamparina discreta do jogador à noite.
- Sprite radial **pré-renderizado por cor** e reutilizado; teto de 24
  fontes visíveis (as mais perto da câmera); cintilação suave
  (desligada com reduced-motion).
- **Partículas luminosas vagando**: poeira dourada de dia, brasas no
  entardecer, vaga-lumes piscando à noite (mais na mata) — acendem
  mais perto de uma fonte de luz. Tetos por qualidade: 70/40/18,
  reduced-motion ≤12, noite na mata ×1,3.

## Climas por nó (dia / entardecer / noite)
- Sorteados pela **semente do nó** (45%/30%/25%) — determinístico no
  Desafio do Dia; o banner do nó anuncia o horário. Menu e mapa em
  entardecer de vitrine; onda legada de dia.
- Paleta e força de luz próprias por horário. **Noite legível**: véu
  moderado (chão .30 + tela .14), telegrafias forma+cor continuam
  claras, indicadores desenhados depois da atmosfera — nunca esconde
  inimigo (conferido em captura com Boitatá e portal à noite).
- Névoa leve sobre o rio no Cap. 2 (mais à noite), fora da qualidade
  reduzida.

## Variantes por capítulo + tabela da Fase 5
- `SCENERY_PRESETS`: `praca_estrada` (feira, cerca, poço, postes) e
  `mata_rio` (árvores em camadas, névoa no rio, vaga-lumes) jogáveis.
- Preparados **só como dados** (`playable: false`, sem fingir mapa
  jogável): base abandonada, deserto alienígena, cidade infectada,
  floresta mutante, complexo subterrâneo, planeta dimensional e
  fortaleza final — cada um com fundo, props, névoa e luzes declarados
  para a Fase 5 reusar o sistema.

## Performance
- Cache de chão por horário, sprite de luz reutilizável, tetos de
  fontes/partículas, qualidade reduzida corta névoa/primeiro plano/
  partículas (nunca a telegrafia).
- Medido headless 390×844, noite, 40 inimigos (stress): **58,8 FPS**,
  trabalho médio 4,0 ms/quadro — sem regressão grosseira.
- Debug: botão "Cenário: trocar horário" no painel;
  `window.__game.scene` / `setTimeOfDay` / presets expostos.

## Testes
- Cenário: 8/8 (presets 2 jogáveis + 7 dados, determinismo de horário
  por semente, variedade dos 3 horários em 30 sementes, teto de
  partículas, reduced-motion ≤12, ≥5 fontes à noite, ciclo debug,
  save v1 intacto), zero erro.
- Bateria Fase 4 rerodada depois do cenário: **47/47**.
- Capturas 390×844 dia/entardecer/noite nos 2 capítulos, portal à
  noite com pílulas no canto, 844×390, desktop e menu.
