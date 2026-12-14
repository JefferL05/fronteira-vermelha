# Fronteira Vermelha — Ecossistema de inimigos e chefes (Etapas 2–10)

Data: 2026-12-14. Spec: `inimigos-chefes-ecossistema.md` (studio).
Auditoria prévia: `docs/inimigos-etapa1-auditoria.md`.
Ordem do Jefferson: "Aplica tudo que foi solicitado" — Etapas 2→10 em
sequência, preservando jogo, save, controles, HUD e sprites aprovados.
**Não publicado** (site/link/main intactos): prévia + esta sincronização
para commit na branch.

## Contagem final provada por assert de tabela

`ecoCountCheck()` no código: por mapa 5 comuns + 2 elites exclusivos +
1 mini-chefe + 1 chefe = 9; × 15 mapas = **135** (75/30/15/15).
Novos: 75 arquétipos (2 comuns + 2 elites + 1 mini-chefe por mapa),
ids aditivos `camp<mapa>_e3/e4`, `camp<mapa>_x0/x1`, `camp<mapa>_m0`
(save antigo não quebra; nenhum id existente renomeado).

## O que entrou por etapa

- **Etapa 2 — Ficha centralizada** (`ENEMY_DEFS`, 163 fichas: todos os
  inimigos + chefes). Campos: categoria, bioma, nível, HP, dano
  físico/especial + elemento, defesa física/especial, velocidade de
  movimento e de ataque, alcance, resistência a efeitos, precisão, IA,
  crítico, recuperação, poise, resistências/fraquezas, habilidades,
  recompensas. Espelha os números vivos sem mudar comportamento
  (equivalência HP/velocidade/alcance provada em teste, 145/145).
  Balanceamento centralizado em `ECO_BALANCE`.
- **Etapa 3 — Habilidades em dados** (`ECO_ABILITIES`, 20 habilidades
  ofensivas/defensivas/controle): nome, animação, VFX, som, dano,
  alcance, área, carga telegrafada, recarga, duração, condição de uso,
  interrompível ou não. Motor genérico `ecoAbilityTick`:
  preparação → execução → recuperação (núcleo exposto, +50% de dano).
  Nenhuma infinita; tetos de entidades existentes valem.
- **Etapa 4 — IA**: token de ataque (máx. 3 preparos simultâneos de
  comuns; os demais cercam), cercar por ângulo próprio, proteger aliado
  ferido (shieldbearer/mender), recuar/fugir enfraquecido
  (especializados), emboscada (trait `ambush`, escondido até 285px),
  defender território (elite/mini-chefe volta ao posto), reagir
  (duelista/elite esquiva lateral ao apanhar), IA por distância
  (>950px atualiza em passos de 0,12s). Patrulha livre não entrou:
  os encontros são por nó/arena; território + emboscada cobrem o papel.
- **Etapa 5 — 75 arquétipos novos** originais por bioma (nome, forma,
  comportamento e habilidades próprios; sem recolor). 10 comportamentos
  novos além dos 8 atuais (18 no total): stalker, spitter,
  shieldbearer, mender, trapper, duelist, sniper, swarmer, caster,
  leaper. Sprites por código (formas existentes + marcas de categoria:
  estrela/nome/barra do elite, coroa do mini-chefe, escudo frontal,
  núcleo exposto). Encontros: 5 comuns nos pesos do mapa; elites no nó
  de elite (os 2), como alvo de caça, escolta do mini-chefe, orçamento
  alto (≥15, 55%) e suprema do Núcleo Fabricador.
- **Etapa 6 — Mini-chefes e chefes**: 15 mini-chefes próprios substituem
  o "Guardião" genérico nos mapas (barra destacada, nome + título,
  arena de estruturas destrutíveis, 2 habilidades, fases 60/30 com
  aceleração/fúria/reforço). Chefes ganham título, limiares de fase
  próprios (não mais 66/33 igual: variam 0,65–0,74 / 0,30–0,40) e
  identidade de combate por arquétipo + suprema.
- **Etapa 7 — Supremas**: 1 exclusiva por chefe principal (15), com
  preparação telegrafada (banner + marcas no chão) → execução →
  recuperação vulnerável (+50%). Padrões: chuva de zonas, anel que
  puxa, anéis sísmicos, espiral de projéteis, leques em ondas, cadeia
  de investidas, invocação de elite, teleporte em anel, raízes +
  reforço, anel que encolhe. Destruição de cenário integrada
  (`damageObstaclesInRadius` + hazard persistente). Dano limitado a
  32% da vida máxima do jogador: perigosa, nunca one-shot injusto.
- **Etapa 8 — Recompensas úteis**: elite exclusivo = 14 moedas + cura +
  1 Poeira; mini-chefe = 30 moedas + cura maior + 2 Poeira (além da
  recompensa/relíquia do nó); chefe mantém moedas/Poeira/desbloqueio.
  3 conquistas novas (elite exclusivo, mini-chefe, suprema). Nenhum
  material fictício: só moedas, cura, Poeira, relíquia e conquista,
  que já têm uso real.
- **Etapa 9 — HUD**: comum com barra só ao apanhar (já existia); elite
  com nome + barra compacta permanente no mundo; mini-chefe com barra
  destacada; chefe com barra cinematográfica **inferior** (acima dos
  controles, centro livre), nome + título + indicador de fase (●●○).
  Paisagem baixa esconde o título e sobe menos a barra.
- **Etapa 10 — Testes/balanceamento**: tabela interna
  `ecoBalanceTable()` (15 mapas × 4 categorias), suíte headless
  (480 asserts) + regressão (64): contagem 135, equivalência de ficha,
  spawn/luta de todos os 75 novos, faixas da spec, fraqueza elemental,
  morte/recompensa de elite e mini-chefe, fases, suprema dos 15 chefes
  executando até a recuperação, token de ataque (3 preparos máx. com
  12 comuns), orçamento alto trazendo elite, prólogo/eventos/chefes
  antigos simulados, save export/import roundtrip. Performance:
  40 inimigos × 600 quadros ≈ 0,87s de CPU headless (sem desenho).
  Debug ganhou botões: 5 comuns / elites / mini-chefe / suprema do mapa.

## Balanceamento (TTK teórico, Facão do Peão ~80 DPS, contato perfeito)

| Mapa | Categoria | HP médio | HP ×jogador | TTK | Dano/golpe |
|---:|---|---:|---:|---:|---:|
| 1 | comum | 58 | 0,45x | 0,7s | 11 (8%) |
| 1 | elite | 340 | 2,62x | 4,3s | 20 (15%) |
| 1 | mini-chefe | 1080 | 8,31x | 13,5s | 26 (20%) |
| 1 | chefe | 815 | 6,27x | 10,2s | 18 (14%) |
| 5 | elite | 388 | 2,98x | 4,8s | 22 (17%) |
| 5 | mini-chefe | 1274 | 9,8x | 15,9s | 28 (22%) |
| 10 | elite | 447 | 3,44x | 5,6s | 24 (18%) |
| 10 | mini-chefe | 1517 | 11,67x | 19s | 31 (24%) |
| 15 | comum | 237 | 1,82x | 3s | 13 (10%) |
| 15 | elite | 507 | 3,9x | 6,3s | 26 (20%) |
| 15 | mini-chefe | 1760 | 13,54x | 22s | 33 (25%) |
| 15 | chefe | 2425 | 18,65x | 30,3s | 29 (22%) |

Categorias novas nascem nas faixas da spec em toda a campanha
(elite 2,62–3,9x e 15–20%; mini-chefe 8,31–13,54x e 20–25%).
Comuns e chefes existentes **não foram inflados à força** (ritmo de
horda preservado, como decidido na Etapa 1): comum segue abaixo da
faixa no mapa 1 e acima no 15 pela escala de capítulo já existente;
chefe segue abaixo de 20–35x. Escala por mapa das categorias novas é suave de propósito para
permanecer na faixa em relação ao HP base (130); com build, o TTK
real cai — hipótese a calibrar no teste humano.

## Resistências, fraquezas e ponto fraco

Elemento do golpe do jogador = família dominante das relíquias
(vento/fogo/ferro/poeira/benzimento; queimadura = fogo). Fraqueza
×1,35 e resistência ×0,65 com texto flutuante legível ("Fraqueza:
Fogo!" / "Resistiu a Poeira"). Cada bioma tem elemento, fraqueza e
resistência próprios. Escudo frontal bloqueia (×0,25 de frente;
flanquear resolve). Núcleo exposto na recuperação de
elite/mini-chefe/chefe: +50%. Poise: elite/mini-chefe só interrompe
preparo quando a postura quebra (texto na tela). Resistência a efeitos
reduz duração de queimadura. Crítico do inimigo pela ficha (2–8%).

## Limites honestos

- TTK é cálculo de contato perfeito sem build; TTK real com esquiva,
  reposicionamento e build não foi medido em partida humana.
- Performance medida headless sem desenho; FPS em aparelho real e
  capturas de elite/mini-chefe/suprema dependem da prévia/auditoria e
  do teste do Jefferson no celular (debug força os três).
- Controle Xbox: código intocado; teste com controle físico segue
  pendente (só simulado, como antes).
- Trilha sonora própria por chefe/fase não entrou: sons por código
  (telegrafia, suprema, rugidos) reusam o sistema de áudio atual.
- Dano por região (cabeça/membros) não entrou: o ponto fraco é o
  núcleo exposto na recuperação + flanqueio do escudo, que a mira
  atual suporta sem quebrar.
- Multiplayer não existe: escala por nº de jogadores sem objeto.
- Especializados (categoria 2) são papéis declarados na ficha dentro
  dos comuns, como na auditoria — não contam separado nos 135.
