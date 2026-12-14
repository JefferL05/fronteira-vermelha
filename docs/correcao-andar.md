# Correção — "o personagem não está andando" (2026-12-14)

Relato do Jefferson no aparelho real, depois dos sprites novos
(personagens + inimigos, prévia). Diagnóstico com input real sustentado
(joystick touch via CDP e teclado segurado), nos modos nós/EXPLORAR/
EXPLORAR 2.5D, 3 personagens, sprites Novos e Clássicos.

## As duas leituras, testadas

1. **Movimento/joystick travado — NÃO reproduziu.** Em todos os modos o
   personagem se desloca com joystick sustentado e com tecla segurada
   (posição amostrada a cada ~300 ms), sem erros de console. O loop,
   `inputVector`, handlers de toque e colisão estavam íntegros.
2. **Animação de andar não lê — CAUSA RAIZ.** O frame trocava, mas a
   passada era invisível na escala do jogo:
   - folha walk com amplitude 5: no perfil, os pés iam de ±5,75 px do
     centro com botas de 10 px (sobreposição quase total); de frente,
     lift máximo de ~2 px sob o poncho/saia. Na tela do celular
     (~69 px de altura) lia como deslizar parado.
   - a linha **run** (passada legível) nunca entrava: limiar 295 e a
     velocidade normal é 232–262.
   - a fase do ciclo era por **tempo** (`p.walk`), não por distância:
     ao desacelerar (ataque, analógico parcial, parede) o pé patinava.

## Correção (sem mudar valores/save)

- **Geradores** (`tools/gen_sprites_personagens.py`,
  `tools/gen_sprites_inimigos.py`): walk com amplitude legível
  (personagens amp 5→8,5, run 8→11; lift e balanço de braço maiores;
  inimigos bob 2,2→3,4, lift de perna 3→5, passada lateral 6→8).
  Mesma identidade, paleta, layout, célula e footY; folhas/atlas
  regenerados e reembutidos (167 criaturas, meta idêntica conferida).
- **Runtime**: fase da passada por **distância percorrida**
  (`anim.stride`), com contato segurado/passagem rápida por peso
  (`strideFrame`) — personagem e inimigos. Velocidade, dano, cooldown,
  hitbox e save intactos; toggle Clássicos intacto.

## Prova

Matriz headless (390×844, touch): 3 modos × 3 personagens ×
Novos/Clássicos = 18 combinações, joystick sustentado ~1,6 s +
virada brusca: todas deslocaram (dx 435–664 px), frames do ciclo
variando nas amostras, direção final correta, zero erros de página.
Capturas sequenciais conferidas visualmente (passada legível no
perfil, posição mudando contra o cenário, nós e 2.5D). Performance
com ~40 inimigos: workMs médio 12,8 ms (novos) vs 12,5 ms da versão
anterior no mesmo teste headless — sem regressão; fatias de overlap
desligam sozinhas na horda cheia (>26) e na qualidade reduzida.
Regressão: ataque, esquiva e save (v1) funcionando.

Limite honesto: sensação final só o aparelho do Jefferson confirma;
o teste headless prova deslocamento, troca de frames e ausência de
erros, não o "feeling".
