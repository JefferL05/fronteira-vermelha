# Controle Xbox (Bluetooth/USB) — 2026-12-14

Jefferson pediu para jogar com controle de Xbox Bluetooth, na branch
`evolucao-visual` (main intacta). **Sem mudar gameplay, valores ou
progresso do save** — os únicos campos novos são aditivos em
`settings` (`padDeadzone`, `padVibrate`, `padInvertY`; save antigo
entra no padrão: zona morta 0,18, vibração ligada, mira normal).
Toque e teclado continuam funcionando e podem alternar a qualquer
momento: **o último dispositivo usado manda nos prompts**.

## Como parear (texto também na tela inicial, pausa e configurações)

Android: **Configurações → Bluetooth**, segurar o botão de pareamento
do controle até o logo piscar, tocar no controle na lista. Depois
abrir o jogo e **apertar qualquer botão** (o navegador só entrega o
controle depois desse primeiro aperto — regra da Gamepad API). No PC:
Bluetooth do sistema ou cabo USB. Desconectar no meio da luta
**pausa o jogo** e avisa no canto; reconectar detecta de novo.

## Implementação

Gamepad API padrão (`navigator.getGamepads()`, mapping `standard` do
Xbox One/Series). Mapping vazio também é aceito com os mesmos
índices; Xbox sem mapping com 6 eixos usa o layout clássico
(analógico direito nos eixos 3/4, gatilhos analógicos 2/5). Polling
de **uma leitura por quadro** dentro do laço existente (`frame()` →
`padPoll(dt)` → `update(dt)`), sem alocação no caminho quente
(vetores reaproveitados em `PAD`, consulta ao DOM só quando a tela
troca ou em entrada de menu).

### Mapeamento

| Controle | Ação |
|---|---|
| Analógico esquerdo | mover — analógico de verdade: magnitude controla a velocidade, zona morta radial (padrão 0,18, ajustável 0,05–0,40) com reescala e curva suave (`pow 1,25`) |
| D-pad | mover digital (manda quando apertado) |
| Analógico direito | mirar — direção de ataque/aim assist segue o stick quando inclinado (encarar segue a mira mesmo andando p/ outro lado); sem inclinar, mira pelo movimento como antes. Inverter Y é opção salva |
| X ou RT | atacar (segurar repete no ritmo da arma) |
| A ou LT | esquiva |
| Y ou RB | habilidade |
| B ou LB | interagir/falar (avança diálogo também) |
| Menu (☰) | pausa / continua |
| View (⧉) | mapa de nós em **consulta** durante a run: abre o mapa com a luta pausada e nós desativados (não reinicia nó); ⧉/B volta à luta. Fora de run, nada |

### Menus pelo controle

Navegação completa em todas as telas (inicial, build, relíquia,
comerciante, campanha 15 mapas, mapa de nós, escolha, resultado,
pausa, configurações, poeira, conquistas, confirmar run, fim):
D-pad/analógico esquerdo move **foco espacial sempre visível**
(contorno dourado, volta pelo outro lado — nunca prende), **A
confirma, B volta**, LB/RB (ou LT/RT) troca de página/grupo
(build: personagem→arma→habilidade→abrir mapa) ou ajusta o item
focado (slider/select também ajustam com ←/→). Mapa de nós usa a
mesma seleção do teclado (cicla nós disponíveis). Exceções
declaradas: na relíquia B pula pelas moedas; no comerciante B sai
da banca; em escolha obrigatória B não pula a decisão.

### Prompts e último dispositivo

Com o controle ativo: barra de prompts Xbox (A/B/X/Y coloridos,
LB/RB/LT/RT/☰/⧉) conforme o contexto (luta, diálogo, menu, mapa),
HUD troca `(L)`→`(Y)` e esquiva ganha `(A)`, dica do mapa e do
diálogo trocam, e **joystick/botões de toque somem**. Tocar na tela
ou teclar devolve prompts e controles de toque na hora; apertar
qualquer botão do controle retoma.

### Vibração

`vibrationActuator.playEffect("dual-rumble")` quando existe
(fallback `hapticActuators[0].pulse`): dano tomado (escudo mais
leve, morte forte), 3º golpe do combo, morte de brutamontes/elite,
chefe entrando/caindo, evento dinâmico começando/vencido e coleta
importante (carga, cura, relíquia). Anti-spam de 55 ms entre
vibrações fracas. **Desligável nas Configurações** (persistido) e
com "Tremida e clarões" reduzidos fica bem mais fraca e curta.

### Configurações → Controle Xbox

Estado (conectado/nome/mapeamento), instruções de pareamento, mapa
de botões, zona morta ajustável, vibração liga/desliga, inverter
mira Y, botão **Testar vibração** e **teste de botões ao vivo**
(chips acendem + eixos/movimento em números). Tudo persistido no
save local.

## Testes (headless, controle falso injetado)

Chromium headless com mock de `navigator.getGamepads()` + eventos
`gamepadconnected/disconnected` despachados, viewport 390×844
(toque emulado) e captura desktop 1280×800: **95/95 verificações**
passando, incluindo:

- conectar detecta, avisa no canto ("Controle conectado: Xbox…"),
  prompts/foco aparecem; desconectar no meio pausa e reconectar
  volta; toque e teclado retomam prompts (e WASD continua movendo);
- analógico: zona morta 0,10 não move; meia força (0,55) anda
  ~67 px contra ~170 px em força total no mesmo tempo; D-pad move
  digital; mira direita encara/mira, inverter Y inverte;
- X/RT ataca, A/LT esquiva, Y/RB habilidade, B fala e A avança o
  diálogo, Menu pausa/continua, View abre mapa-consulta com nós
  desativados e B volta;
- menus navegam e confirmam/voltam em todas as telas listadas
  acima (build com LB/RB por grupo, campanha, mapa ciclando nós,
  relíquia B pula, comerciante B sai, escolha B não pula);
- vibração chamada (dual-rumble) em conectar/dano/combo/chefe e
  **não** chamada com toggle desligado; tremida reduzida enfraquece;
- configurações pelo controle: zona morta 18%→19%→18% persistida
  no `localStorage`, toggles de vibração/inverter, teste ao vivo
  acende o X e mostra eixos;
- mapping vazio com 6 eixos: mira e RT pelo layout clássico;
- save antigo migra com padrões e zona morta fora da faixa é
  limitada; regressão de toque/teclado/campanha nas mesmas telas.

Capturas conferidas: menu, build, mapa, luta e configurações em
390×844 com prompts Xbox + menu desktop 1280×800.

## O que só o aparelho real prova (Jefferson)

Parear o controle físico no Bluetooth do celular, abrir o jogo,
apertar um botão e jogar: latência do Bluetooth, se o navegador
dele entrega mapping `standard`, força real da vibração e se algum
botão vem trocado no aparelho dele. Se algo vier diferente, a seção
**Configurações → Controle Xbox** mostra estado e teste ao vivo para
diagnosticar — é só me mandar o que aparece lá.
