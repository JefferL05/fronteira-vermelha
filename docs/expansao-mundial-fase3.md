# Expansão Mundial — Fase 3 (protótipo no Mapa 1)

Implementação real do protótipo de mundo aberto expandido na **Zona
Militar Abandonada** (EXPLORAR e EXPLORAR 2.5D). Os outros 14 mapas
não mudaram de geometria nem de comportamento. **Não publicado**:
aguarda aprovação do proprietário (branch/PR `feat/mundo-aberto-fase-3`
são feitos depois, com o ok dele). Não avançar para a Fase 4 sem
aprovação.

## O que entrou

### 1. Geometria exclusiva do Mapa 1
Módulo novo `src/world/explore-fase3.js` (bloco 19 do build, junto do
2.5D), integrado aos sistemas existentes — nenhum sistema duplicado:

- **Corredor das Trincheiras** (sudoeste): muros em L com cobertura,
  caixa e barril destrutíveis; caminho alternativo entre Hangares e Base.
- **Pátio de Veículos** (sudeste): concreto com vagas marcadas, fileiras
  de cobertura, depósito explosivo e a torre.
- **Boca do Túnel de Suprimentos**: arco de pedra identificável com
  placa, sombra de entrada assada no chunk e estrada ligando à estrada
  do sul.
- **Aproximação norte**: pilares flanqueando o caminho do Pátio do
  General + coberturas.
- **Corredores alternativos** oeste (hangares) e leste (campo minado).
- Arena original, obstáculos, registros/inimigos, baús e chefes
  preservados (flood fill confirma alcance de regiões/baús/descansos;
  o baú secreto segue atrás do depósito destrutível, como antes).

### 2. Caverna subterrânea (Túnel de Suprimentos)
- Entrada física em (1320, 3180), interação **ENTRAR** (E/botão/controle).
- Camada própria 1920×1440: colisão independente (obstáculos/grid
  trocados na transição), chão de pedra escura, trilho de suprimento,
  estalagmites, escuridão com luz ao redor do jogador e brilho dos
  cristais, minimapa próprio no 2.5D, HUD própria ("TÚNEL DE
  SUPRIMENTOS"), mapa da superfície bloqueado com aviso.
- Conteúdo: 4 guardiões comuns + 1 guardião elite do Mapa 1, 3 cristais
  de suprimento destrutíveis (+25 moedas/+1 Poeira cada), caixas e o
  **Baú do Túnel** (+90 moedas, +3 Poeira, +40 vida, Garrafa de
  Benzimento), uma vez só.
- Sair restaura exatamente a superfície (obstáculos, inimigos,
  projéteis, hazards, decor). Morrer no túnel acorda no descanso da
  superfície. Caravana/portal/artilharia/ciclo dia-noite não rodam no
  subterrâneo; evento dinâmico ativo é cancelado na transição.

### 3. Torre de Observação
- Estrutura explorável no Pátio de Veículos (3780, 3080), base sólida,
  interação **OBSERVAR** na base.
- Ativar revela a névoa num raio de 1500 unidades (células de 200px,
  as mesmas do minimapa 2.5D) e marca POIs desconhecidos no raio
  (baús/descansos/registros/portão/túnel) em azul no mapa grande e no
  minimapa. Descoberta salva permanentemente; +2 Poeira na primeira vez.

### 4. Persistência (aditiva no save v1)
- Novos campos sanitizados em `SAVE.explore[1]` e `SAVE.explore25[1]`:
  `pos` (posição exata), `layer` (surface/cave) e `fase3`
  (`tower`, `caveFound`, `caveChest`, `destroyed[]`, `caveDefeated[]`,
  `revealedPois[]`, `surfacePos`, `cavePos`) + `cells[]` também no
  EXPLORAR comum.
- Destrutíveis da exploração ganham id estável
  (`m1:<ordem>:<tipo>:<x>,<y>`; cristais/caixas da caverna com id
  próprio) e **continuam destruídos** ao reabrir — inclusive o
  depósito da passagem secreta e explosivos.
- Posição salva a cada 4s, nas transições e ao sair para o menu;
  reabrir volta à posição exata, inclusive **dentro da caverna**.
- IDs de save existentes intactos, versão continua 1, migração aditiva
  testada com save v1 antigo (sem os campos novos): nada se perde.
  Export/import `FV1.` preservam (passam pelo mesmo sanitize).

### 5. Escala configurável
- `EXPLORE_SCALE` por mapa: unidades internas × km conceitual
  (`unitsPerKm`, padrão 800; Mapa 1 declarado 6,0 × 4,5 km).
- `exploreScale(idx)`, `exploreUnitsToKm`, `exploreKmToUnits`,
  `exploreCoordText` — área jogável **não** foi inflada; câmera,
  colisão e chunks seguem nas unidades internas.
- Escala e coordenadas do jogador aparecem no mapa de exploração e na
  pausa, nos 15 mapas.

## Arquivos

- Novo: `src/world/explore-fase3.js`, `tools/fase3-test.mjs`,
  `docs/expansao-mundial-fase3.md`, capturas em `docs/fase3/`.
- Editados (hooks aditivos): `tools/build.py` (manifest),
  `src/systems/save-system.js` (sanitize aditivo),
  `src/world/world-obstacles.js` (hook de destruição),
  `src/world/explore-world.js` (estradas do Mapa 1, defaults, restore,
  teardown, pausa, build), `src/systems/explore-update.js`
  (pre/post/interação/morte/HUD), `src/world/explore-chunks-render.js`
  (chão/overlay/itens/luzes da caverna), `src/world/explore25.js`
  (guardas de camada + POIs no minimapa), `src/ui/explore-map.js`
  (névoa revelada, POIs, escala/coordenadas).
- `index.html` regenerado por `tools/build.py` (nunca editado à mão).

## Testes executados (headless real, Chromium)

`node tools/fase3-test.mjs` — simulação declarada com hooks de debug;
não substitui o teste no aparelho. Cobertura: migração de save v1
antigo, escala, colisão da geometria nova, flood fill da superfície,
torre (névoa + POIs + save), destrutível persistido, transição
superfície↔caverna, colisão/flood da caverna, guardiões, cristal,
baú, guardião derrotado persistido, fechar/reabrir dentro da caverna
e na superfície (posição exata), 2.5D na caverna, regressão dos 15
mapas no EXPLORAR, controles desktop (tecla E) e mobile retrato
(botão ENTRAR, sem overflow), erros de console. **Resultado: 22/22.**
Regressão geral (`tools/refatoracao-regressao.mjs`): 13/14 — só o
estresse de 40 inimigos reprovou no headless (7 frames/3s nesta VM;
é o teste de FPS simulado, fora do caminho da Fase 3; FPS real é
hipótese até o aparelho). Build + `--check` ok; sintaxe JS dos
módulos editados ok (`node --check`).

Capturas: `docs/fase3/superficie-torre.png`,
`docs/fase3/superficie-tunel.png`, `docs/fase3/caverna.png`,
`docs/fase3/mapa-nevoa-revelada.png`, `docs/fase3/mobile-retrato-tunel.png`.

## Antes/depois

- Antes: os 15 mundos usavam o molde canônico transformado; sem
  subterrâneo em camada própria, sem torre, sem posição exata no
  EXPLORAR comum, destrutíveis renasciam, escala era constante implícita.
- Depois (só Mapa 1): identidade espacial própria com POIs intencionais,
  túnel explorável com recompensa, torre que revela névoa/POIs,
  persistência fina e escala formal — sem tocar nos outros 14 mapas,
  na run de nós, na Colheita ou no PWA.

## Problemas/limites honestos

- FPS/memória no aparelho seguem hipótese até o teste do Jefferson
  (headless é simulação).
- A caverna é um protótipo de 1 camada curta; subterrâneos por bioma
  são Fase 5. Geometrias únicas dos outros mapas e interconexão são
  Fase 4 — **não executadas**, aguardando aprovação.
- Entrar na caverna cancela evento dinâmico ativo (portal/invasão) para
  não vazar âncoras da superfície para a camada.
