# Fronteira Vermelha — RPG 2.5D/mundo aberto: Fase Zero (auditoria)

Data: 2026-12-14. Spec: `rpg-25d-mundo-aberto.md`.
**Somente leitura**: nenhum arquivo do jogo foi alterado, nenhum commit.
Fonte auditada: `~/workspace/fronteira-vermelha-repo/` (`index.html` +
`docs/`), no estado pós-PR #6 (exploração dos 15 mapas publicada).

> Diagnóstico antes de reescrever, como pede a spec. A recomendação
> central está na seção 9: **top-down inclinada (3/4) com compressão
> vertical só na projeção visual (k≈0,75)**, piloto como **modo
> experimental separado no Mapa 4 (Floresta Bioluminescente)**, sem
> tocar nas coordenadas lógicas, no combate, no save nem nos modos
> atuais.

---

## 1. Arquitetura atual

### Estrutura e dependências

- Monólito web estático: `index.html` **1.176.780 bytes, 23.755
  linhas**, 1 bloco `<style>`, **18 blocos `<script>` inline** +
  `assets/pixelfx.js` (112.499 bytes, MIT, crédito mantido).
  ~650 funções nomeadas, estado global único `G`, `WORLD`, `obstacles`,
  `ctx/RC/view/cam`.
- Únicas dependências externas: Google Fonts via CDN (Press Start 2P +
  Sora; sem rede, cai para fonte do sistema) e `assets/icon-192.png`
  (existe local, **não subiu ao GitHub** — favicon 404 provável no
  site, jogo carrega normal).
- **Não há spritesheets**: personagens, inimigos (135 arquétipos),
  chefes, props e cenários são desenhados por código (retângulos `R()`
  — 813 chamadas —, elipses, arcos). Não existe asset direcional para
  reaproveitar ou rotacionar; qualquer perspectiva nova convive com
  sprites frontais com flip horizontal, ou exige redesenhar tudo.
- Acoplamento entre scripts por globais e hooks
  `typeof exploreX === "function"` espalhados (a exploração inteira se
  pluga assim). A ordem dos scripts importa. Sistemas novos tendem a
  virar mais hooks — o piloto deve nascer com fronteira própria
  (seção 10) para não piorar isso.

### Loop, dt, cenas

- `frame(ts)` (linha 19914): `requestAnimationFrame`, dt variável
  clampado a 33 ms (sem passo fixo/acumulador), `padPoll`,
  `update(dt)`, `draw()`, `PERF` (fps/frameMs/workMs por EMA),
  qualidade adaptativa com histerese (tiers de DPR 2/1,5/1,25 e teto
  de partículas 420/300/200; modo manual persistido).
- Estados `G.state`: `menu, build, map, dialogue, playing, relic,
  merchant, choice, paused, result`. Não há sistema de cenas formal;
  telas são DOM sobre o canvas, gameplay é canvas.
- `resize()`: view = janela em px CSS, backing = view × DPR (limitado
  pela qualidade), `imageSmoothingEnabled=false` (pixel nítido sem
  shader), resize coalescido.
- **Não há zoom de câmera de gameplay**: 1 px de mundo = 1 px CSS.
  Zoom seria sistema novo afetando HUD, toque e leitura de telegrafia.

### Coordenadas, câmera, colisão, limites

- Mundo ortogonal em pixels; tela = mundo − câmera (+ shake). **Sem
  projeção**: o que se vê é o plano lógico, com sprites desenhados
  "para cima" a partir da base (ver seção 2 — é aí que o 2.5D já
  mora).
- `WORLD = {w:1600, h:1200, margin:44}` (linha 1932); a exploração
  **muta** `WORLD.w/h` para 4800×3600 ou 3600×4800 e o teardown
  restaura. Literais 1600/1200/800/600 ainda existem espalhados;
  câmera, colisão e chão assumem retângulo.
- Câmera com mola de 2ª ordem + look-ahead (`updateCameraSpring`,
  2408), limites por `camBounds`, trava de visibilidade do jogador a
  ≥44 px das bordas. Boa base: reaproveitável como está.
- Entidades são círculos `{x,y,r}` (jogador r=15, inimigos 11–26,
  chefes 36–48). Obstáculos são AABBs `{type,x,y,w,h}` numa lista
  global, com grade espacial (célula 128) e destruição em 4 estados
  (colisão some no estado 3, explosivos em cadeia).
- `collides(x,y,r)` (3799): círculo×AABB + **margem retangular
  invisível de 44 px** nos 4 lados. `moveEntity` (3869) move X depois
  Y (desliza na parede). `lineBlocked` amostra a cada ~28 px.
- **Não existe altura lógica**: sem níveis, plataforma, escada, ponte
  como elevação ou penhasco como sistema. Rio é AABB bloqueante com
  vão de ponte desenhado no chão. O retângulo do obstáculo mistura
  footprint e desenho: árvore colide num tronco de 26×22 mas a copa
  desenhada tem ~150 px de largura e sobe ~126 px.

### Entidades, combate, mira, input

- Jogador 120 HP, 238 px/s, facing contínuo, sprite frontal com flip
  por `cos(facing)`. Armas com alcance/arco euclidianos no plano
  (Facão 78, Laço 152, Estilingue 430/projétil 640, Enxada 94).
- Telegrafias são formas no plano; várias já são **elipses achatadas**
  (sombra ry=0,34·rx; perigo ry≈0,42–0,55·rx) — ou seja, o desenho já
  finge uma câmera inclinada que as posições não têm. Consequência
  hoje: o círculo de perigo desenhado é **menor em Y que o raio real**
  que machuca. Uma projeção de verdade corrige essa desonestidade.
- `inputVector()` (5751): teclado/analógico/joystick = vetor de tela =
  vetor de mundo (identidade). Aim assist por cone + score +
  stickiness (`chooseAimTarget`, 2360), nunca mira atrás. Qualquer
  projeção que rode o mundo (iso) quebra essa identidade; a inclinada
  não (seção 9).
- Navegação inimiga: `steerMove` (8892) testa 9 direções ao redor da
  desejada + anti-travamento. **Sem pathfinding** (A*/navmesh/flow).
  Funciona no molde aberto atual; geometria côncava, caverna, ponte
  estreita e desnível pedem o A* do piloto.
- Teto de 40 inimigos vivos + fila (`HORDE`, 4014), pooling de
  partículas/textos/inimigos, grade espacial de inimigos (célula 72).

### Exploração atual (base do piloto)

- Modo EXPLORAR nos 15 mapas desbloqueados, ao lado da run de nós
  (progressão oficial). Mundo 4800×3600 (ou retrato), 5–6 regiões,
  molde geométrico único transformado por rotação/espelho, 8 baús, 6
  lore, 4 descansos, atalho, passagem secreta, caravana, portal,
  criatura rara noturna, ciclo dia/entardecer/noite, mapa com névoa +
  marcador (pausa ao abrir; **sem minimapa contínuo**).
- **56 registros dormentes/mapa**: acordam a <900 px, dormem a
  >1200 px, aggro/leash por categoria, teto de vivos e token de
  ataque preservados. Sem IA escalonada além de dorme/acorda.
- **Chunks são só cache de chão**: 800×600, LRU de 8
  (`exploreDrawGroundChunks`, 23096; ~1,92 MB/chunk, ~15 MB no teto).
  Objetos, colisões, entidades e estado **não** são por chunk —
  `obstacles` e registros são listas globais do mapa inteiro. O bake
  troca os globais `ctx/RC/view` temporariamente (risco de estado se
  algo desenhar durante o bake).
- Save da exploração: `SAVE.explore[idx]` com regiões (bitmask),
  baús, atalhos, descansos, lore, mini/chefe, marcador, último
  descanso. **Não guarda** posição atual, inimigos comuns derrotados,
  chunks vistos em detalhe, eventos/portais concluídos.

### Ordenação de desenho, props altos, oclusão, sombras

- **Y-sort já existe** em `draw()` (19654): pool `drawItems`, ordena
  obstáculos por `y+h` (base sul), props por `prp.y`, NPC por `y+16`,
  inimigos por `y+r`, jogador por `y+16`, itens de exploração por
  âncoras próprias. Culling por retângulo da câmera.
- **Fora do y-sort** (desenham sempre depois, ou seja, sempre "na
  frente"): cadáveres, mira, **projéteis, tiros, aliado,
  mini-tornado**, coluna do tornado, FX front, partículas, textos.
  Um projétil atrás de uma parede alta aparece sobre ela. Correção
  concreta e barata para o piloto: entrar no sort pela base.
- Âncoras inconsistentes: inimigo ordena por `y+r` (r varia 11–48,
  então a "base" muda com o tamanho), jogador/NPC por `y+16` fixo.
  Para profundidade consistente, padronizar **base = pés** (`baseY`
  declarado por entidade).
- Props altos por código: poste ~92 px, árvore de fundo até ~176 px,
  cerca/varal, barracas, poço com telhado. **Sem fade de oclusão**:
  atrás de copa/parede alta, o jogador some por completo quando o
  y-sort manda o prop depois. É o buraco visual nº 1 para 2.5D.
- Sombras: elipse achatada por entidade + **sombras projetadas a
  partir das luzes** (`drawProjectedShadows`, 3006) com altura por
  tipo de caster e oclusão de luz simples (`lightOccluded`). Base
  pronta para sombras do piloto; falta sombra coerente com altura do
  terreno (z).
- Fundo distante com parallax só aparece quando o chão não cobre a
  tela (na exploração, quase nunca). Primeiro plano nas bordas existe.

### Sprites por código (tamanhos e âncoras)

- Jogador: pés/sombra em `y+17`, corpo de `y−44` (chapéu) a `y+20`,
  ~35 px de largura. Inimigos/chefes: corpo sobe a partir da base,
  escala por `r`. Props idem: base no chão, desenho para cima.
- Leitura: **o jogo já é desenhado como vista 3/4 inclinada** — só o
  chão e as posições é que são top-down puro. Por isso a perspectiva
  recomendada é formalizar o que o desenho já promete, não girar o
  mundo 45°.

### Save e versionamento

- `localStorage`, chave `fronteira-vermelha-save`, **v1**
  (`SAVE_VERSION`, 15045), migração aditiva por defaults,
  `sanitizeSave` (15106) **rejeita version > 1** e **descarta campos
  desconhecidos**; cópia `-corrompido` em falha; export/import `FV1.`
  com validação; apagar com confirmação dupla.
- Consequência prática: campo novo do piloto **precisa** entrar em
  `defaultSave()` + sanitizer, senão some no primeiro load/import.
  Manter v1 aditivo é mais seguro que subir a versão (versão maior é
  rejeitada pelo código atual em aparelhos com cache antigo).

### Performance medida nesta auditoria (headless, declarado)

Harness Chromium headless (raster por software, DPR 2), 4 s por
cenário, servindo a cópia local. `workMs` = CPU de update+draw em JS;
**FPS absoluto headless não representa o celular** (frameMs inclui
raster por software e throttling).

| Cenário | workMs médio | workMax | heap JS |
|---|---|---|---|
| Menu 390×844 | 5,28 ms | 10,5 ms | 9,7 MB |
| Arena stress 40 inimigos 390×844 | 12,17 ms | 33,5 ms | 14,3 MB |
| EXPLORAR Mapa 4 andando 390×844 | 2,07 ms | 21,1 ms | 13,1 MB |
| EXPLORAR Mapa 4 andando 1280×800 | 8,90 ms | 24,7 ms | 12,5 MB |

Zero erros de página nos 4 cenários. Exploração andando custou menos
que arena com horda cheia (dormentes funcionam; 7–10 acordados).
Picos (workMax) vêm de bake de chunk de chão — no piloto, bake
projetado precisa continuar fora do caminho quente ou fatiado.
Micro-benchmark de projeção (2000 pontos/quadro × 600): identidade,
inclinada k=0,75 e iso 2:1 custam todos ~0,013–0,015 ms/quadro —
**a aritmética da projeção é irrelevante**; o custo de qualquer
perspectiva está em redesenho, cache e correção, não em matemática.

---

## 2. O que já é 2.5D (e o que falta)

Já existe: y-sort por base, sprites/props verticais sobre a base,
sombras elípticas e projetadas com oclusão de luz, telegrafia
elíptica, luzes dinâmicas com tint por proximidade, névoa, parallax
de fundo, primeiro plano, ciclo de horário, chunks de chão LRU,
dormentes por proximidade, mapa com névoa.

Falta para "profundidade real": projeção consistente do chão
(posições), altura lógica (níveis/ponte/penhasco/escada), fade de
oclusão, projéteis/aliado no depth sort, âncoras de base padronizadas,
pathfinding, minimapa contínuo, estado por chunk, persistência de
posição/eventos, limites naturais sem margem invisível retangular.

## 3. Sistemas reutilizáveis como estão

Combate inteiro (armas, combo, esquiva, habilidades, relíquias,
fusões, aim assist), 135 arquétipos + fichas + habilidades + IA
coordenada/token, chefes com fases/supremas, eventos dinâmicos,
missões, destruição em 4 estados, dormentes/aggro/leash, caravana/
portal/rara, ciclo de horário, luzes/sombras projetadas, câmera com
mola, qualidade adaptativa, controles (toque/teclado/Xbox), save
v1 aditivo + export/import, mapa com névoa, debug/hooks de teste
(`window.__game`), flood-fill de validação.

## 4. Sistemas a adaptar

- `draw()` → camadas nomeadas com projeção na fronteira (seção 10),
  sem reescrever cada desenhista: itens do y-sort ganham translação
  de âncora; camada de chão usa transform projetado.
- Chão/chunks: bake já projetado (800×450 para k=0,75) ou chunk
  lógico com estado (objetos/destrutíveis/inimigos) além do desenho.
- Colisão: `collides/moveEntity` ganham altura caminhável
  `h(x,y)` e regra de degrau/rampa/ponte — só ativa no piloto.
- Câmera: limites e look-ahead em Y divididos por k; culling com
  altura de mundo visível `view.h/k`.
- Telegrafias/sombras de chão: elipse com ry = r·k (honesta).
- Indicadores fora de tela, textos flutuantes, partículas: projetar Y
  (partícula ganha z visual separado da posição no chão).
- Mapa de exploração: manter top-down esquemático (não projetar) +
  minimapa contínuo novo no HUD do piloto.

## 5. Sistemas a criar (só no piloto)

Projeção (`PROJ`), altura/níveis com rampas/escadas/ponte/penhasco,
fade de oclusão + silhueta, A* em grade 40 px com altura e orçamento
por quadro, minimapa, persistência do piloto (posição, chunks vistos,
inimigos/eventos concluídos), geometria autoral do Mapa 4 piloto
(6 regiões), props 2.5D do bioma (árvores de copa com fade, ruína com
face frontal + topo, boca de caverna, fortaleza de raízes), entrada
experimental e teardown que restaura tudo.

## 6. Problemas técnicos (achados)

1. Monólito global: 23.755 linhas, `G/WORLD/obstacles/ctx/RC/view`
   mutados (inclusive bake de chão trocando globais). Ordem de script
   e hooks `typeof` são o mecanismo de integração.
2. `WORLD` mutável + literais de arena espalhados; retângulo assumido
   em câmera/colisão/chão; margem invisível de 44 px.
3. Sem altura lógica; footprint e desenho do obstáculo misturados.
4. Y-sort parcial: projéteis/aliado/cadáveres sempre na frente;
   âncoras de base inconsistentes (`y+r` vs `y+16`).
5. Sem fade de oclusão: jogador some atrás de copa/parede alta.
6. Telegrafia de chão menor em Y que o raio real (elipse 0,42–0,55
   sobre posições não comprimidas).
7. Chunks só de desenho; sem streaming de objetos/colisão/estado;
   bake com picos de workMax ~21–25 ms no headless.
8. Sem pathfinding; steering local prende em concavidade.
9. Sem minimapa; névoa do mapa é por região, não por célula/chunk.
10. Save descarta campos desconhecidos e rejeita versão maior;
    exploração não persiste posição/eventos/inimigos.
11. Dependências frágeis: Google Fonts CDN, ícone ausente no repo.
12. `drawObstacle` decrementa `o.flash` com 0,016 fixo (lógica dentro
    do desenho) — exemplo de fronteira lógica/render porosa.

## 7. Riscos de regressão

- Mexer em `draw()`/câmera/colisão globais afeta **todos os modos**
  (prólogo, nós, desafio, exploração). Mitigação: tudo atrás de flag
  do piloto, com teste de equivalência visual/lógico com a flag
  desligada (mesma semente, mesmo estado, mesmo desenho).
- Projeção errada quebra leitura de alcance/telegrafia e sensação de
  velocidade norte-sul. Mitigação: k calibrável, telegrafia honesta,
  validação no aparelho antes de expandir.
- Altura mal desenhada cria rota impossível ou atalho que pula chefe.
  Mitigação: flood-fill com altura (grafo de níveis) nos testes.
- Save novo mal sanitizado some ou corrompe import antigo.
  Mitigação: v1 aditivo + testes com save antigo/novo/export/import.
- Bake de chunk projetado pode piorar picos. Mitigação: medir
  workMs/workMax antes/depois no mesmo harness; fatiar bake se preciso.
- Geometria autoral nova pode prender inimigo. Mitigação: A* +
  flood-fill + fallback `steerMove` + leash/dormir existentes.

## 8. Arquivos a modificar (quando o piloto for aprovado)

- `index.html` — único arquivo de jogo (projeção, altura, oclusão,
  A*, minimapa, geometria/props do piloto, entrada/teardown, save
  aditivo). Sem arquivo novo de runtime para não quebrar Pages/cache.
- `docs/rpg25d-piloto-mapa4.md` — relatório da entrega do piloto.
- Nada em `assets/pixelfx.js`, README ou modos atuais, salvo texto da
  entrada experimental na tela da campanha.

---

## 9. Decisão de perspectiva

| Critério | Isométrica 2:1 | **Top-down inclinada k≈0,75** | Oblíqua (shear) |
|---|---|---|---|
| Coordenadas | Gira o mundo 45°: sx=(x−y), sy=(x+y)/2. Tudo que assume eixo (AABB, chunks, câmera, grade, minimapa) muda de significado visual | sx=x, sy=y·k−z. **Lógica intacta**; projeção só na fronteira do desenho | sx=x+y·skew, sy=y·k. Footprints viram paralelogramos |
| Combate/telegrafia | Círculo de alcance vira elipse rotacionada; arco de arma e knockback mudam de leitura por direção | Círculo vira elipse alinhada ry=r·k (o desenho já finge isso); alcance euclidiano preservado | Alcance distorcido na diagonal do shear |
| Mira/controles | Joystick "cima" = diagonal do mundo ou remapear input (teclado vira losango); aim assist/facing em outro referencial | Input idêntico; velocidade de tela norte-sul = k× (sensação de perspectiva, a calibrar) | Andar reto na tela anda torto no mundo |
| Sprites atuais | Frontais com flip não combinam: pede 4/8 direções × 135 arquétipos + jogador/NPC/chefes = redesenho total, contra "não substituir sprites" | **Nativos**: corpo sobe da base, sombra elíptica, flip basta | Sprite cisalhado ou âncora torta; paredes inclinadas |
| Chão/chunks/minimapa | Losangos; cache retangular inválido; minimapa rotacionado | Chunk retangular projetado 800×450; minimapa top-down continua válido | Cache cisalhado, shimmer |
| Save | Posições viram outro referencial se migrar; risco alto | **Save intocado** (mundo igual) | Save intocado, visual pior |
| Esforço/risco | Reconstrução disfarçada; viola preservar combate/sprites | Incremental, reversível por flag | Médio esforço, ganho visual menor que a inclinada |

**Recomendação: top-down inclinada (3/4), k inicial 0,75 calibrável
(0,72–0,80), projeção apenas visual.** É a perspectiva que o desenho
atual já promete (sprites verticais, sombras/telegrafias elípticas,
y-sort por base), formaliza a profundidade sem tocar em coordenadas,
combate, mira, controles, save ou minimapa, e é a única das três que
cumpre "preservar integralmente" sem redesenhar 135 arquétipos.
Iso 2:1 daria leitura 2.5D mais forte no chão, mas ao preço de girar
input/mira/telegrafia/chunks e redesenhar sprites direcionais — é
outro jogo. Oblíqua só serve como desenho de face lateral de parede/
penhasco dentro da inclinada, não como projeção global.

Detalhe de implementação que torna isso barato: a camada de chão
(chunks, hazards, telegrafias, sombras no solo) desenha com transform
`scale(1,k)`; cada item do y-sort desenha com translação
`(k−1)·baseY − z` e sprite **sem escala** ancorado nos pés. Nenhum
desenhista de sprite precisa mudar de coordenadas internas no piloto;
obstáculos/props do piloto ganham desenho próprio com face frontal,
topo e altura declarada.

## 10. Piloto proposto

### Coexistência sem quebrar o jogo atual

- **Modo experimental separado**: botão "EXPLORAR 2.5D (PILOTO)" só no
  **Mapa 4 desbloqueado**, ao lado do EXPLORAR atual e da run de nós.
  Flag `PROJ.active` ligada no `startExplore25()` e desligada no
  teardown (menu/morte/sair), restaurando `WORLD`, caches e HUD como
  o teardown atual já faz.
- Save próprio aditivo `SAVE.explore25[4]` (sanitizado, v1), separado
  de `SAVE.explore[4]`: progresso do piloto não mistura com o da
  exploração atual nem com a run salva. **Reverter** = remover o botão
  e a flag; campo de save órfão é ignorado/descartado pelo sanitizer
  (declarado: progresso do piloto se perde na reversão total).
- Chefes do piloto **não desbloqueiam** o Mapa 5 (mesma regra da
  exploração atual); progressão oficial segue na run de nós.

### Bioma base: Mapa 4 — Floresta Bioluminescente

- **Mapa 4 (recomendado)**: árvores/copas para oclusão, raízes e
  cogumelos luminosos para luz/sombra, riacho para ponte, ruína
  vegetal e fortaleza de raízes plausíveis, mini-chefe + Mãe das
  Raízes territoriais, mecânica de raízes já existente. Risco: bioma
  noturno escuro pode mascarar problema de leitura — piloto começa no
  entardecer e o ciclo continua; legibilidade é critério de teste.
- Mapa 1: estruturas/paredes boas para altura e comparação A/B com o
  piloto de exploração aprovado, mas pouca copa/oclusão natural,
  bombardeio polui o teste visual e mexer nele arrisca o piloto já
  validado. Bom segundo mapa, não o primeiro.
- Prólogo (praça/mata-rio): props mais ricos e ponte/rio prontos, mas
  sem registros/save de exploração, com NPC/diálogo e dois capítulos;
  piloto viraria caso especial que não prova a campanha. Não usar.

### Regiões do piloto (geometria autoral, não o molde transformado)

Mundo 4800×3600, 6 regiões, rotas principal/alternativa, segredo e
atalho de um lado só, limites naturais (mata fechada, penhasco,
riacho), sem margem invisível sem justificativa visual:

1. **Clareira da Chegada** (inicial): descanso, marco visual (árvore
   luminosa gigante), patrulha leve, tutorial de altura por degrau.
2. **Bosque Denso** (floresta): copas com fade de oclusão, emboscada,
   baú atrás de copa, criatura rara noturna.
3. **Ruínas do Círculo Verde** (ruínas): paredes com face+topo,
   plataforma nível 1 com escada, elite guardando baú, lore.
4. **Caverna das Raízes** (subterrâneo): boca com teto que oculta
   (fade), nível −1 visual, mini-chefe territorial opcional, passagem
   secreta atrás de raiz destrutível.
5. **Fortaleza de Raízes** (acampamento/fortaleza): muralha com
   portão-atalho que abre por dentro, 2 elites, caravana passa perto.
6. **Trono da Mãe** (chefe): ponte nível 1 sobre o riacho, arena com
   desnível, Mãe das Raízes territorial, portal com coluna de luz.

Inimigos: os 5 comuns + 2 elites + mini-chefe + chefe do próprio
Mapa 4, distribuídos como patrulha/território/emboscada/solitário/
elite/rara nos registros dormentes existentes (spawn definido, nunca
na frente do jogador). Atributos/habilidades/combate intactos.

### Arquitetura do piloto (dentro do monólito, com fronteira)

- `PROJ {active, k}` + `projY(y,z)` na fronteira de `draw()`; camadas:
  fundo/atmosfera → chão projetado (chunks) → sombras no solo →
  hazards/telegrafia → y-sort (obstáculos, props, entidades,
  **projéteis/aliado/cadáveres entram**) → FX → iluminação →
  foreground → HUD DOM. Sem classes novas por vaidade: funções
  nomeadas por camada, reaproveitando os desenhistas atuais.
- **Depth**: chave única `baseY` (pés) + desempate por z; âncoras
  padronizadas no piloto sem mudar o desenho dos sprites.
- **Oclusão**: prop/obstáculo alto com retângulo de copa/face; se o
  jogador está atrás (baseY menor) e dentro da projeção, alpha 0,45 +
  contorno do jogador; reduced-motion/qualidade baixa mantêm o fade
  (é legibilidade, não enfeite).
- **Sombras**: sombra no solo projetada (ry=r·k) separada do sprite
  quando z>0; sombras de luz existentes com altura do caster + z do
  terreno.
- **Altura**: campo de níveis discreto (0/1/2 e −1 caverna, 48 px por
  nível) por retângulos autorais + rampas/escadas/ponte como zonas de
  transição; `moveEntity` do piloto bloqueia degrau >1 nível fora de
  transição; projétil/ataque só acerta nível igual (± transição).
  Sem caminhar sob a ponte no piloto (declarado; ponte é deck).
- **Chunks**: chão projetado LRU existente (800×450) + registro
  lógico por chunk 600×600 para estado (destrutíveis, inimigos
  derrotados, baús) persistido no save do piloto; dormentes como hoje.
- **Pathfinding**: A* em grade 40 px (120×90) com altura/conectividade,
  só quando `lineBlocked` e alvo longe, orçamento de nós por quadro e
  cache por destino; fallback `steerMove`. Flood-fill com altura
  valida regiões/baús/descansos/atalho/segredo nos testes.
- **Minimap**: contínuo no HUD (canvas pequeno, névoa por célula
  100 px descoberta, jogador/descansos/marcador; segredos não
  revelados), mapa completo existente reaproveitado.
- **Persistência**: `SAVE.explore25[4]` com posição, região, células
  descobertas, baús/lore/descansos/atalho, mini/chefe, inimigos e
  eventos concluídos, marcador; sanitizado e testado com save antigo.

### Etapas e esforço (estimativa, hipótese a calibrar)

| Etapa | Entrega | Esforço | Risco |
|---|---|---|---|
| P0 | Flag `PROJ` + projeção chão/itens + equivalência com flag desligada | Médio | Médio (draw global) |
| P1 | Âncoras `baseY`, projéteis/aliado no sort, fade de oclusão | Pequeno–médio | Baixo |
| P2 | Altura/níveis/ponte/escada + colisão e projétil por nível | Médio | Médio |
| P3 | Geometria autoral Mapa 4 (6 regiões) + props 2.5D + registros | Grande | Médio |
| P4 | A* + minimapa + persistência do piloto | Médio | Baixo–médio |
| P5 | Testes dos 12 critérios + capturas + performance antes/depois | Médio | Baixo |
| P6 | Validação do Jefferson no aparelho; só então decidir expansão | — | Decisão dele |

Cada etapa termina jogável/testada e para para aprovação, como nas
fases anteriores. Nada publica sem aprovação dele.

### Testes dos 12 critérios da spec

1. Perspectiva consistente: capturas 390×844/844×390/1280×800 nas 6
   regiões + telegrafia elíptica conferindo com raio real.
2. Exploração livre: flood-fill com altura alcança regiões/baús/
   descansos/lore/atalho (lado de dentro) e segredo só após destruir.
3. Câmera: limites nas 4 bordas, look-ahead, sem mostrar fora do
   mundo, jogador sempre visível (trava 44 px em tela projetada).
4. Profundidade: atrás/na frente de árvore, parede, ruína e chefe;
   projétil atrás de parede some atrás; fade de oclusão liga/desliga.
5. Colisões: parede, tronco, penhasco, margem natural, deslize.
6. Alturas: subir escada/rampa/ponte, não subir penhasco, cair de
   nível permitido, ataque/projétil entre níveis.
7. Inimigos navegando: patrulha contorna ruína/caverna via A* sem
   prender; aggro/leash/dormir preservados; chefe territorial.
8. Chunks: atravessar o mapa sem travada (workMax medido), LRU no
   teto, estado de chunk persiste ao sair e voltar.
9. Exploração persistente: sair/reentrar mantém posição, descobertas,
   baús, atalho, mini/chefe; save antigo migra; export/import `FV1.`.
10. Combate original: regressão prólogo/nós/desafio/exploração atual
    com flag desligada (equivalência) + luta completa no piloto.
11. Android e PC: headless nos 3 tamanhos + **aparelho real do
    Jefferson decide** (fluidez, leitura, sensação norte-sul).
12. Console sem erros críticos nas suítes acima.

## 11. Limitações e não verificado

- Performance em Android real, sensação de travessia/compressão
  norte-sul, legibilidade da floresta noturna projetada, latência do
  controle Xbox e áudio: **não verificados** nesta auditoria (headless
  por software, sem aparelho, sem ouvir).
- k=0,75 é ponto de partida fundamentado no desenho atual, não número
  provado na mão; 0,72–0,80 é a faixa a calibrar no piloto.
- Esforços por etapa são estimativas relativas, não prazo.
- Não foi prototipada a projeção nem a altura: a Fase Zero é só
  diagnóstico, conforme a spec. Nenhuma linha do jogo foi alterada.

## 12. Recomendação final

Aprovar o piloto como desenhado: **top-down inclinada k≈0,75, modo
experimental separado no Mapa 4, geometria autoral de 6 regiões,
altura discreta, oclusão com fade, A*, minimapa e persistência
própria**, em etapas P0–P5 com aprovação por etapa e validação no
aparelho (P6) antes de qualquer expansão para os outros 14 mapas.
Se a sensação no aparelho for "arena achatada" em vez de mundo com
profundidade, o custo de abandonar é remover botão+flag — o jogo
atual não foi tocado.
