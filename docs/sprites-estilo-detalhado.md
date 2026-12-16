# Sprites estilo detalhado (16/32-bit) — redesenho

Referência de estilo: reel mostrando o mesmo personagem em 9 estilos
(Micro Pixel, 8-bit, Free Pixel, 16-bit, Voxel, Textile, Retro 3D,
32-bit, Low Poly). O alvo adotado é o polo **16/32-bit**: sprite com
mais resolução interna, sombreamento rico em camadas, cores quentes,
contorno escuro suave e ataque com arco de arma que volta ao idle.
Arte 100% autoral — nenhum personagem, asset ou serviço do reel foi
usado.

> Correção de rota: a primeira versão deste estilo era upscale 2× +
> grade/luz/rim sobre os mesmos pixels. Foi substituída por
> **redesenho de verdade** em maior resolução, com o detalhe
> incorporado ao desenho. Nada do filtro antigo restou no código.

## O que é o redesenho

- **Personagens (5) redesenhados um a um** em célula 128 (antes 64):
  rosto com olhos (branco/íris/pupila/brilho), sobrancelha, nariz,
  boca, bochecha; cabelo/mechas, coque, barba com fios; chapéu de
  palha com trama e faixa, pena com barbas, lenço com bolinhas e nó;
  roupa com dobras pintadas e costura — poncho tecido com losangos e
  franja fio a fio, xale bordado, saia com barra de losangos, avental
  com bolso e costura, colete com botões/bolsos, mochila de mascate
  (enrolado, fivelas, alforjes, panelinha); cinto com fivela de
  latão, bainha de faca, bandoleira com cartuchos, ombreira de couro
  com rebites (Peão), terço com contas e cruz (Benzedeira), brincos
  (Dona Cida); botas com sola, pala e fivela. 4 direções (S/E/N/W),
  idle 4f, andar 8f, correr 8f — mesmo layout/âncora da folha base.
- **Criaturas (167) redesenhadas por família** em célula 112 (antes
  56): 10 moldes anatômicos próprios — bípede, quadrúpede, dino,
  serpente, voador, blob, caranguejo, máquina, planta, fantasma —
  com olhos detalhados (inclusive muitos-olhos e olho-lanterna),
  chifres segmentados, orelhas, crista, coroa com gemas, cristais,
  chamas, folhas, antenas com brilho, capuz, halo; escamas em
  fileiras, pelo/juba em tufos, placas com rebites, barriga
  segmentada, garras e presas individuais, núcleo brilhante, asas
  com penas em camadas, carapaça segmentada com pinças, visor e
  núcleo de máquina, flor carnívora com pétalas, véu espectral.
  **Cobertura honesta:** não é um desenho único feito à mão por
  criatura — é redesenho real dos moldes/famílias com variação
  paramétrica rica por ficha (forma + comportamento + traços do
  nome + paleta do mapa + categoria), a mesma ficha que gerou os
  atlases base (`DET_ENEMY` no index, gerado de
  `tools/gen_sprites_inimigos.py`). Armas das criaturas também
  redesenhadas (arma de fogo com mira/munição, lâmina com sulco e
  guarda, cajado com orbe, escudo com boss e rebites, broca
  espiralada, lanterna, chave, pergaminho, berrante, garra, mochila).
- **Sombreamento pintado por forma**: cada peça (chapéu, poncho,
  saia, carapaça, placa…) recebe sua própria luz em faixas
  16/32-bit (brilho → luz → base → sombra → fundo), AO embaixo e
  dobras com vinco + realce. Não há filtro global sobre pixel antigo.
- **Arma do jogador detalhada** no estilo: facão com fio, sulco,
  guarda, cabo enrolado e pomo; enxada com veio da madeira e lâmina
  com fio; estilingue com forquilha, elástico e couro. Mesma
  geometria, tempos, dano e alcance.
- **Ataque estilo slam** (mantido): antecipação (agacha/recua),
  golpe (estica/avança), retorno suave ao idle; crescente dourada
  como rastro; impacto com poeira e faíscas 1× por golpe.
- **Toggle em Configurações** com 3 estados: Detalhado (16/32-bit) →
  Novos (pixel art) → Clássicos. Escolha salva
  (`settings.spriteStyle`); saves antigos migram
  (`spritesNew:false` → Clássicos, resto → Detalhado). Valores,
  hitboxes, âncoras e save intactos.

## Como funciona (desempenho)

Embutir as folhas detalhadas custaria vários MB de data-URI no
arquivo único. Em vez disso o **pintor procedural roda em runtime**
(seção "Estilo DETALHADO" do `index.html`: `paintDetailedChar`,
`paintDetailedEnemy` e famílias `dBiped`/`dQuad`/…):

- geração preguiçosa por folha/atlas, fatiada (personagem: 1 linha
  por fatia; atlas: 1 direção de 1 criatura por fatia) via
  `setTimeout`, com a folha base desenhando enquanto pinta — a troca
  é invisível (mesma âncora/pose);
- cache por personagem; atlas de inimigos com LRU de 3 detalhados
  vivos (memória limitada na troca de mapa);
- desenho final é um `drawImage` comum, então o custo por quadro
  não muda; flash de dano usa silhueta branca da folha detalhada;
- retratos da build/banca usam recorte da folha detalhada.

`tools/gen_sprites_detalhados.py` extrai o pintor + fichas do
`index.html`, renderiza no Chromium headless e exporta as folhas dos
personagens (`docs/img-sprites/detalhado_*.png`, 1024×1536) e a
**folha de contato antes/depois ampliada**
(`docs/img-sprites/sprites-detalhados-contato.png`, montada com PIL:
5 personagens + amostra de criaturas por família, idle e
andar/ataque, antes × depois lado a lado):

```
python3 tools/gen_sprites_detalhados.py [index.html] [pasta_saida]
```

## Verificação

- Limites de célula: as 167 criaturas × 24 frames e os 5 personagens
  × 80 frames pintados e medidos — nenhum pixel cortado na borda
  (criaturas x3–110/y2–107 de 112; personagens y1–117 de 128).
- Headless (Chromium, paisagem 844×390 e retrato 390×844): build com
  retratos detalhados, combate de campanha com horda espaçada,
  ataque slam no meio do golpe e retorno ao idle, arena Colheita,
  toggle nos 3 estilos pelo botão de Configurações (ciclo + save
  conferidos) e os **19 atlas** detalhados construídos
  (map1–15/alien/zumbi 1344×3024, prólogo 1792×3024, touro
  1344×2016) com LRU de 3 — zero erro de página.
- Não publicado — aguardando avaliação do Jefferson.
