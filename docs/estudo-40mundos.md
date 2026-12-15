# Estudo 40 Mundos (TCC UnB 2019) — aproveitáveis aplicados

Fonte: TCC “40 Mundos” (Pedro de Almeida Marques, UnB, 2019) — game design
de roguelike de exploração, método Jesse Schell + MDA. Aproveitamos só o
**método**; arte, nomes e mecânicas são originais do Fronteira Vermelha.
Análise prévia em `fronteira-vermelha-studio/estudo-tcc-40mundos.md`.
Valores novos são hipóteses de balanceamento para o teste do Jefferson —
nenhum valor base aprovado foi alterado.

## O que já tínhamos (validado pelo estudo)

Ciclo derrota → aprendizado → nova run; incrementos modulares que combinam
(relíquias/famílias/fusões); salas com regras legíveis (nós); minimapa com
legenda; HUD só com recursos que mudam; tela de fim que chama para tentar
de novo.

## 1) Consumíveis de uso único com decisão

Mochila de 4 itens (`CONSUMABLES`), teto de carga por item, usar consome.
Começa com 1 bomba. Uso: toque no slot do HUD, `Q` usa / `R` troca no
teclado, `L3` usa / `R3` troca no Xbox. Vale em nós, EXPLORAR e 2.5D.

| Item | Efeito | Teto | Firmino |
|---|---|---|---|
| ✸ Bomba de Pólvora | Explosão telegrafada (0,9s, raio 118, 85 nos bichos, chefe ×0,6, 14 em você se ficar). Derruba bloqueador e abre a passagem secreta da exploração — ou vira arma. | 3 | 55 |
| ✚ Garrafa de Benzimento | Cura forte na hora (+75). Nega o uso com vida cheia. | 3 | 50 |
| ♨ Pimenta do Mato | 12s: +35% dano, +18% velocidade, golpes 15% mais rápidos. | 3 | 45 |
| ☁ Véu de Poeira | 2,2s invulnerável. | 2 | 45 |

Obtenção: baús da exploração (1 consumível determinístico por baú; mochila
cheia vira +15 moedas), banca/caravana do Firmino (2 por banca, estoque 1,
preço real, desconto de compadre vale) e drop raro (elite 30%, comum 1,2%;
mochila cheia vira +12 moedas). Mochila persiste no snapshot da run e no
save de exploração de cada mapa (campos aditivos, save continua v1).

## 2) Geração com respiro

Regras em dados (`GEN_RULES`), reparo determinístico em `makeChapterMap`
(só adiciona aresta; Desafio do Dia continua igual para todos):

- Nó pesado (elite/mini-chefe/chefe) nunca aponta só para outro pesado
  havendo respiro (descanso/Firmino/evento) na camada seguinte; até a
  camada 3 toda rota alcança um respiro. Exceção declarada: mini-chefe →
  chefe é o par de clímax (entre eles há relíquia + cura do nó vencido).
  O capítulo 2 trocou elite de camada para não colar no mini-chefe.
- Chefe só na camada 7+ (distância mínima, 8 camadas por capítulo).
- Teto de recompensa: 340 moedas base por capítulo (×`budgetMult` na
  campanha) e 780 por run de 2 capítulos, aplicado a prêmio de nó,
  objetivo opcional, evento de escolha e evento dinâmico
  (`cappedRewardCoins` + `rewardLedger` no snapshot).
- Exploração (`EXPLORE_GEN_RULES`): teto de 16 registros acordados e 10
  em aggro simultâneo por proximidade (chefe/mini-chefe/elite/rara e dano
  sempre agarram) — regiões cheias vizinhas não pilham. Densidade
  canônica por região: home 14, side 13, mini 10, elite 12, boss 7.
  Teto de 500 moedas de baú/chefe/rara por sessão de exploração.

## 3) Relíquias extremas “maldição”

Raras (peso 1,1, preço 140 no Firmino), opcionais (banir/pular valem),
só aparecem da camada 2 do nó / onda 3 em diante (exploração: sempre).
Combinam com família e conjunto normalmente. Conquista “Pacto assinado”.

- ☠ **Pacto do Redemoinho** (Vento): dano ÷2, ataque ×3.
- ☠ **Marreta do Juízo** (Ferro): dano ×2,5, −38% velocidade, +45% recarga.
- ☠ **Coração de Vidro** (Poeira): vida máxima ÷2, +45% crítico, crítico ×2,3.

## 4) Selo de origem do bioma

Toda relíquia carrega o ⟡ selo de onde caiu: nome/cor do bioma no cartão
de escolha, na banca e no resumo da build (pausa/fim), com efeito menor
real uma vez por bioma distinto na build (fundidas mantêm os dois selos).
Ex.: Praça e Estrada +5% moedas; Mata e Rio regenera; Vale Vulcânico
queimadura +2/s; Cordilheira/Arquipélago esquiva mais rápida. Origem é
gravada ao pegar (`build.origins`, aditivo no snapshot).

## 5) Narrativa indireta

Trívia curta original de cada personagem no cartão da tela de build e no
Guia do Viajante — lore sem textão.

## Não aproveitado

Unity/low-poly/shader 3D (stack Canvas 2D preservada), shooter de nave,
ficção científica literal e permadeath total sem meta.

## Verificação

Suíte headless (Playwright, 390×844): 37/37 — geração auditada em
7 capítulos × 60 sementes sem violação, chefe na camada 7+, Desafio
determinístico, teto de recompensa cortando excesso, consumíveis em nó /
exploração / 2.5D (bomba abrindo a passagem secreta), compra no Firmino,
maldições e selos com efeito real, trívia, save antigo importando limpo,
continuar run restaurando mochila/selos e regressão de combate.
Capturas em `fronteira-vermelha-studio/estudo-capturas/`.
