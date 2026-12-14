# Fronteira Vermelha — Etapa 1: auditoria e inventário de inimigos e chefes

Data da auditoria: 2026-12-14. Spec: `inimigos-chefes-ecossistema.md`.
Fonte auditada: `~/workspace/fronteira-vermelha-repo/index.html` (966.167 bytes,
19.635 linhas no momento da leitura) e `docs/` do repositório. Auditoria
**somente leitura do jogo**: nenhum código, artefato, save ou valor foi alterado.

Método: leitura das tabelas e das funções de spawn/dano/IA/HUD no código real,
com contagem por busca estrutural nas tabelas (`ENEMIES`, `ELITES`, `BOSSES`,
`ARCH_DEFS`, `CAMPAIGN_MAPS`, `DYNAMIC_EVENTS`) e cálculo de TTK a partir dos
números do código. Não foi executada partida nem medido FPS em aparelho nesta
etapa; onde o número é cálculo, a premissa está declarada.

## Resumo executivo

- O jogo já tem **88 arquétipos de combate jogáveis distintos** se contarmos
  prólogo + eventos + campanha sem duplicar o Touro Bravo: 65 inimigos não-chefe,
  2 mini-chefes de evento, 1 mini-chefe de capítulo e 20 chefes principais
  (2 do prólogo, 3 de evento, 15 da campanha). Fora dessa conta: 4 modificadores
  de elite e 4 variantes do touro mutante, que **não** são arquétipos novos.
- Contra a meta de 135 (75 comuns + 30 elites + 15 mini-chefes + 15 chefes),
  o que conta de verdade hoje é: **45/75 comuns de campanha, 0/30 elites
  exclusivos, 0/15 mini-chefes de mapa, 15/15 chefes de mapa**.
- Por mapa da campanha faltam, em todos os 15: **2 comuns, 2 elites exclusivos
  e 1 mini-chefe próprio** — total a criar: 30 comuns + 30 elites + 15
  mini-chefes = **75 arquétipos novos**, se os 3 atuais por mapa forem mantidos
  como comuns (recomendado: são exclusivos de nome/forma/traço, embora reusem
  8 arquétipos de comportamento).
- O “mini-chefe” atual de cada mapa **não é um arquétipo**: é o 3º inimigo do
  mapa com modificador Líder e `hpMult: 2.4`, chamado “Guardião de <mapa>”
  (`beginNodeCombat`). Não tem nome próprio, moveset, fases nem barra própria.
- A ficha atual é enxuta e consistente (nome/custo/HP/velocidade/dano/raio/
  alcance/preparo/recarga/moedas, `armor` opcional), mas faltam quase todos os
  campos novos da spec: dano físico vs especial, defesas separadas, velocidade
  de ataque separada, resistência a efeitos, precisão, crítico do inimigo,
  recuperação declarada, resistência a interrupção/poise, fraquezas/resistências
  elementais, categoria, bioma (só campanha tem `mapIdx`), habilidades em dados
  e recompensa por arquétipo além de moedas.
- O balanceamento atual está **abaixo** das faixas de HP da spec em quase tudo
  (comum típico 0,3–0,9× o HP do jogador contra 0,5–1,2×; chefe de campanha
  6,3–18,7× contra 20–35×) e o dano por golpe está no piso ou abaixo
  (comum 5–13% contra 8–15%; chefe 13–25% contra 20–35%). Isso é coerente com
  um jogo de horda: o perigo vem da quantidade e da combinação, não do duelo.
  Subir para a faixa da spec sem reduzir quantidade quebraria o ritmo atual —
  decisão de balanceamento para a Etapa 10, não para a Etapa 2.
- A base para evoluir é boa: conteúdo em tabelas, spawn centralizado
  (`spawnEnemy`), dano centralizado (`damageEnemy`/`damagePlayer`), teto de 40
  inimigos, pooling, qualidade adaptativa e chefes já com fases 66/33,
  telegrafia e ataque de arena. O gargalo é que comportamento e números finos
  vivem em funções grandes por tipo (`updateEnemy` ~707 linhas,
  `updateArchEnemy` ~289, `updateCampaignBoss` ~197), não em dados de habilidade.

## 1. Inventário verificável

### 1.1 Prólogo (capítulos 1–2) — tabela `ENEMIES`, linhas ~3824–3858

8 inimigos não-chefe, reusados nos dois capítulos com pesos diferentes
(`CHAPTERS[].weights`) e escala do capítulo 2 (HP ×1,14, orçamento ×1,28):

| id | Nome | HP | Dano | Vel. | Papel real no código |
|---|---|---:|---:|---:|---|
| dog | Cão do mato | 36 | 9 | 160 | cerca em arco, bote telegrafado com direção travada |
| wasp | Marimbondos | 24 | 7 | 188 | enxame em zigue-zague, ferroada curta |
| boar | Queixada | 60 | 12 | 122 | cisca e investe em bando |
| slinger | Capanga de estilingue | 36 | 10 | 146 | mantém distância, projétil telegrafado |
| carcara | Carcará | 54 | 13 | 178 | voa em círculo, rasante telegrafado |
| brute | Brutamontes | 122 | 16 | 84 | pancada em área telegrafada, fica exposto |
| fire | Fogo-corredor | 84 | 10 | 152 | rastro de fogo que machuca jogador e inimigos |
| horn | Tocador de berrante | 96 | 8 | 108 | chama reforços (limitado), alvo prioritário |

Mais a entrada `boss` (Touro Bravo, HP 480 na tabela `ENEMIES`, mas o spawn de
chefe usa `BOSSES.touro.hp = 420` — ver §2.3, duplicidade de fonte).

Classificação pela spec: dog/wasp/boar/carcara = comuns; slinger/fire/horn =
especializados; brute = comum pesado (fronteira com especializado). Não há
elite exclusivo do prólogo: elite é modificador (§1.2).

### 1.2 Elites — modificadores, não arquétipos (`ELITES`, ~3886–3891)

| id | Nome | HP× | Vel× | Dano× | Escala | Comportamento próprio |
|---|---|---:|---:|---:|---:|---|
| swift | Veloz | 1,2 | 1,38 | 1,1 | 0,94 | nenhum além de números |
| armored | Blindado | 2,2 | 0,85 | 1,15 | 1,14 | knockback recebido ×0,35 |
| explosive | Explosivo | 1,1 | 1,05 | 1,0 | 1,08 | explode ao morrer com telegrafia (r=98) |
| leader | Líder | 1,6 | 1,0 | 1,2 | 1,16 | aura: vizinhos +25% vel./dano (`buffT`) |

Aplicáveis a qualquer inimigo via `spawnEnemy(type, {elite})`, com chance por
onda/nó (0–8% nas ondas do prólogo; até 16% em nó de elite + 1 Blindado
garantido no fim; caça usa Líder/Blindado; “guardião” usa Líder). **Não contam**
para os 30 elites exclusivos da meta: são 4 modificadores globais, sem nome,
sprite, moveset ou recompensa próprios por bioma. Recompensa atual: moedas
×4 (`HORDE.eliteCoinMult`) + cura garantida.

### 1.3 Eventos dinâmicos — alienígenas, zumbis, touro (`ENEMIES` + `DYNAMIC_EVENTS`)

Alienígenas (portal/invasão): Soldado alienígena (54 HP, projétil), Robô de
combate (112, `armor 0.9`, pancada em área), Batedor alienígena (34, bote),
Guerreiro alienígena (80, corte), Atirador de plasma (46, projétil), Tanque
alienígena (215, `armor 0.75`, pancada r=98) e **Comandante extraterrestre**
(350, `armor 0.9`) — mini-chefe de evento com barra/nome, fases por HP
(`cmdPhase`, conferido em ~9251), leque de plasma 3→5 projéteis e corte.

Zumbis robóticos: Zumbi robótico (58), Robô rastejante (34, dash), Zumbi
blindado (190, `armor 0.72`, pancada), Infectado explosivo (42, explosão
telegrafada ao morrer/encostar), Zumbi veloz (46, dash) e **Colosso Mecânico**
(400, `armor 0.85`) — mini-chefe de evento (pancada r=112), sem fases próprias
verificadas no código (usa o ramo `zombie_armored || zombie_colossus`).

Touro mutante (260 HP): investida telegrafada, quebra caixas/barris, divide-se
em 2 ao cair a 50% do HP, até 3 gerações e teto de 8 touros vivos
(`BULL_SPLIT`). 4 variantes em `BULL_VARIANTS` com diferença real mas rasa:
fogo (rastro), elétrico (descarga ao dividir), blindado (`armor 0.72`,
vel ×0,88) e gigante (HP ×1,6, raio +8, vel ×0,9). Contam como variantes,
não como 4 arquétipos.

Objetos de evento que não são inimigos: núcleo do portal (440 HP destrutível),
cápsulas da invasão, zonas de meteoro/raio/contaminação/tesouro. Não entram
na contagem de arquétipos.

### 1.4 Campanha — 45 inimigos e 15 chefes (`ARCH_DEFS` + `CAMPAIGN_MAPS`, ~10525–10681)

Os 45 são gerados por registro orientado a dados: cada um é
`[nome, arquétipo, forma, traço]` e herda os números do arquétipo em
`ARCH_DEFS` (8 arquétipos: chaser 11 usos, flyer 8, shooter 7, charger 6,
tank 5, exploder 4, burrower 2, summoner 2), com traço opcional
(fast 7, armor 7, trail 3, aura 2, blink 2, heavy 1; 23 sem traço) e forma/
silhueta própria entre 10 formas. Ou seja: **exclusivos de nome, forma, cor e
traço; comportamento e números-base compartilhados por arquétipo**. Pela regra
da spec (“variante só com diferença real de combate”), eles contam como os
3 comuns atuais de cada mapa, mas a Etapa 5 precisa dar diferença de combate
mais profunda aos novos (e, idealmente, um traço/habilidade por um dos atuais).

| Mapa | Bioma | 3 inimigos atuais (arquétipo/traço) | Chefe (arquétipo de chefe) |
|---:|---|---|---|
| 1 | Zona Militar Abandonada | Soldado Sucateado (shooter); Drone Sentinela (flyer); Cão de Combate (chaser/fast) | General Ferrugem (slam) |
| 2 | Deserto Extraterrestre | Rastejante de Sílica (chaser); Vespa Cósmica (flyer/fast); Escavador de Plasma (burrower) | Devorador de Dunas (burrower) |
| 3 | Metrópole Infectada | Infectado de Concreto (chaser/armor); Carrasco Urbano (charger); Parasita de Asfalto (exploder) | Síndico do Apocalipse (summoner) |
| 4 | Floresta Bioluminescente | Esporo Saltador (exploder); Aranha-Lanterna (chaser); Cipó Caçador (shooter) | Mãe das Raízes (summoner) |
| 5 | Minas do Núcleo | Broca Carnívora (burrower); Escorpião de Cristal (charger/armor); Larva Sísmica (exploder) | Colosso das Profundezas (slam) |
| 6 | Cordilheira Glacial | Lobo de Geada (chaser/fast); Arpoador Glacial (shooter); Escultor de Gelo (tank/armor) | Leviatã Congelado (charger) |
| 7 | Vale Vulcânico | Salamandra Magmática (chaser/trail); Besouro de Cinzas (flyer); Golem de Obsidiana (tank/armor) | Rei da Caldeira (slam) |
| 8 | Abismo Oceânico | Enguia de Pressão (shooter); Caranguejo Abissal (tank); Medusa Predadora (flyer) | Kraken de Ferro (slam) |
| 9 | Necrópole dos Antigos | Guardião de Areia (tank); Escaravelho Fúnebre (chaser/fast); Sacerdote de Pedra (shooter/aura) | Faraó de Mil Faces (summoner) |
| 10 | Pântano Tóxico | Sanguessuga Ácida (chaser/trail); Sapo Bombardeiro (exploder); Mosquito de Névoa (flyer/fast) | Hidra do Lodo (shooter) |
| 11 | Arquipélago Suspenso | Falcão Tempestuoso (flyer/fast); Manta Celeste (flyer/armor); Arqueiro Nimbus (shooter) | Titã das Nuvens (flyer) |
| 12 | Fábrica Autônoma | Fundidor Autômato (shooter/trail); Aranha Rebocadora (chaser); Prensa Móvel (charger/heavy) | Núcleo Fabricador (summoner) |
| 13 | Dimensão Fragmentada | Duplicador Espectral (summoner); Rasgador Temporal (charger/blink); Eco Predador (chaser/blink) | Arquiteto do Vazio (blink) |
| 14 | Vale dos Colossos | Raptor de Espinhos (chaser/fast); Triceronte de Guerra (charger/armor); Pterossauro Caçador (flyer) | Brontossauro Ancestral (charger) |
| 15 | Fortaleza do Fim | Ceifador Rubro (charger); Arauto do Colapso (summoner/aura); Sentinela do Fim (tank/armor) | Entidade Primordial (blink) |

Números-base dos arquétipos (`ARCH_DEFS`): chaser 44 HP/10 dano, charger
74/13, shooter 42/11, flyer 36/9, exploder 40/17, tank 158/17 (`armor 0.8`),
summoner 70/9, burrower 60/12. Escala por mapa aplicada no spawn
(`CHAPTERS` gerados): HP ×(1+0,13·(mapa−1)) → mapa 15 = ×2,82; dano
×(1+0,045·(mapa−1)) → ×1,63; orçamento ×(1+0,09·(mapa−1)) → ×2,26.
Pesos de spawn fixos 40/32/28 para os 3 inimigos.

Chefes de campanha são gerados por fórmula, não ficha individual:
HP `700 + 115·mapa` (815 no mapa 1 → 2.425 no 15), dano `17 + 0,8·mapa`
(18→29), dano de investida `21 + 0,8·mapa` (22→33), velocidade por arquétipo
(flyer 175, charger 118, demais 96), raio 38 (48 no dino), recompensa
`55 + 6·mapa` moedas. Comportamento por arquétipo de chefe (7 tipos:
slam 4, summoner 4, charger 2, blink 2, burrower 1, shooter 1, flyer 1) em
`updateCampaignBoss`, todos com fases 66/33 e ataque de arena (§3).

### 1.5 Chefes do prólogo e de evento

| Chefe | Onde | HP | Dano | Fases/comportamento verificados |
|---|---|---:|---:|---|
| Touro Bravo | mini-chefe cap. 1 (`BOSSES.touro`) | 420 | 20 / investida 24 | enfurece <35% (vel. 112, chama redemoinho); investida telegrafada, atordoa ao bater na parede |
| Carcará-Rei | chefe cap. 1 | 850 | 16 / rasante 18 | fases 66/33: invoca carcarás, chuva de penas, velocidade 205→245, pouso vulnerável (+50% dano recebido) |
| Boitatá | chefe cap. 2 | 950 | 20 / avanço 24 / baforada 16 | fases 66/33: baforada em cone, avanço em anel (`coil`→`lunge`), rastro de fogo, recuperação vulnerável |
| Titã Infectado | evento zumbis | 780 (`armor 0.9`) | 22 / carga 24 | fases 66/33: invoca infectados (limitado), carga/pancada mais rápidas |
| Touro Alfa | evento touro | 720 | 22 / carga 26 | fases 66/33: divide-se (2 gigantes gen.1, teto), investidas em cadeia 1→2→3 |
| Imperador Galáctico | evento invasão (evolução do comandante) | 680 (`armor 0.9`) | 17 / plasma 12 | fases 66/33: leque de plasma 5→7→9, chama guarda (limitado) |
| Comandante extraterrestre | mini-chefe invasão | 350 (`armor 0.9`) | 16 / plasma 11 | fases por HP, leque 3→5, corte |
| Colosso Mecânico | mini-chefe zumbis | 400 (`armor 0.85`) | 20 | pancada em área r=112; sem fases próprias |

Registrados mas **não jogáveis** (`EXPANSION_BOSSES`, `playable: false`):
Guardião Dimensional, Colosso Mecânico (chefe) e Entidade do Vazio — não
contam. Capítulos 3–4 originais (Cidadezinha, Céu da Supercélula) foram
substituídos pelos mapas 1–2 da campanha no registro; não são conteúdo extra.

### 1.6 Contagem contra a meta 135

Contagem estrita, só o que a spec pede por mapa (arquétipo exclusivo do bioma):

| Categoria | Meta | Já conta | Falta | Observação |
|---|---:|---:|---:|---|
| Comuns de mapa | 75 (5/mapa) | 45 (3/mapa) | **30 (2/mapa)** | exclusivos de nome/forma/traço; comportamento por 8 arquétipos |
| Elites de mapa | 30 (2/mapa) | 0 | **30 (2/mapa)** | hoje só 4 modificadores globais |
| Mini-chefes de mapa | 15 (1/mapa) | 0 | **15 (1/mapa)** | hoje “Guardião” = 3º inimigo + Líder + HP×2,4 |
| Chefes de mapa | 15 (1/mapa) | 15 | 0 | precisam de ficha/suprema próprias (Etapas 2/6/7) |
| **Total** | **135** | **60** | **75** | |

Fora da meta, mas já existentes e preserváveis: 8 inimigos do prólogo,
12 inimigos de evento (6 alienígenas + 5 zumbis + touro mutante),
2 mini-chefes de evento, 1 mini-chefe + 2 chefes do prólogo, 3 chefes de
evento, 4 modificadores de elite, 4 variantes do touro. Especializados da
spec (categoria 2) hoje são papéis dentro dos comuns (shooter/summoner/
exploder/aura/horn/fire), sem categoria declarada em dados.

## 2. Atributos: o que existe, o que falta, onde vive

### 2.1 Campos atuais

`ENEMIES[id]`: `name, cost, hp, speed, dmg, r, atkRange, windup, cd, coins`
e opcionais `armor` (multiplicador de dano recebido <1), e nos de campanha
`arch, shape, trait, mapIdx, colors`. `ARCH_DEFS`: mesmos números-base sem
nome. `BOSSES[kind]`: `id, name, role, hp, speed, dmg, r, atkRange, windup,
cd, reward` + danos especiais nomeados (`chargeDmg`, `diveDmg`, `lungeDmg`,
`breathDmg`) e, na campanha, `campaign, arch, shape, colors`. `ELITES`:
multiplicadores. Escalas em `CHAPTERS` (`budgetMult, enemyHpMult,
enemyDmgMult, weights`), `WAVE_DEFS` (orçamento/pacotes/chance de elite),
`HORDE` (teto, drops, explosão), `BULL_SPLIT/BULL_VARIANTS`,
`DYNAMIC_EVENTS[].params` e `EVENT_DIRECTOR_RULES`.

Spawn centralizado em `spawnEnemy` (~5079): copia a ficha para a entidade,
aplica escala de capítulo/desafio/`hpMult`/debug (`TWEAK.enemyHp`), depois
modificador de elite, depois geração/variante do touro. Dano centralizado em
`damageEnemy` (~6032) e `damagePlayer` (~5963).

### 2.2 Campos da spec que faltam

| Campo da spec | Estado atual |
|---|---|
| HP máximo | ✅ `hp` (escalado no spawn) |
| Dano físico / especial | ❌ um `dmg` só; tipo de dano não existe (plasma/fogo/queimadura são só fonte visual/hook) |
| Defesa física / especial | ⚠️ só `armor` opcional (multiplicador único, 0,72–0,9) em 6 tipos + trait armor; sem defesa separada |
| Velocidade de movimento | ✅ `speed` |
| Velocidade de ataque | ⚠️ implícita em `windup`+`cd`; sem campo próprio |
| Alcance | ✅ `atkRange` (mas vários alcances reais estão no código, §2.3) |
| Resistência a efeitos | ❌ queimadura/lentidão/atordoamento aplicam igual; chefe só resiste a knockback/interrupção por regra fixa |
| Precisão | ❌ projétil mira com trava parcial de ângulo; sem atributo |
| IA (perfil) | ⚠️ comportamento por `type`/`arch` em função; sem perfil em dados |
| Chance de crítico (inimigo) | ❌ crítico só do jogador (base 5% + relíquias) |
| Recuperação entre ataques | ⚠️ `cd` + tempos de `recover` escritos por tipo no código |
| Resistência a interrupção | ⚠️ regra fixa: só 3º golpe interrompe `windup` de não-chefe; chefe nunca interrompe |
| Fraquezas/resistências elementais | ❌ não existe elemento nem tabela |
| Categoria/bioma/nível | ⚠️ só campanha tem `mapIdx`; sem `category`/`level` em nenhum |
| Habilidades em dados | ❌ habilidades são ramos de código por tipo/arquétipo |
| Recompensas por arquétipo | ⚠️ só `coins`; elite ×4 moedas + cura; chefe `reward` em moedas; resto é por nó/evento |
| Ponto fraco/região | ⚠️ parcial e implícito: chefe pousado/em recuperação recebe +50%; Carcará-Rei alto só toma tiro; escavador enterrado é invulnerável |

### 2.3 Valores espalhados (risco para a Etapa 2)

- Duplicidade de fonte: `BALANCE` (dog/brute/boss) vs `ENEMIES` vs `BOSSES`.
  Ex.: Touro Bravo HP 430 em `BALANCE.boss`, 480 em `ENEMIES.boss`, **420 em
  `BOSSES.touro` (o que vale no spawn de chefe)**; investida usa
  `BALANCE.boss.chargeDmg`. Comentário de balanceamento da Fase 1 já está
  desatualizado em relação aos números vivos.
- Dano/tempo/raio escritos nas funções: plasma do comandante 11 e do
  Imperador 12, carga do Titã 24 e do Alfa 26, pena do Carcará-Rei 12,
  explosões (18/34, zumbi 16/30), rastro de fogo (5/7 por tick), tornado
  (6 jogador/15 inimigo), ataque de arena do chefe de campanha
  (`dmg ×1,15`), escavador `dmg+3`, aura do Líder +25%, knockback por lista
  de tipos em `damageEnemy`, massas de empurrão por tipo em vários lugares.
- Tempos de estado por tipo (strike/recover/stunned/charge/telegraph) e
  velocidades de investida (385–580 px/s) escritos em `updateEnemy`,
  `updateArchEnemy` e nas funções de chefe.
- Escalas de encontro fora da ficha: `hpMult` 2,4 do guardião, 1,15 da caça,
  1,5 do alvo de destruição; orçamento e chance de elite por nó/onda.

Nada disso está “errado” para o jogo atual, mas a Etapa 2 precisa de uma
camada de ficha que **leia** esses valores sem mudar comportamento (ver §6).

## 3. Habilidades, ataques e IA atuais

### 3.1 Ataques por tipo (todos telegrafados quando grandes)

- **Investida/carga com telegrafia e direção travada:** queixada, touro
  Bravo/mutante/Alfa, Titã, chefes charger/slam de campanha, arquétipo
  charger/tank. Bater na parede atordoa o chefe (janela de punição real).
- **Bote/dash curto:** cão, batedor, rastejante, zumbi veloz, arquétipo
  chaser/burrower (emergir telegrafado), rasante de flyer/carcara.
- **Pancada em área telegrafada:** brutamontes, robô/tanque alienígena,
  zumbi blindado/Colosso, Titã/Alfa de perto, arquétipo tank, chefes de
  campanha (r=132) — todos com recuperação exposta depois.
- **Projétil:** capanga, soldado/plasma alienígena, arquétipo shooter,
  leques do comandante (3→5), Imperador (5→7→9), Hidra (3→5), Arquiteto/
  Entidade (anel 6→8→10). Manter distância + orbitar é o padrão dos atiradores.
- **Invocação limitada:** tocador de berrante, arquétipo summoner, Titã,
  Imperador, chefes summoner de campanha, Carcará-Rei (revoada), alvo da
  caça. Sempre com teto/contador (`summonsLeft`, `guardsLeft`, teto de vivos).
- **Controle/área persistente:** rastro de fogo, explosão telegrafada
  (explosivo/zumbi/arquétipo exploder), aura do Líder e trait aura,
  blink do trait/chefe, escavador invulnerável enterrado, divisão do touro.
- **Ataque de arena do chefe de campanha:** círculo telegrafado de 0,95s
  sobre o jogador (+ segundo círculo sobre estrutura na fase ≥2), destrói/
  transforma cenário, dano `×1,15`, recarga 14→11→8,5s por fase, chefe fica
  atordoado 0,8s depois. É o embrião da “suprema”: tem preparação → execução →
  recuperação, mas é **igual para os 15 chefes** e não é exclusiva nem nomeada.
- **Suprema exclusiva por chefe:** não existe ainda. O mais perto: baforada/
  anel da Boitatá, chuva de penas do Carcará-Rei, cadeia de investidas do
  Alfa, leque do Imperador, divisão do Alfa, arena dos chefes de campanha.
- **Defensivas de inimigo:** só `armor`, invulnerabilidade enterrado/alto e
  knockback reduzido. Sem escudo, bloqueio, esquiva ou regeneração de inimigo.
- **Efeitos negativos do inimigo no jogador:** lentidão só da tempestade
  elétrica (evento) e do ambiente; inimigo não aplica status nomeado hoje.

### 3.2 Fases de chefe

- Prólogo/evento/campanha: fases a **66% e 33%** (`checkBossPhase`,
  `checkEventBossPhase`, comandante por `cmdPhase`), com banner, som,
  velocidade maior e habilidade nova/mais frequente. Touro Bravo é exceção:
  só enfurece <35%.
- Campanha: fase 2 destrói 2 estruturas e acelera o ataque de arena; fase 3
  velocidade ×1,14, invoca 2 inimigos do mapa e acelera de novo. Fórmula
  igual para os 15, variando só o arquétipo de ataque especial
  (recarga 7,2→5,8→4,6s).
- Não há troca de trilha por fase verificada como sistema de chefe (há música
  por clima/chefe no áudio geral), nem nome/título cinematográfico além do
  banner + barra com nome.

### 3.3 IA real no código

Estados da entidade: `spawn → chase → windup → strike → recover` (mais
`mode` de chefe: telegraph/charge/stunned/circle/dive/landed/feather/coil/
lunge/breath/under/emergeTele/arenaTele). Comportamentos existentes:
perseguir, cercar/orbitar (cão, carcará, flyer, atiradores), manter distância
(atiradores/invocadores), defender ponto (`holdX/holdY` dos guardas de
evento), atacar estrutura em defesa/escolta (40% miram a defesa), fugir do
jogador e chamar reforço (alvo da caça), invocar, reagir a parede
(desvio em `steerMove`), travar direção no fim do preparo (janela de esquiva).

Não existe: patrulha, emboscada como comportamento (só nó “Emboscada” com
orçamento maior), proteger aliado, recuar por HP baixo, fugir enfraquecido,
coordenação de grupo (token de ataque — hoje vários podem preparar ao mesmo
tempo; o limite é a recarga individual e os iframes do jogador de 0,65s),
avaliação de habilidade por contexto (recargas fixas), nem IA por distância
(todos os vivos atualizam todo quadro; o teto de 40 é quem protege o FPS).

## 4. Jogador, dano e TTK vs faixas da spec

### 4.1 Números do jogador

HP por personagem (`CHARACTERS`): Peão 130, Benzedeira 100, Caçador 105
(`BALANCE.player.hp = 120` é legado; vale o personagem + relíquias).
Armas (`WEAPONS`), dano base por golpe antes de combo:

| Arma | Dano | Combo | Recarga | Alcance | DPS sustentado* |
|---|---:|---|---:|---:|---:|
| Facão | 24 | ×1/×1/×1,6 | 0,34s | 78 | ~74 (Peão ×1,10 → ~80) |
| Laço | 23 | ×1/×1/×1,6 | 0,38s | 152 | ~64 (Peão → ~69) |
| Estilingue | 28 | ×1/×1/×1,45 | 0,46s | 430 | ~75 (perto ×1,25 → ~94; longe ×0,75 → ~56) |
| Enxada | 33 | ×1/×1/×1,65 | 0,58s | 94 | ~60 |

\* Premissa: contato perfeito, ciclo completo repetido, 3º golpe com recarga
×1,45 (regra do código), sem crítico (base 5% ×1,7), sem relíquias/evoluções/
upgrades (+12% dano por upgrade de arma, relíquias de dano, fusões) e sem
tempo de reposicionamento/esquiva. TTK real em partida é maior; serve para
comparar ordens de grandeza. Com build média de meio de run, o DPS realista
sobe bastante (relíquias + evolução + upgrade), o que compensa a escala de
HP dos mapas finais.

### 4.2 TTK calculado (Facão do Peão, contato perfeito, sem build)

| Alvo | HP efetivo | TTK | HP vs jogador (130) | Faixa da spec |
|---|---:|---:|---:|---|
| Cão do mato / comum típico | 36–60 | 0,3–0,7s | 0,28–0,46× | comum 0,5–1,2× → abaixo |
| Tank de campanha mapa 1 (`armor 0.8`) | 158 | ~2,3s | 1,2× | topo do comum / especializado |
| Brutamontes | 122 | ~1,5s | 0,94× | dentro do comum |
| Elite Blindado (brutamontes ×2,2) | 268 | ~3,0s | 2,1× | elite 2,5–4× → abaixo |
| “Guardião” de mapa 1 (tank ×2,4 ×1,6, armor) | ~607 | ~8,9s | 4,7× | mini-chefe 8–15× → bem abaixo |
| Comandante / Colosso | 350 / 400 (armor) | ~4,7s / ~5,4s | 2,7× / 3,1× | mini-chefe 8–15× → bem abaixo |
| Touro Bravo | 420 | ~5,0s | 3,2× | mini-chefe → abaixo |
| Carcará-Rei / Boitatá | 850 / 950 | ~10,6s / ~11,7s | 6,5× / 7,3× | chefe 20–35× → bem abaixo |
| Titã / Alfa / Imperador | 780 / 720 / 680 | ~10,9s / ~8,9s / ~9,4s | 6,0× / 5,5× / 5,2× | chefe → bem abaixo |
| Chefe campanha mapa 1 / mapa 15 | 815 / 2.425 | ~10,1s / ~30,0s | 6,3× / 18,7× | chefe 20–35× → abaixo, mapa 15 perto do piso |

Dano por golpe no jogador (HP 130, sem armadura/escudo): comum 7–17 =
5–13% (spec 8–15%); elite típico 10–20 = 8–15% (spec 15–25%); mini-chefe
16–24 = 12–18% (spec 20–30%); chefe 16–33 = 12–25% (spec 20–35%). Nos mapas
finais o dano comum escala ×1,63 (ex.: tank 17→28 = 22%), entrando na faixa
de elite — a progressão atual empurra o comum para cima em vez de criar
elites próprios. Nenhum golpe inevitável mata de uma vez: o maior dano
individual verificado é 33 (investida do chefe do mapa 15) = 25% do HP do
Peão, sempre telegrafado; iframes de 0,65s após dano evitam derretimento
instantâneo por horda.

Leitura honesta: o jogo atual é **horda com chefes curtos**, não duelo
prolongado. A spec pede o contrário nos chefes/elites. A transição segura é
subir HP/dano só das categorias novas (elites/mini-chefes exclusivos) e das
supremas, medindo TTK real com build, em vez de inflar os 45 comuns atuais.

## 5. HUD, recompensas e tetos

### 5.1 HUD de combate atual

- Comum/especializado/elite: barra fina sobre a cabeça **só depois de tomar
  dano** (`hpBar`, some com HP cheio) — já alinhado com a spec. Elite tem
  marca visual (`drawEliteMark`), nome flutuante ao surgir e seta nomeada
  fora da tela; **não** tem nome+barra compacta persistente.
- Chefe de capítulo/campanha: barra superior central (`#bossWrap`) com nome
  em maiúsculas, sem título, sem indicador de fase. Mini-chefe de evento
  (comandante/Titã/Alfa/Imperador) reusa a mesma barra via
  `updateEventAlert`. “Guardião” de mapa não tem barra própria (só banner +
  barra sobre a cabeça + seta de alvo).
- Fora da tela: setas agrupadas por setor (máx. 8) para comuns, nomeadas
  para elite/chefe/evento/berrante. Evento tem notificação no canto com
  objetivo/tempo/progresso/recompensa. Objetivo da missão sempre no topo.
- Falta para a spec: barra cinematográfica inferior, título do chefe,
  indicador de fase, nome+barra compacta de elite, barra destacada de
  mini-chefe de mapa (não existe o arquétipo ainda).

### 5.2 Recompensas atuais por categoria

- Comum/especializado: chance 72% de moedas (1–3 conforme `coins`) e 13% de
  cura de 18. Sem material/recurso próprio.
- Elite (modificador): moedas `coins ×4` garantidas em pickups + cura
  garantida. Sem relíquia/equipamento direto (relíquia vem do nó).
- Nó: moedas por `MISSION_DEFS.reward` × orçamento do capítulo ×
  modificadores, cura de respiro 20, Poeira (`META_EARN`: nó 2, mini-chefe
  6, chefe 10, opcional 2) e escolha de relíquia nos nós marcados.
- Chefe de campanha: `reward` 55+6·mapa moedas via nó + Poeira de chefe +
  desbloqueio do próximo mapa + Poeira de conclusão (primeira vez 8+2·mapa).
  Sem recompensa exclusiva por chefe (arma/relíquia nomeada/conquista por
  chefe de campanha não verificadas; há conquistas de campanha 1/8/15).
- Evento: moedas/cura/Poeira por `DYNAMIC_EVENTS.reward` (+ bônus de chefe
  de evento em `EXPANSION_BOSSES`), missões secundárias/secretas pagam
  moedas/Poeira/cura/relíquia. Comandante/Colosso não têm recompensa própria
  além da do evento.
- Não existem materiais, equipamentos dropáveis nem moeda de aprimoramento
  de inimigo; armas só evoluem por escolha de relíquia/upgrade de run.

### 5.3 Tetos e performance existentes

- `HORDE.maxAlive = 40` inimigos simultâneos; excedente espera em `G.queue`
  com cadência por pacote. Evento: máx. 8 inimigos de evento vivos
  (`EVENT_DIRECTOR_RULES.maxAliveEventEnemies`), 1 evento maior por nó,
  touros máx. 8, invocações com contador e teto de vivos.
- Pooling: `enemyPool`, `particlePool`, `floaterPool`; partículas com teto
  por qualidade (420/300/200) e redução com >40 inimigos; floaters máx. 28.
- Qualidade adaptativa em 3 tiers (DPR, partículas, sombras/efeitos),
  seletor manual persistido, cache de chão, grade espacial, culling de
  desenho, HUD escrevendo no DOM só quando muda.
- Sem teto explícito verificado para projéteis inimigos nem para zonas;
  na prática são limitados pelas recargas. Sem atualização de IA por
  distância: todo inimigo vivo roda `updateEnemy` todo quadro — com 40
  vivos e funções por tipo, é o custo a vigiar ao adicionar habilidades.

## 6. Riscos e plano de integração gradual (Etapas 2–10)

### 6.1 Riscos principais

1. **Quebrar balanceamento aprovado:** subir HP/dano para a faixa da spec de
   uma vez alonga runs e invalida testes humanos já feitos. Mitigação:
   Etapa 2 sem mudar número nenhum (só ficha/espelho); números novos só nos
   arquétipos novos e nas supremas, com TTK medido.
2. **Monólito e funções por tipo:** `updateEnemy`/`updateArchEnemy`/
   `updateCampaignBoss` concentram comportamento; adicionar 75 arquétipos
   como `if (type === ...)` inviabiliza manutenção. Mitigação: habilidade em
   dados executada por motor genérico (Etapa 3) antes do conteúdo em massa
   (Etapa 5).
3. **Save:** save guarda progresso/desbloqueios/run (nó, build, capítulo),
   não fichas de inimigo — risco baixo se IDs atuais não mudarem. IDs novos
   devem ser aditivos; nunca renomear `camp<mapa>_e<slot>` nem `bossKind`.
4. **HUD mobile:** barra inferior cinematográfica compete com joystick/
   botões; nome+barra de elite pode poluir com vários elites. Mitigação:
   Etapa 9 por último, com captura 390×844/844×390/desktop e teto de barras.
5. **Performance Android:** mais habilidades = mais projéteis/zonas/IA.
   Mitigação: manter teto 40, token de ataque, IA por distância e tetos de
   projétil/zona antes de liberar conteúdo novo em quantidade.
6. **Conteúdo fictício:** registrar arquétipo sem spawn/moveset (como os 3
   `playable: false` atuais) viola a regra do projeto. Cada arquétipo novo
   só conta quando spawna, luta, morre, paga recompensa e tem teste.

### 6.2 Plano por etapa (esforço relativo, reaproveitamento)

| Etapa | Entrega mínima segura | Reaproveita | Esforço |
|---|---|---|---|
| 2 Atributos | Ficha centralizada `ENEMY_DEFS` gerada das tabelas atuais + campos novos com padrão neutro (categoria, bioma, defesas=armor atual, resistências=1, crítico=0, poise/interrupção = regra atual); teste de equivalência provando mesmos HP/dano/TTK | `ENEMIES/ARCH_DEFS/BOSSES/ELITES`, `spawnEnemy`, `damageEnemy` | Médio |
| 3 Habilidades | Motor de habilidade em dados (nome, telegrafia, dano, alcance, área, carga, recarga, duração, interrupção, som/VFX por chave) cobrindo os padrões atuais: investida, pancada, projétil/leque, invocação, explosão, aura, blink, escavar | telegrafias, projéteis, zonas, explosões, banners existentes | Alto |
| 4 IA | Perfis em dados (perseguir/cercar/manter distância/defender/fugir/invocar) + token de ataque em grupo + IA por distância; sem mudar números | `steerMove`, orbit, hold, alvo da caça, teto 40 | Médio-alto |
| 5 Inimigos dos mapas | Por mapa: +2 comuns, +2 elites exclusivos (nome/forma/moveset/recompensa), em lotes de 3–5 mapas com teste de spawn/TTK; elites entram em nó de elite/caça/guardião | registro de campanha, arquétipos, formas, traços, pesos | Alto (conteúdo) |
| 6 Mini-chefes/chefes | 15 mini-chefes próprios (barra/nome/moveset/fase) substituindo o “Guardião” genérico; chefes ganham ficha individual e título | barra de chefe, fases 66/33, arena destrutível, desbloqueio | Alto (conteúdo) |
| 7 Supremas | 1 suprema exclusiva por chefe de mapa (preparação→execução→recuperação), reusando ataque de arena como base técnica | `arenaTele/bossArenaAttack`, zonas, destruição 4 estados | Médio-alto |
| 8 Recompensas | Recompensa por categoria em dados (elite/mini-chefe/chefe com item nomeado útil: relíquia garantida, Poeira, cura, desbloqueio), sem material novo sem uso | pickups, relíquias, Poeira, conquistas | Médio |
| 9 HUD | Elite nome+barra compacta (com teto), mini-chefe barra destacada, chefe barra inferior + título + fase; validar mobile/paisagem/desktop | `#bossWrap`, `hpBar`, setas, notificação de evento | Médio |
| 10 Testes/balanceamento | Tabela interna de TTK/dano por categoria, simulação de encontro e chefe por mapa, ajuste fino com teste humano; só aqui aproximar faixas da spec | debug, simulações headless, `TWEAK` | Médio, contínuo |

Ordem recomendada dentro do plano: 2 → 3 → 4 antes de conteúdo em massa;
5 e 6 em lotes por mapa (ex.: mapas 1–3 primeiro, validar, depois o resto);
7 junto do lote de chefes correspondente; 8 com o primeiro lote de elites;
9 depois que mini-chefe existir; 10 fechando cada lote.

### 6.3 Recomendação imediata para a Etapa 2

Fazer a Etapa 2 como **espelho sem mudança de comportamento**: criar a ficha
centralizada a partir das tabelas atuais, declarar categoria/bioma de cada
arquétipo existente, mapear `armor` para defesa física inicial, deixar
defesa especial/resistências/fraquezas/crítico/poise em valores neutros
documentados, e provar equivalência (mesmos HP/dano/velocidade/TTK e mesmos
spawns) em teste headless. Não subir HP/dano para a faixa da spec nesta
etapa. Isso destrava habilidades/IA em dados sem arriscar save, controles,
HUD ou o balanceamento que o Jefferson já testou.

## 7. O que não foi verificado nesta etapa

- Nenhuma partida executada: TTK é cálculo de contato perfeito sem build;
  TTK real com esquiva/reposicionamento/build não foi medido.
- FPS/performance em aparelho real e com 40 inimigos não foram remedidos;
  tetos citados são os do código e de relatórios anteriores em `docs/`.
- Áudio por chefe/fase não foi ouvido; só a existência de chamadas de som.
- Sprites/animações de cada um dos 45/15 não foram conferidos visualmente
  um a um; forma/traço/cor constam dos dados e do despacho de desenho.
- Recompensa exclusiva por chefe de campanha além de moedas/Poeira/
  desbloqueio não foi encontrada no código; se existir via conquista
  genérica de campanha, está registrada como tal na §5.2.
- Multiplayer não existe no código auditado; escala por nº de jogadores da
  spec fica sem objeto até decisão futura.
