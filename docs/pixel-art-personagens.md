# Pixel art nova dos personagens (piloto nb3) — 2026-12-14

## O que entrou
Spritesheets pixel art novas para os 3 jogáveis (Peão da Fronteira,
Benzedeira, Caçador de Vento) + Dona Cida (NPC no mundo) + Seu Firmino
(retrato da banca). Valem em todos os modos (run de nós, EXPLORAR e
EXPLORAR 2.5D), porque a troca é dentro de `drawPlayer`/`drawNPC`, que
todos os modos compartilham. Retratos da seleção de personagem e da
banca também usam a folha nova.

- Perspectiva **topdown4** (S/E/N/W), arquétipo **studio_64**: célula
  64×64, footY 58. Medido: o sprite clássico tem ~64px de altura
  (chapéu −44 até pés +20), então studio_64 casa sem mudar escala de
  gameplay; desenhado a ×1,08 ancorado nos pés (mesma âncora/sombra).
- Animações por personagem: **idle 4f, walk 8f, run 8f** × 4 direções
  (12 linhas × 8 colunas = folha 512×768). Direção pelo movimento
  (parado, pela mira); run quando a velocidade passa de 295.
- Preservado: animação procedural (lean/squash/bob via `animApply`),
  arma desenhada por cima, sombra, marcador, anéis de escudo/esquiva,
  flash de dano (silhueta branca pré-renderizada), piscar de iframes,
  rolamento da esquiva e corpo caído clássicos, hitbox/valores/save.
- **Toggle em Configurações → "Sprites dos personagens: Novos (pixel
  art) / Clássicos"**, persistido em `SAVE.settings.spritesNew`
  (campo novo, aditivo: save antigo abre com os novos). Se a folha
  falhar ao carregar, cai sozinho para o desenho clássico.

## Método (honesto)
A arte é **autoral, desenhada por código/PIL**
(`tools/gen_sprites_personagens.py`), seguindo as poses/ciclo dos
manequins **CC0** `studio_64/topdown4` do nb3-pixel-character-craft
(cayden970207; manequins/starters CC0-1.0, ferramentas MIT — crédito
não exigido, registrado aqui mesmo assim). **Não** foi geração Nano
Banana 3: nenhum starter foi copiado; paletas são as oficiais de
`CHARACTERS` e a identidade é a do Fronteira Vermelha (poncho com
franja, lenço, terço, saia, pena no chapéu, avental, mochila de
mascate).

Fluxo nb3 usado onde ele se aplica: tiras por direção/animação →
`assemble_sheet.py --perspective topdown4 --archetype studio_64
--stabilize --emit-meta` validou layout, espelhamento W←E e QC
(footPlant 0px, sem frames vazios). O `stabilize` achataria o bob dos
frames (bobSpan 0), então a folha final mantém as tiras autorais com
bob; o espelhamento W segue a mesma regra do assemble. O
`extract_nb3_strip` é para arte gerada sobre card — não se aplica a
arte desenhada por código.

## Embutido em data-URI (arquivo único)
As 5 folhas PNG somam ~114 KB; embutidas em base64 no `index.html`
(~161 KB com as quebras de linha; arquivo foi de 1.208.441 para
1.375.065 bytes). Motivo: o push de texto não sobe binário, e o jogo
continua um arquivo só (GitHub Pages/link de teste sem asset solto).
Custo: decode de 5 PNGs 512×768 na primeira vez que cada personagem
aparece (preguiçoso, por personagem) e 1 `drawImage` por frame —
desprezível perto do desenho procedural que substitui.

## Como expandir (inimigos/chefes)
1. Adicionar o personagem em `CHARS` no gerador (paleta + `kind`:
   poncho/skirt/dress/vest, ou um kind novo) e rodar o script.
2. Validar a tira walk com `assemble_sheet.py` (comando acima).
3. Embutir a folha em `SPRITE_SHEETS.<id>` (data-URI) e desenhar com
   `drawSpriteFrame(id, dir, anim, frame, flash)` no `drawEnemy` do
   arquétipo, atrás do mesmo toggle/fallback.
4. Para chefes, avaliar célula maior (heroic_128) com âncora própria —
   não reusar a escala 1,08 sem medir.

## Limites conhecidos
- Arte por código: sombreamento rico, mas sem a textura de uma arte
  gerada/pintada à mão; é o piloto para validar direção/animação/
  escala antes de investir em lote (135 inimigos).
- Pernas de perfil ficam parcialmente sob a franja do poncho (botas
  marcam a passada); run só aparece com buff de velocidade (>295),
  pois a velocidade base é 232–262.
- Firmino só tem retrato (ele não anda no mundo hoje); a folha dele já
  está pronta se virar NPC.
- Não publicado no site/link nesta rodada: prévia + repo sincronizado,
  aguardando validação do Jefferson no aparelho.
