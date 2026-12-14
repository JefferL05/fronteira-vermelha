# Campanha dos 15 mapas + destruição de cenário — implementação

Aplicação do plano em `docs/plano-15-mapas.md` sobre o jogo existente,
preservando o prólogo (capítulos 1–2, Carcará-Rei/Boitatá), EventDirector
(portal/invasão/zumbis robóticos/touro), missões secundárias/secretas, HUD
mobile, animação procedural, cenários/luz e otimização com qualidade
adaptativa. Tudo orientado a dados, num único `index.html` (Canvas 2D).

## O que entrou

### Destruição (etapa 2 do plano)
- Todo obstáculo sólido tem vida estrutural e **4 estados**: intacto,
  danificado (≤66%), muito danificado (≤33%, aviso "⚠ VAI CAIR" +
  rachaduras + barrinha) e destruído (sem colisão — cobertura some e a
  rota abre).
- Consequência tática por tipo: barril/depósito/cristal **explodem**
  (dano nos dois lados, cadeia entre depósitos, poça de fogo), estrutura/
  pilar/muro/barraca/pedra viram **destroço que machuca quem pisa**,
  caixa pode render moeda.
- Quem danifica: jogador (arco corpo a corpo, enxada em área, estilingue),
  projéteis inimigos (cobertura protege de verdade), explosões, inimigos
  pesados/investidores (atropelam), touro/chefes em investida e o ataque
  de arena dos chefes. Destroços limitados (teto 42) e cenário restaurado
  ao reiniciar o nó (`buildWorld` por `setupArena`).

### 15 mapas jogáveis (etapas 4–6)
Na ordem do plano: Zona Militar Abandonada → Fortaleza do Fim. Cada mapa:
paleta/props/clima próprios no sistema de cenários/luz, layout de
obstáculos/destrutíveis próprio (5 padrões + arena de chefe em anel),
**mecânica ambiental própria** (bombardeio/depósitos, tempestade de areia,
desabamento, raízes que fecham passagem, tremor/cristais, gelo
escorregadio/avalanche, erupções de lava, correntes/inundação,
armadilhas/colunas, gás/poças ácidas, rajadas/queda, esteiras/prensas,
portais que reposicionam, rochas rolando, arena que encolhe),
**3 inimigos comuns exclusivos** (45 no total, nomes do plano, nenhum
repetido entre biomas — assert por tabela em teste) com arquétipo
parametrizado (perseguidor, investidor, atirador, voador, explosivo,
tanque, invocador, escavador) + forma/silhueta e traço próprios (rastro,
armadura, aura, teleporte, rápido, pesado) e **chefe próprio** (15, nomes
do plano) com barra, apresentação, **fases a 66%/33%**, ataques
telegrafados por arquétipo (investida, pancada, tiro em leque, invocação,
escavação, rasante, teleporte radial) e **ataque que transforma a arena**
(círculos telegrafados que derrubam estruturas e deixam marca persistente
no nó; na fase 2 o chefe derruba as estruturas mais próximas, na fase 3
chama reforços e marca o chão).

### Campanha e progressão (etapa 7)
- Tela **CAMPANHA · 15 MAPAS** no menu: cards com bioma, chefe, inimigos,
  mecânica e estado (vencido/liberado/bloqueado), mais o prólogo.
- **Desbloqueio sequencial** ao vencer o chefe anterior; revisitar mapas
  liberados (recompensa menor); recompensas reais (Poeira de Estrada,
  conquistas novas: Além da fronteira / Metade do caminho / Fim da
  fortaleza).
- Fluxo: escolher mapa → montar build → mapa de nós daquele bioma
  (reusa nós/missões/eventos/relíquias/comerciante/descanso com os
  inimigos do bioma) → chefe → desbloqueia o próximo.
- Missões variadas por mapa: eliminar, defender posto, coletar, **destruir
  estruturas** (geradores marcados, objetivo no HUD), caçar marcado,
  escoltar transporte, escapar, elite, mini-chefe e chefe.
- Dificuldade progressiva por mapa (orçamento, vida e dano dos inimigos,
  vida/dano do chefe) em tabela.
- **Save v1 com migração aditiva**: `campaign {unlocked, completed,
  prologueDone}` e ajustes de toque entram sem quebrar save antigo;
  export/import `FV1.` preservados; continuar run da campanha salva
  restaura mapa/nós/build.

### HUD desktop + controles (etapa 7 / Fase 3 visual)
- HUD própria de PC (≥900px, ponteiro fino): painéis maiores, barra de
  chefe larga e faixa de atalhos (WASD/J/K/L/E/P/M) — sem ampliar a mobile.
- Configurações: **tamanho dos botões de toque** (pequeno/normal/grande) e
  **sensibilidade do joystick** (60–160%), salvos no save.

## Testes headless (Chromium, jogo real via `window.__game`)
Suíte automatizada 29/29, zero erros:
- dados: 15 mapas, 45 inimigos exclusivos sem repetir id/nome, 15 chefes
  únicos, pesos de spawn só com inimigos do bioma;
- cada um dos 15 mapas carrega, spawna seus 3 exclusivos, IA e mecânica
  rodam, destrutíveis presentes;
- destruição nos 4 estados com colisão mudando, depósito explodindo,
  ataque do jogador danificando cenário, destroço/hazard registrados;
- chefes (amostra de arquétipos: mapas 1, 2, 5, 9, 11, 13, 15) com fases
  66/33 e ataque de arena destruindo objeto e abrindo colisão;
- missão de destruir estruturas conclui ao derrubar os 3 geradores;
- campanha desbloqueia em sequência, salva/recarrega, export/import FV1,
  save antigo sem campo de campanha migra, continuar run restaura;
- regressão: prólogo capítulo 1 jogável, evento portal, Carcará-Rei e
  Desafio do Dia funcionando.
- capturas conferidas: tela de campanha e biomas 1/4/6/7(chefe)/11/13/15
  em desktop 1280×800 e celular 390×844.

### Performance (mesmo teste, 40 inimigos, 240 updates)
- Prólogo: **0,65–0,83 ms/update** · Mapa 15 (Fortaleza do Fim): **0,68–0,79 ms/update** (duas rodadas)
  (headless; tetos de partículas/inimigos, pooling e qualidade adaptativa
  preservados).

## Limites honestos
- Balanceamento dos 15 mapas/45 inimigos/15 chefes é **hipótese** (tabelas
  comparáveis às do prólogo com escala progressiva) — falta run humana
  completa por mapa para ajustar.
- Áudio dos arquétipos/famílias é gerado por código e **não foi ouvido**
  nesta rodada.
- Teste em **aparelho real** pendente (toque, joystick, HUD desktop é só
  ≥900px com ponteiro fino).
- Inimigos/chefes usam silhuetas parametrizadas por forma+paleta do bioma
  (Canvas 2D pixel), não sprites únicos desenhados à mão por criatura.
