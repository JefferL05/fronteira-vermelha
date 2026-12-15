# Armas temporárias de horda — 10 segundos

Pedido do Jefferson (2026-12-14): quando a horda de inimigos aumentar,
armas aleatórias aparecem no mapa — laser, choque, lança-granada e
explosão total — e ficam só **10 segundos** na mão, para diminuir a
horda que vem. Implementado como sistema de partida, não como arma
permanente da build.

## Como funciona

- Um **diretor de pressão** (`TEMP_RULES` / `tempPressure()` no
  `index.html`) mede a horda a cada 0,25s:
  - **Nós/ondas:** dispara com 8+ inimigos vivos, ou 12+ somando a
    fila, ou placar de pressão ≥ 11 (vivos + fila×0,55 + elites +
    chefes + entradas especiais + evento dinâmico ativo). Com placar
    ≥ 18 ou 16+ vivos, pode surgir uma **segunda** arma (45% de
    chance).
  - **EXPLORAR / EXPLORAR 2.5D:** dispara com 6+ inimigos em fúria
    (aggro) ou placar ≥ 7,5; segunda arma com 9+ em fúria.
- Tetos para não banalizar: recarga de **42s** entre surgimentos,
  no máximo **2 armas no chão** e **2 surgimentos por contexto**
  (nó+onda, onda legada ou região da exploração). Não dispara em
  intermissão, com o jogador morto, fora de combate ou enquanto uma
  arma temporária já está equipada.
- A arma surge em ponto **válido e alcançável** (sem colisão,
  conferido com busca de caminho local, respeitando altura no 2.5D),
  a 190–540px do jogador, longe de fogo/perigos quando possível, com
  **feixe de luz, ícone, nome e seta na borda** se estiver fora da
  tela. Fica 18s no chão esperando (pisca nos últimos 4s).
- **Pegar é passar por cima.** Equipa na hora por **exatos 10
  segundos** de jogo: HUD no alto mostra nome, contagem regressiva
  com uma casa decimal e barra; o botão de ataque muda o rótulo
  (LASER / CHOQUE / GRANADA / TOTAL). Ao acabar, a arma da build
  volta sozinha, com aviso. Pegar outra no meio troca e reinicia
  os 10s.
- O relógio **pausa** junto com o jogo (pausa, mapa, relíquia,
  comerciante e diálogo não consomem os 10s).
- **Não salva**: a arma temporária não entra no save da run nem na
  mochila da exploração; fechar e voltar devolve a arma da build.
- No **Desafio por semente**, o sorteio usa o RNG semeado da run
  (`gameRandom()`), então a sequência continua determinística.

## As quatro armas

| Arma | Peso | Comportamento |
| --- | ---: | --- |
| ⌁ **Laser do Farol** | 34% | Feixe contínuo perfurante na mira enquanto o ataque está segurado; 118 de dano/s, alcance 560, cortado por parede/obstáculo. Chefe recebe 55%, elite 80%. |
| ⚡ **Choque do Cercado** | 30% | Arco que salta entre até 6 inimigos próximos (dano 56 caindo por salto), atordoa 0,55s; chefe só fica lento. Recarga 0,62s. |
| ✸ **Lança-granada do Mascate** | 32% | Projétil em arco com círculo telegrafado; explosão de raio 136 e dano 96. Quem ficar no círculo apanha — inclusive você (10). Recarga 0,78s. |
| ☀ **Explosão Total da Fronteira** | **4%** | Raríssima: só **3 tiros** em 10s, explosão enorme de raio 312 e dano 248 que limpa a tela próxima, sem machucar o jogador. Tremida respeita o toggle de efeitos reduzidos. |

Nomes originais de fronteira; arte (ícones pixel art, feixe, arcos,
círculos) e som são gerados por código, sem assets novos.

## Interação com a build

- Mesmo botão de ataque segurado nos três controles (toque,
  `J`/Espaço, Xbox `X`/`RT`) e mesma **mira assistida** do
  estilingue (cone, alvo grudado, correção limitada; analógico
  direito manda na direção quando inclinado).
- **Combo continua**: choque/granada/total avançam o combo e usam o
  multiplicador do passo (incluindo o 3º golpe); o laser avança em
  pulsos de 0,45s enquanto segurado. Bônus pós-esquiva é consumido
  pelo próximo disparo/pulso; Vento 4/4 dispara no 3º passo.
- **Relíquias/maldições**: o dano temporário escala com o dano da
  build (`p.dmg/24`, limitado entre 0,75× e 1,65×) — maldição de
  dano pela metade ainda deixa a arma útil, e a de dano ×2,5 não
  explode o número. Alcance soma `rangeAdd`; recarga multiplica por
  `atkCdMult` (piso de 0,3s). Crítico e queimadura valem nos tiros
  discretos; o feixe do laser não sorteia crítico por tick nem gera
  hit-stop/tremida/som de impacto a cada tick. Evoluções específicas
  da arma da build não mudam o comportamento temporário.
- Mochila, habilidade, escudo e velocidade de movimento não mudam.

## Debug e testes

Painel de debug (`?debug`): botões para forçar cada arma equipada,
soltar uma no mapa e forçar o gatilho de horda; a linha de
estatísticas mostra arma temporária, pressão e recarga do diretor.
Hooks em `window.__game`: `tempWeaponsData`, `tempRulesData`,
`tempWeapon` (snapshot), `forceTempWeapon(id, equip)`,
`dropTempWeapon(id)`, `triggerTempHorde()`, `clearTempWeapons()`,
`tempPressure()` e `rollTempWeapon(n)` (amostragem de raridade).

Testes headless (Chromium, 390×844, áudio mudo — o headless trava
com muitos nós de áudio): **21/21**, cobrindo gatilho natural na
onda 5, spawn válido/alcançável, pegar andando por cima, HUD com
contagem, retorno automático após 10s, laser perfurando e matando,
choque saltando/atordoando, granada explodindo em área, Explosão
Total com 3 tiros sem machucar o jogador, raridade amostrada em
20.000 sorteios (≈4%), regressão de relíquia/combo/mochila, save
sem a arma temporária, exploração e 2.5D pegando e atirando, e
stress com 80 inimigos + laser (≈10ms por passo de update no
headless). Capturas 390×844 conferidas: drop com indicador, laser,
granada telegrafada, Explosão Total e 2.5D.

Correção de regressão no caminho: `startWave()` referenciava uma
variável `ch` inexistente e quebrava a onda legada/debug; agora usa
o capítulo atual com guarda.

## Hipóteses de balanceamento (validar no aparelho)

Limiares de pressão, recarga de 42s, pesos (34/30/32/4), dano e
alcance de cada arma e o teto de escala com a build são hipóteses
para calibrar jogando — principalmente: frequência na campanha
(nós), se 10s basta para virar a horda e se a Explosão Total
aparece raramente o bastante para continuar especial.
