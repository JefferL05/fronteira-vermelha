# Ícones no eixo do nome + centro livre

Pedido a partir de prints reais (Guia do Viajante em paisagem): ícones
desalinhados do nome, barra de vida do chefe no meio da tela e avisos
do momento aparecendo no centro, atrapalhando enxergar.

## O que mudou

Tudo numa camada final de CSS no fim de `src/ui/styles-landscape.css`
(último CSS do build) + dois ajustes mínimos de JS. Sem mudança de
balanceamento, save ou controles.

1. **Ícone + texto no mesmo eixo** — onde há nome/botão (cards do Guia,
   botões do Guia, VOLTAR, big/ghost, Nova Jornada, menu principal,
   campanha, build/escolhas, Poeira/conquistas, configurações, HUD),
   o par vira flex com `align-items:center`. Ícone solto no meio de
   frase usa `vertical-align` em `em` (acompanha a fonte) em vez dos
   px fixos antigos. Nova Jornada: ícone ao lado do título também em
   paisagem (antes ficava acima) e título cabe numa linha no retrato.
2. **Chefe/defesa na faixa superior** — barra fina logo abaixo do HUD
   compacto, nome ao lado da barra e fase junto (subtítulo do chefe
   sai da barra; ele já vai no banner de entrada). Evento/missão no
   canto não empurram mais a barra do chefe para o meio.
3. **Avisos do momento nas bordas** — banner vira pílula pequena na
   faixa superior (retrato: lateral esquerda abaixo da defesa); toast
   no canto superior direito (desktop: inferior direito, acima dos
   botões), desviando do minimapa na exploração 2.5D
   (`toast-mini-shift` em `src/systems/progression.js`); arma
   temporária compacta na lateral; tutorial e aviso de virar o
   celular nas bordas inferiores; selo da câmera no canto direito.
   Na arena, contagem de segurar e flash de jogo viram pílulas sob o
   placar — só a contagem 3-2-1/VAI (`flash-count` em
   `src/systems/colheita-arena.js`) e vitória/derrota seguem centrais,
   fora do combate ativo. Pilha do canto (evento/missão) desce no
   desktop/HUD completo para não cobrir o minimapa.

## Verificação (headless, simulação declarada)

Probe próprio com capturas em paisagem 844×390, retrato 390×844 e
desktop 1280×800: menu, Nova Jornada, Guia (5 abas), build, campanha,
configurações, Poeira, conquistas, chefe em combate, banner+toast,
evento+missão expandidos e mini, arma temporária, defesa, HUD
completo, arena (segurar, flash, contagem) e exploração 2.5D com
minimapa. Medição automática: diferença entre o centro do ícone e o
centro do nome ficou em 0–1px (Guia/Jornada/botões) e 0–3px (menu
principal) nas três telas — antes era +6/+9px no Guia e ícone acima
do título na Jornada em paisagem. Cenário com chefe+defesa+banner+
toast+arma temporária+evento+missão ao mesmo tempo: nenhuma
sobreposição entre os avisos nas três telas. Zero erros de console.

Regressão oficial (`tools/refatoracao-regressao.mjs`): 13/14. O item
de estresse (40 inimigos) falhou por FPS no headless sob carga da
máquina — o baseline anterior à edição falha igual no mesmo ambiente
(2,7 FPS), então não é regressão desta mudança; FPS real é no
aparelho.

## Limites honestos

- No retrato, evento/missão expandidos continuam na lateral direita
  em altura média (abaixo do minimapa) e encolhem sozinhos para
  pílula; o aviso de virar o celular pode encostar na missão
  expandida por alguns segundos (é dispensável no ✕).
- Banner/flash ficam na faixa superior, acima do centro da tela —
  não são canto extremo, para não cobrir mochila, minimapa nem a
  pilha de evento/missão.
