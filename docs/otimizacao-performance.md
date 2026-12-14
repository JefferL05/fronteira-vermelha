# Otimização de performance (2026-12-13)

Jefferson pediu "faz uma otimização" na branch `evolucao-visual`
(main intacta). **Sem mudar visual percebido, gameplay, valores ou
save** — o único campo novo no save é `settings.quality` (aditivo,
save v1, padrão `"auto"`; save antigo entra como Automática).

## Método de medição (antes/depois, mesmo harness)

Chromium headless (raster de software, sem GPU), viewport 390×844,
DPR 2 (canvas 780×1688). Cada cenário: aquecimento de 150 quadros +
300 quadros medidos chamando `update(1/60)` e `draw()` separados,
jogador imortal andando em círculo e atacando, inimigos curados a
cada 30 quadros para o cenário não esvaziar. 3 repetições, mediana.
"Total" = update + draw + flush da rasterização (`getImageData`
1×1), que no raster de software domina o número — no celular com GPU
o custo absoluto é bem menor, mas a comparação relativa vale.
Cenários: 40 inimigos de dia, 40 à noite com luzes, portal
dimensional + 24 zumbis/robôs, chefe Boitatá no rio (entardecer).

| Cenário | update ms (média/p95) antes → depois | draw ms (média/p95) antes → depois | total c/ flush ms (média/p95) antes → depois |
|---|---|---|---|
| 40 inimigos, dia | 5,75/15,6 → 5,90/14,6 | 2,85/4,1 → 2,65/3,8 (−7%) | 48,5/62,0 → 39,4/52,7 (**−19%/−15%**) |
| 40 inimigos, noite | 5,32/13,9 → 5,05/12,3 (−5%) | 2,95/4,1 → 2,62/3,8 (−11%) | 48,1/62,7 → 41,4/52,6 (**−14%/−16%**) |
| Portal + zumbis | 3,09/6,8 → 2,93/6,7 (−5%) | 2,38/3,3 → 1,91/3,0 (−20%) | 40,2/48,7 → 30,4/38,1 (**−24%/−22%**) |
| Boitatá no rio | 2,09/5,1 → 2,02/5,1 (−3%) | 1,29/2,0 → 1,09/1,7 (−16%) | 41,6/48,2 → 34,0/42,4 (**−18%/−12%**) |

Notas honestas: o update do cenário de dia ficou dentro do ruído
(+3% na média, com mais inimigos vivos no depois: 29 contra 26; à
noite 32 contra 24). O ganho maior está no desenho/raster: menos
passes de tela cheia. Chamadas de canvas por quadro (noite, 40
inimigos): `fillRect` 1456 → 1151, `save/restore` 124 → 83,
gradientes criados por quadro 1 → 0. Heap em 300 quadros sem GC
forçado no fim ficou na mesma ordem (pools/caches retêm de propósito;
o que caiu foi alocação por quadro, não memória residente).

Perfil que guiou os cortes (noite, 40 inimigos): o draw era dominado
por overdraw de tela cheia (fundo distante desenhado e depois 100%
coberto pelo chão em cache, vinheta + banho de cor como 2 passes,
tufos fora do mundo sob o cache), sprites aditivos de luz/partículas
e desenho vetorial dos inimigos; o update, pelo pixelfx (ambiente
atualizando a 60fps para renderizar a 10–12fps) e por alocações no
caminho quente.

## O que foi cortado

### Overdraw / canvas
- **Fundo distante pulado** quando o chão em cache cobre a tela
  inteira (gameplay normal: câmera dentro do mundo). Era gradiente de
  céu + 2 camadas de silhueta + cidadezinha desenhados para serem
  totalmente cobertos. No menu (câmera deslocada) ele continua
  aparecendo, com gradiente do céu em cache e retângulos da serra sem
  estender até o rodapé (a faixa base já pintava a mesma cor).
- **Tufos fora do mundo** só desenhados quando aparecem (antes ~100
  células com `seeded()`/sin por quadro, sempre sob o cache).
- **Vinheta + banho de cor do capítulo** pré-renderizados num canvas
  em cache (1 blend de tela cheia em vez de gradiente + sólido).
- **Gradientes em cache**: céu, god rays (1 gradiente + translate +
  globalAlpha, mesmos pixels), vida baixa (pulso via globalAlpha),
  halo do apagão (centro quantizado a 16px). Zero gradiente criado
  por quadro no caminho quente; `shadowBlur` já não era usado.
- **Culling**: partículas e textos flutuantes fora da tela não são
  mais desenhados (entidades/props/luzes já tinham culling).
- `save/restore` removidos onde não protegiam nada (outline de
  entidade, smears com um save só).

### Alocações por quadro (pooling/reuso)
- `sceneProps()` virou tabela constante (antes array + 13 objetos
  novos, 3× por quadro).
- `sceneLightSources()`: pool de objetos, fontes fixas
  (postes/barracas/mata) pré-computadas por preset/obstáculos,
  culling e ordenação no lugar com distância ao quadrado (antes
  array+objetos+`filter`+`sort` com `hypot`+`slice` por quadro).
- Sombras projetadas: casters em pool, sem `slice`/objetos, escolha
  da luz com distância ao quadrado.
- Grade espacial com chave numérica (antes string `"cx,cy"` por
  inimigo e por célula consultada).
- Closure de cor de flash (`var C = function...`, 20 funções de
  desenho) virou helper compartilhado `C(cor)` + `FLASH_ENT`.
- `forEach`+closure trocados por `for` no caminho quente (draw,
  luzes, partículas de cenário, inimigos, pixelfx); comparadores de
  sort nomeados; fonte dos textos flutuantes em cache por tamanho;
  `fxComposite` sem alocar `Uint32Array` por chamada.

### Lógica
- **Grama**: empurrão dos inimigos via grade espacial (antes tufos
  visíveis × todos os inimigos, com closure por tufo — O(n²)
  escondido). Grade do quadro anterior, só visual.
- **Partículas de cenário**: distância ao quadrado às fontes de luz e
  saída cedo quando o alpha satura; cor/núcleo montados 1×.
- **pixelfx ambiente** (fogueira/vaga-lumes): simulação na cadência
  de render (10–12fps, dt acumulado) em vez de update a 60fps.
  Efeitos de combate seguem por quadro.
- IA de inimigos longe em taxa menor **não** foi aplicada: medido,
  `updateEnemy` custava ~0,45ms/quadro com a horda cheia — não era o
  gargalo e mexeria em comportamento percebido sem necessidade.
- Sprites pré-renderizados de inimigo também não: o desenho vetorial
  varia com walk/flash/facing/squash; o custo medido não justificou o
  risco visual. Fica como opção futura declarada.

### DOM/HUD
- Pílulas de evento/missão, barra de defesa/chefe e botão "falar":
  `classList`/`setProperty` só escrevem quando o estado muda (antes
  várias escritas por quadro mesmo sem mudança). Textos e barras já
  tinham cache (`hudText`/`hudWidth`) e foram mantidos.

### Qualidade adaptativa + seletor manual
- Escada automática com **histerese**: desce um degrau por vez só com
  lentidão sustentada (2 checagens de ~1s abaixo de ~50fps com
  trabalho alto) e sobe um degrau só com folga sustentada maior (6
  checagens). Antes pulava direto entre tiers a cada 180 quadros
  (ioiô de resolução).
- Degraus: **Alta** (visual completo, DPR ≤2, 420 partículas, até 24
  fontes de luz) → **Média** (300 partículas, sombras 4 fontes/48
  casters, até 16 luzes, 3 god rays, DPR ≤1,5) → **Baixa** (200
  partículas, sombras 2/30 só com especiais, até 10 luzes, sem
  reflexo/god rays/dithering/grão/primeiro plano, DPR ≤1,25).
- **Seletor manual nas Configurações**: Qualidade gráfica
  Automática/Alta/Média/Baixa, persistido no save
  (`settings.quality`), padrão Automática. Trocar para Automática
  mantém o degrau atual e a escada ajusta a partir dele.
- Resize coalescido (90ms): a barra do navegador mobile dispara
  vários eventos; o canvas realoca uma vez só.

### Carregamento
- `index.html` 769.572 bytes (210.526 gzip) + `assets/pixelfx.js`
  112.499. Fonte Google já tinha `preconnect` + `display=swap`.
  Minificação não aplicada (manutenibilidade do arquivo único; o
  gzip já resolve o transporte).
- `assets/icon-192.png` sincronizado para o repo (existia no
  artefato, faltava no repo — matava o 404 do favicon/apple-touch
  no GitHub Pages).

## Verificação

- Zero erro de página nos 4 cenários do harness, antes e depois.
- Capturas 390×844 dia e noite antes/depois conferidas: mesmo visual
  (luzes, vinheta, grão, HUD) — só as posições variam pelo aleatório
  do cenário.
- Regressão rápida: 6 eventos dinâmicos forçados e encerrados,
  missão secundária forçada/ativa/completada, segredo revelado,
  Boitatá no capítulo 2, menu com backdrop, export/import de save
  (código `FV1.`, poeira igual, qualidade preservada), seletor de
  qualidade nos 4 modos (tier/DPR/canvas conferidos: alta 780×1688,
  média 585×1266, baixa 488×1055) e persistência após reload.
- Balanceamento segue hipótese até a mão do Jefferson no aparelho —
  esta rodada não tocou em nenhum número de gameplay.
