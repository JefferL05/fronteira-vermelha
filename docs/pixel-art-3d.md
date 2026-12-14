# Pixel art com volume 3D no Canvas 2D (2026-12-14)

Pedido do Jefferson junto da correção do andar: estudar o vídeo
"Making an Animation for my 3D Pixel Art Game" (t3ssel8r,
https://youtu.be/1FrIBkuq0ZI) e aplicar a técnica 3D no jogo.
Estudo completo (com limite declarado — descrição/capítulos + análise
anterior, sem assistir quadro a quadro; método apenas, sem copiar
arte/código): `video-3d-pixel-estudo.md` no estúdio.

Sem motor 3D e sem trocar sprite por modelo: o volume vem de tempo,
deformação e profundidade. Personagens + inimigos, todos os modos
(a troca é dentro de `drawNewSpritePlayer`/`drawEnemySpriteBody` e do
`updateAnim` compartilhado). Toggle Clássicos, valores e save intactos.

## O que entrou

1. **Virada suave (rotação, não troca seca)** — `anim.faceVis` persegue
   o facing alvo com taxa por peso (personalidade `f`: pesado vira
   devagar, leve vira rápido); a linha da folha sai do facing visual
   com **histerese** (`spriteDirVis`): só troca de direção quando o
   ângulo entra de verdade no quadrante vizinho.
2. **Squash de virada com volume preservado** (`turnSquash`): girar
   comprime a largura como um corpo 3D passando de perfil e devolve
   em altura, proporcional à velocidade angular (`anim.turnVel`).
   Soma ao squash&stretch por eixo que o `animApply` já fazia
   (sx = 1/(1+sq)).
3. **Smear interpolation** (capítulo 4:05 do vídeo): na virada rápida,
   fantasma translúcido da pose anterior cobre a transição — borrão
   entre poses-chave em vez de quadro interpolado tremendo. (O golpe
   já tinha lâminas fantasma; entrou o smear do corpo.)
4. **Overlap/follow-through por parte** (secondary motion, 6:03): a
   folha única é desenhada em 3 fatias horizontais (cabeça/torso/
   pernas); cabeça e torso atrasam atrás das pernas pelos canais de
   mola `appX/appY` que já existiam. Antecipação de golpe/dano/esquiva
   segue nos canais de 2ª ordem (lean/squash/weapon com r<0).
5. **Passada por distância com timing por peso** (`strideFrame`):
   fase avança pela distância percorrida (pé não patina), com
   **contato segurado e passagem rápida**; entidade pesada segura o
   contato mais tempo que a leve.
6. **Sombra reativa**: `shadow(x,y,rx,lift)` encolhe e clareia com o
   bob/altura do corpo (jogador e criaturas da campanha; no 2.5D a
   sombra já ficava no chão compensando o z).
7. **Profundidade no 2.5D**: escala sutil por profundidade (±3,5%)
   para jogador/inimigos/NPC/aliado/escolta — perto maior, longe
   menor — somando à oclusão (fade atrás de copa/parede) que já
   existia.

## Performance (medida, headless 390×844)

Horda de ~40 inimigos: workMs médio **12,8 ms** com a camada nova vs
**12,5 ms** da versão anterior no mesmo roteiro — sem regressão
medível. Proteções: fatias de overlap só com ≤26 inimigos (ou
chefe/elite) e desligam na qualidade reduzida/`reducedFx`, junto do
smear; `animAmp` continua governando o exagero (reduced-motion).

## Limites honestos

- Não é 3D de verdade: são 4 direções de folha + deformação/tempo.
  Diagonal continua lendo como direção cardeal mais próxima, agora
  com virada suave entre elas.
- Fatias horizontais podem mostrar costura de 1 px em poses extremas;
  offsets são pequenos de propósito (≤ ~3 px).
- Sensação final só no aparelho do Jefferson; headless prova
  deslocamento, frames, virada interpolada e custo.
