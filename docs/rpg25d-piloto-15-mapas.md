# Fronteira Vermelha — Piloto 2.5D nos 15 mapas (entrega)

Data: 2026-12-14. Spec: `rpg-25d-mundo-aberto.md` (studio). Auditoria:
`docs/rpg25d-fase0-auditoria.md`. Decisão do Jefferson: construir o piloto
2.5D **em todos os 15 mapas** (ampliação do piloto só no Mapa 4).
**Não publicado**: site/link/`main` seguem na versão anterior; esta entrega
vive na prévia do artefato + repo sincronizado para commit dele.

## O que é

Modo experimental **"◆ EXPLORAR 2.5D"** em todo mapa desbloqueado da
campanha, ao lado da run de nós e do EXPLORAR atual. Perspectiva
**top-down inclinada**: `sx = x`, `sy = y·k − z`, `k = 0,75`, projeção
**só visual** — coordenadas lógicas, combate, mira, controles, inimigos
(135 arquétipos) e save v1 intactos.

- Chão/hazards/telegrafia/sombras de solo desenhados com `scale(1,k)`:
  círculo de perigo vira **elipse honesta `ry = r·k`** (antes o desenho era
  menor em Y que o raio real).
- Sprites **sem escala**, ancorados nos pés (`baseY` = chave do y-sort),
  translação `(k−1)·baseY − z` por item. Sombra fica no chão (compensa o
  `z`) e achata com `k`.
- **Depth sort completo**: cadáveres, projéteis, tiros, aliado e
  mini-tornado entram no sort pela base (projétil atrás de parede some
  atrás dela).
- **Fade de oclusão** (alpha 0,45) quando o jogador está atrás de copa,
  parede alta ou prop alto — nunca some por completo.
- **Zoom adaptável discreto declarado**: 0,92 em tela estreita (<520px),
  1,08 em tela larga (>1150px), 1,0 no meio. Câmera com mola e
  look-ahead existentes, limites/visibilidade em coordenadas projetadas.
- Chunks de chão LRU existentes (800×600 lógicos, projetados pelo
  transform), culling por vista projetada, dormentes por proximidade.

## Altura discreta (lógica)

Níveis `−1 / 0 / 1 / 2` (48px visuais por nível), zonas autorais em
coordenadas canônicas transformadas por mapa (mesmo molde do EXPLORAR):

| Zona | Nível | Acesso |
|---|---|---|
| Platô | 1 | rampa (transição) ou cair de cima |
| Platô alto | 2 | escada (transição) sobre o platô |
| Vale / caverna (×2) | −1 | cair ou rampa de volta; boca de caverna desenhada |
| Ponte sobre o vale | 1 | deck de transição (sem caminhar por baixo — declarado) |

Regra em `moveEntity` (só com a flag ligada): **subir só por
rampa/escada/ponte; cair/descer é permitido**. Penhasco não sobe, vale
não sobe direto. Aviso flutuante ao entrar em zona nomeada.

## Geometria: molde vs autoral (declarado)

- **Reaproveitado do EXPLORAR de cada mapa**: mundo 4800×3600 (ou retrato),
  regiões nomeadas do bioma, arena original, passagem secreta, atalho,
  8 baús, 6 lore, 4 descansos, registros dormentes (patrulha/emboscada/
  território/elites/mini-chefe/chefe territorial, rara noturna), caravana,
  portal, ciclo dia/entardecer/noite, mecânica do bioma, mapa com névoa +
  marcador. Chefe no 2.5D **não desbloqueia** o próximo mapa.
- **Camada nova por bioma**: zonas de altura acima + ~10–12 props altos
  (árvore/raiz com copa, torre/estrutura com face+topo, espira de
  cristal/gelo/rocha conforme `propType2` do mapa; tronco colide, copa
  oculta com fade). Posições canônicas transformadas — **não** é geometria
  única desenhada mapa a mapa; identidade vem de bioma/regiões/lore/
  mecânica/props, como no EXPLORAR.
- **Mapa 4 (referência)**: 6ª região só no 2.5D (**Caverna das Raízes**,
  descoberta ao entrar no vale), props extras, começa no **entardecer**.

## Inimigos e navegação

Mesma distribuição/aggro/leash/dormir do EXPLORAR. **A\* em grade de
40px com altura** quando a linha até o jogador está bloqueada e a
distância >170px: orçamento de 2 buscas/120ms, teto de 2600 expansões,
replaneja a cada 1,4s; sem caminho ou sem orçamento, **fallback
`steerMove`** (comportamento atual). IA continua por proximidade
(dormentes acordam <900px).

## Persistência

`SAVE.explore25[mapIdx]` aditivo no save **v1** (sanitizado; save antigo
migra vazio; export/import `FV1.` preservam): regiões, baús, atalho,
descansos, lore, mini/chefe, marcador (base do EXPLORAR) **+ posição do
jogador, células descobertas do minimapa (chunks de 200px), inimigos
derrotados (comuns inclusos) e eventos** (portal/segredo/atalho/rara).
Progresso separado do EXPLORAR atual e da run salva. Posição salva a cada
4s e ao sair; reentrar volta ao ponto (se válido).

## Minimapa

Contínuo no canto (só no 2.5D): névoa por célula de 200px descoberta em
raio de 420px, regiões descobertas tingidas, descansos descobertos,
marcador pessoal e jogador. Segredos não são revelados. Mapa completo
existente (🗺/M/View) reaproveitado.

## Personagem / nb3-pixel-character-craft

Sprites atuais mantidos. O teste `topdown4` da skill nb3 **não entrou**
nesta rodada (opcional na tarefa; sem risco de aposentar sprite sem
aprovação). Pode ser um experimento separado depois da validação.

## Testes (headless Chromium, declarado)

Suíte própria (15/15 checks), capturas 390×844 em
`rpg25d-capturas/` (studio): mapas 1/4/6/7/10/15 atrás de prop alto,
Mapa 4 ponte/platô/vale.

1. Botões EXPLORAR + EXPLORAR 2.5D nos 15 mapas desbloqueados.
2. **Flood-fill com altura nos 15**: regiões, baús, descansos, lore,
   registros, zonas de altura e lado de dentro do atalho alcançáveis;
   nenhum spawn em obstáculo. Baú/lore secretos só após destruir a
   passagem (provado nos 15).
3. Altura: penhasco bloqueia, rampa/escada sobem, cair libera, vale não
   sobe direto; níveis −1/0/1/2 conferidos.
4. A\* com altura: entrada→chefe (65 nós), →platô (44), →vale (52).
5. Persistência: posição volta ao reentrar, export/import preserva,
   células salvas; save antigo sem `explore25` migra sem perder `explore`.
6. Regressão: EXPLORAR atual e run de nós sem projeção/minimapa.
7. **Equivalência com flag desligada**: canvas da exploração do Mapa 1
   congelado idêntico ao build do repo (mesmo dataURL em execução
   controlada; resíduo intermitente é fase do padrão de dither,
   pré-existente).
8. Performance (Mapa 4 andando, 390×844, headless): EXPLORAR atual
   ~2,4ms de `workMs` médio vs 2.5D ~2,2ms (mesma ordem; `workMax`
   ~52ms vs ~44ms — picos de bake de chunk nos dois). **Não** representa
   o Android real.
9. Zero erros de página (fonte do Google CDN fora do sandbox ignorada).

## Limitações honestas

- Sensação de compressão norte-sul (k=0,75), fluidez e leitura no
  **aparelho real do Jefferson** decidem — não verificado aqui.
- Altura é discreta e o `z` visual salta por nível (rampa/escada não
  interpolam); ponte é deck (não se caminha por baixo); ataque/projétil
  entre níveis segue a lógica plana atual (alcance euclidiano).
- Geometria de altura/props é molde transformado por mapa, não desenho
  único por mapa (declarado acima).
- Labels de chão (artilharia/alavanca) desenhados na camada projetada
  ficam levemente achatados.
- Luzes/halos de tela usam aproximação projetada; sombras projetadas por
  luz existentes desenham na camada de chão (achatam com k).

## Como reverter

Remover os botões `explore25Map*Btn`, o modo `explore25` e a flag
`PROJ25` (script final "EXPLORAR 2.5D"): o jogo volta ao estado atual,
pois tudo novo está atrás da flag. `SAVE.explore25` órfão é ignorado/
descartado pelo sanitizer de builds sem o campo (progresso do piloto se
perde numa reversão total — declarado).

## Arquivos

- `index.html` — único arquivo de jogo alterado (projeção, altura,
  oclusão, A\*, minimapa, save aditivo, entrada/teardown).
- `docs/rpg25d-piloto-15-mapas.md` — este relatório.
- Nada em `assets/pixelfx.js`, README ou modos atuais além do texto/botão
  experimental na tela da campanha.
