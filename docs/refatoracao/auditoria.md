# Auditoria técnica — refatoração arquitetural (Fases 1–2)

Data: 16/12/2026. Método: leitura completa da estrutura do arquivo único
publicado, contagens automatizadas sobre o fonte e regressão headless
**antes** de qualquer alteração (baseline). Nenhum número abaixo é chute:
são medições do arquivo como estava.

## 1. Estado encontrado (antes)

| Medida | Valor |
| --- | --- |
| `index.html` | 2.648.039 bytes · 41.204 linhas · sha256 `5b571fc3…` |
| CSS (1 bloco `<style>`) | 2.312 linhas · ~150 KB |
| HTML do corpo | 652 linhas · ~50 KB · 141 botões · 4 canvas |
| JavaScript | 21 blocos `<script>` clássicos (~2,44 MB) |
| Declarações de função | 895 (892 nomes únicos) |
| `addEventListener` | 150 (83 de clique; 11 pointerdown; 6 keydown; 5 resize…) |
| `localStorage` | 13 referências, concentradas no save |
| `requestAnimationFrame` | 4 (laço principal + menu + hints de rolagem) |
| Maior bloco | script 10 (desenho/sprites): 14.225 linhas · 1.256.508 bytes (47% do arquivo) |
| Linhas mais longas | atlas de ícones em data-URI (50.046 e 24.406 caracteres) |

Os 21 blocos são o registro das rodadas de evolução: cada fase/modo novo
entrou como um bloco ao final, na ordem em que foi aprovado. Isso é
funcional, mas o custo de manutenção cresceu: achar um sistema exigia
buscar num arquivo de 41 mil linhas, e modos novos (exploração, 2.5D,
Colheita, arena) se encaixam **envolvendo** funções anteriores
(`var _arenaUpdate = update; update = function…`), o que torna a ordem
de carregamento parte do comportamento.

## 2. Inventário de sistemas (onde viviam → onde vivem agora)

| Sistema | Linhas originais | Módulo em `src/` |
| --- | --- | --- |
| Bootstrap, câmera alta/2.5D, qualidade adaptativa, resize | 2980–3278 | `core/bootstrap-camera-quality.js` |
| Animação procedural, mira assistida, vento/grama/smear, luz visual | 3279–4612 | `engine/animation-procedural.js` |
| Áudio sintetizado (trilha + SFX em camadas) | 4613–5428 | `core/audio.js` |
| Mundo, obstáculos, destruição de cenário, grade espacial | 5429–5752 | `world/world-obstacles.js` |
| Estado, balanceamento, inimigos/ondas/eventos/missões (dados) | 5753–6261 | `data/balance-and-content.js` |
| Builds, ícones da UI, consumíveis | 6262–6610 | `data/builds-icons-consumables.js` |
| Armas temporárias de horda | 6611–8006 | `systems/temp-weapons.js` |
| Entrada teclado/toque | 8007–8105 | `engine/input.js` |
| Fluxo da partida (build, ondas, relíquias, comerciante, fim) | 8108–8997 | `systems/game-flow.js` |
| Combate | 8998–9704 | `systems/combat.js` |
| Eventos dinâmicos (portal, invasão, zumbis, touro) | 9705–11031 | `systems/dynamic-events.js` |
| Missões secundárias/secretas | 11032–11687 | `systems/side-missions.js` |
| Update principal, tornados, drops, projéteis | 11688–12312 | `systems/update-and-hazards.js` |
| IA de inimigos e chefes do prólogo/eventos | 12313–13406 | `ai/enemy-ai.js` |
| HUD (DOM com cache de escrita) | 13407–13649 | `ui/hud.js` |
| Missões/mapa de nós/chefes, Desafio do Dia, geração | 13652–14252 | `world/run-map.js` |
| Campanha 15 mapas: catálogos e fichas | 14255–14832 | `data/campaign-maps.js` |
| Ecossistema: habilidades, supremas, IA coordenada | 14833–15823 | `systems/ecosystem-abilities.js` |
| IA por arquétipo, chefes da campanha, ambiente | 15824–16728 | `ai/campaign-ai-environment.js` |
| Desenho da campanha | 16729–16958 | `engine/campaign-render.js` |
| Nós de missão (defesa, escolta, coleta…) | 16963–17666 | `systems/mission-nodes.js` |
| Alvo da caça, Rei, Boitatá | 17670–18155 | `ai/bosses-phase4.js` |
| Efeitos pixelfx (MIT) | 18159–18481 | `engine/fx-pixelfx.js` |
| Personagens e meta (dados) | 18485–18645 | `data/characters-meta.js` |
| **Save versionado** (sanitize/migração/export/import) | 18646–19025 | `systems/save-system.js` |
| Progressão (Poeira, conquistas, continuar run, telas) | 19026–19852 | `systems/progression.js` |
| Controle Xbox (Gamepad API) | 19856–20521 | `engine/input-gamepad.js` |
| Cenário, luz dinâmica, chão em cache, obstáculos | 20525–21571 | `engine/render-scene.js` |
| Sprites personagens (novos + detalhados 16/32-bit) | 21572–25242 | `entities/sprites-characters.js` |
| Sprites criaturas (167) | 25243–32235 | `entities/sprites-enemies.js` |
| Sprites clássicos/expansões | 32236–32950 | `entities/sprites-classic.js` |
| Desenho de entidades/drops/projéteis/indicadores | 32951–33851 | `engine/render-entities.js` |
| `draw()` principal (culling, sort por profundidade) | 33852–34112 | `engine/renderer.js` |
| Relatório de playtest + laço principal + botões | 34113–34322 | `core/game-loop.js` |
| Painel de teste/debug | 34323–34747 | `ui/debug-panel.js` |
| Menu cinematográfico + Guia do Viajante | 34751–35581 | `ui/main-menu-guide.js` |
| Hooks de teste (`window.__game`) | 35584–35901 | `core/debug-hooks.js` |
| Exploração: molde canônico + conteúdo dos 15 mapas | 35904–36552 | `world/explore-canon.js` + `world/explore-content.js` |
| Exploração: construção do mundo | 36555–37000 | `world/explore-world.js` |
| Exploração: update (dormentes/patrulha/eventos) | 37003–37594 | `systems/explore-update.js` |
| Exploração: chão em chunks LRU + desenho | 37597–37954 | `world/explore-chunks-render.js` |
| Exploração: mapa com névoa | 37957–38298 | `ui/explore-map.js` |
| EXPLORAR 2.5D (altura, A*, minimapa) | 38301–38807 | `world/explore25.js` |
| Colheita + tutorial + paisagem | 38810–39508 | `systems/colheita-tutorial.js` |
| Colheita arena (rivais, SUPER, mira arrastada) | 39511–41200 | `systems/colheita-arena.js` |
| CSS | 16–2325 | `ui/styles-{base,screens,landscape}.css` |
| HTML | 1–14 + 2328–2978 | `ui/head.html` + `ui/body.html` |

Cobertura da separação: 100% das linhas de conteúdo; fora dos módulos
ficaram só as tags `<style>/<script>/</body>` e linhas em branco entre
blocos, que o build reemite. Prova: o `index.html` gerado logo após a
separação, removidos os banners de módulo, era **idêntico** ao original
(comparação automatizada linha a linha, ignorando brancos).

## 3. Dependências e acoplamentos encontrados

1. **Globais compartilhadas** (`G`, `SAVE`, `ui`, `ctx`, `obstacles`…):
   todos os blocos leem/escrevem o mesmo escopo global. É o acoplamento
   dominante e a razão de a separação preservar a ordem exata.
2. **Wrappers de encaixe**: exploração, 2.5D, Colheita e arena envolvem
   `update`, `draw`, `updateHUD`, `endGame`, `goToMenu`, `startGame` e
   `openBuildScreen` guardando a versão anterior (`_arenaUpdate` etc.).
   Trocar a ordem dos blocos muda o comportamento — por isso o build
   preserva os 21 blocos e a ordem dos módulos dentro deles.
3. **Guardas `typeof X === "function"`** espalhadas: código antigo chama
   sistemas que só existem em blocos posteriores. Funcionam, mas escondem
   dependências; ficam documentadas aqui e só saem numa rodada futura com
   testes por sistema.
4. **Save depende de tabelas de dados** (`CHARACTERS`, `WEAPONS`,
   `META_BY_ID`…) para sanitizar; qualquer mudança de id em dados precisa
   considerar migração.
5. **HUD é DOM** sobre canvas: 150 listeners, a maioria de clique em
   telas; nenhum listener é registrado dentro do laço de jogo (conferido:
   registros acontecem na carga ou na abertura de telas).

## 4. Duplicações, código morto e riscos

- **Funções com nome repetido**: só 3 (`done`, `passable`, `reach`), todas
  aninhadas em escopos locais — sem colisão global.
- **Possível código morto**: 3 declarações sem nenhuma referência
  (`camZoom`, `ecoCountCheck`, `ecoBalanceTable` — as duas últimas são
  ferramentas de auditoria de balanceamento chamadas manualmente no
  console). **Não removidas**: custo zero em runtime e valor de auditoria;
  remoção fica para decisão do Jefferson.
- **Sem vazamento óbvio de listeners**: registros são únicos na carga;
  timers de banner/toast são limpos (`clearTimeout`) antes de rearmar.
- **Pools já existiam**: partículas, textos de dano, inimigos, itens de
  desenho e emissores de sombra são reaproveitados; tetos por qualidade
  (partículas 420/300/200, inimigos vivos 40, floaters 28).
- **Grade espacial** (célula 72px) já otimizava combate corpo a corpo e
  separação da horda; **culling** já existia para obstáculos, props,
  inimigos, partículas, floaters, drops e fogo.
- **Chunks já existiam** na exploração: chão em LRU de canvases 800×600
  (teto adaptativo 8–18), regiões dormentes que só acordam perto do
  jogador. O mundo inteiro nunca é desenhado de uma vez.

## 5. Problemas reais encontrados (corrigidos nesta rodada)

1. **Save derrubava configurações a cada abertura** (bug): a UI gravava
   `settings.spriteStyle`, `spritesNew`, `tutorialDone` e
   `landscapeLock`, mas o `sanitizeSave` da carga não copiava esses
   campos — o estilo de sprite voltava para "Detalhado", o tutorial
   reaparecia e a trava de paisagem religava. Corrigido no sanitize.
2. **Sem backup da última versão boa**: `persistSave` sobrescrevia o
   save válido direto; se o principal corrompesse depois, só restava
   começar do zero (com cópia do corrompido guardada). Agora grava
   `fronteira-vermelha-save-backup` antes de sobrescrever um save válido,
   valida o JSON novo antes de gravar (nunca sobrescreve válido com
   vazio/inválido) e a carga recupera do backup quando o principal está
   corrompido ou ausente. Apagar o save apaga também o backup.
3. **Consultas ao DOM por quadro no HUD**: `updateHUD` fazia 5–6
   `getElementById` (`$("abilityIco")` etc.) a cada quadro. Agora os
   elementos vivem no cache `ui` (como o resto do HUD já fazia).
4. **Alocações por quadro**: `CONSUMABLE_IDS.map(...).join("/")` e regex
   em `hudTransientInfo` rodavam todo quadro; o golpe corpo a corpo fazia
   `obstacles.slice().forEach(closure)` por quadro de ataque. Trocados por
   laços sem alocação e cache de último texto (mesmo resultado).
5. **Culling faltante**: explosões, projéteis e tiros eram desenhados
   mesmo fora da câmera. Adicionado recorte com margem generosa (80px /
   raio+40), sem mudar nada do que aparece na tela.

## 6. Gargalos mobile (o que pesa de verdade)

- **Desenho de sprites detalhados** é o custo dominante: o bloco de
  desenho é 47% do arquivo e a câmera alta mostra ~3× a área. Mitigações
  já existentes e preservadas: qualidade adaptativa com histerese
  (DPR/partículas/sombras/reflexo em degraus), chão em cache/chunks,
  atlas pré-renderizado fatiado (não trava a abertura), culling e pools.
- **Tamanho do arquivo** (2,65 MB): parse inicial em aparelho fraco é o
  custo de abertura; os atlas em data-URI e o desenho por código são o
  preço de não ter assets externos. Minificar reduziria bytes, mas
  destruiria a legibilidade do fonte publicado — **não feito**; fica como
  opção futura com decisão do Jefferson (o build poderia gerar versão
  minificada só para publicação, mantendo `src/` legível).
- Medição headless (renderização por software, CPU compartilhada) não
  representa o aparelho: ver números e limites no relatório final.

## 7. Prioridades executadas nesta rodada

1. Separação em módulos com equivalência provada (risco zero de gameplay).
2. Correções de save (bug de configurações + backup/recuperação).
3. Otimizações seguras e mensuráveis por construção (DOM/alocação/culling).
4. Regressão headless completa antes/depois + ferramenta versionada.
5. Documentação (esta auditoria, mapa de módulos, relatório final).

Fora desta rodada, por risco/benefício (documentado no relatório):
desfazer wrappers, remover guardas `typeof`, subdividir os módulos de
sprites (6.993 linhas o maior), minificação e qualquer mudança de
balanceamento.
