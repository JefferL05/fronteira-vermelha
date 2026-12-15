# Menu principal profissional (referência visual do Jefferson)

Referência: imagem de conceito enviada pelo Jefferson — emblema no topo,
FRONTEIRA (creme serifado) / VERMELHA (vermelho) com filete dourado e
estrela, a frase "A estrada cobra seu preço de quem ousa atravessá-la.",
fundo de pôr-do-sol vermelho com silhuetas e botões grandes chanfrados
com borda dourada metálica e ícone dourado à esquerda. A imagem foi só
referência: tudo foi recriado em HTML/CSS/canvas por código, sem usar a
imagem como fundo e sem asset externo.

## O que mudou

- **Botões do menu principal refeitos** (`.main-menu` / `.menu-item`):
  maiores, mesma largura, espaçamento uniforme (gap fixo), cantos
  chanfrados via `clip-path`, borda dourada com gradiente metálico
  (o fundo do botão é o metal; `::before`/`::after` desenham o miolo e
  o brilho superior), ícone dourado padronizado à esquerda (32px no
  desktop, 28px no celular), rótulo serifado centrado de verdade
  (grade ícone | rótulo | respiro) e sombra projetada que acompanha o
  chanfro (`drop-shadow`).
- **Ordem e hierarquia da referência:** CONTINUAR (vermelho, ação
  principal, ícone play, um pouco maior e com brilho vermelho),
  NOVA JORNADA (espadas cruzadas), CONFIGURAÇÕES (engrenagem),
  MAPAS (mapa com pin), CRÉDITOS (moedas empilhadas) e
  GUIA DO VIAJANTE (livro aberto) — os demais em preto com detalhes
  dourados. Ícones desenhados por código em SVG no mesmo traço dourado,
  combinando com o kit próprio de ícones do jogo (que continua no HUD,
  mochila, relíquias etc.).
- **MAPAS como opção independente de verdade:** abre direto a mesma
  tela da campanha de 15 mapas (`openCampaignScreen`), sem duplicar
  lógica nem tocar na run salva. O "voltar" sabe a origem
  (`screenReturn.campaign = "menu"`): vindo do MAPAS, volta ao menu com
  foco no MAPAS; vindo de Nova Jornada → Campanha, continua voltando
  para a jornada. A confirmação de sobrescrever run continua só onde o
  fluxo já pedia (ao iniciar uma run nova com run salva).
- **CONTINUAR** mantém o comportamento: desabilitado (vermelho apagado)
  sem run salva, com o subtítulo "nenhuma run salva neste aparelho";
  com run salva, mostra o resumo da run no subtítulo e retoma como
  antes. O rótulo agora é atualizado no `.menu-label` (antes o
  `refreshStartScreen` escrevia no primeiro filho, que era o ícone).
- **Fundo animado reforçado no clima da referência:** sol vermelho
  grande à direita (mais alto no retrato para aparecer acima dos
  botões; à esquerda na paisagem baixa, onde o menu ocupa a direita),
  torre de vigia em silhueta com janela acesa, ruínas, cerca, pássaros
  diante do sol, nuvens do entardecer em camadas suaves e brasas
  laranja misturadas às partículas douradas. Continua tudo em camadas
  pré-renderizadas no canvas `#menuBg`, com teto de partículas por
  qualidade, pausa com a aba oculta e quadro parado com movimento
  reduzido (`prefers-reduced-motion` e a opção do jogo).
- **Título e rodapé como na referência:** emblema com brilho dourado,
  filete com estrela de quatro pontas (✦) sob o título e no rodapé,
  frase em itálico e rodapé "ROGUELIKE DE AÇÃO - PT-BR" (grafia do
  gênero; a imagem de conceito trazia "ROGUE LIFE").
- **Responsivo:** retrato 390×844 com alvos de 56px (62px no CONTINUAR)
  sem rolagem; paisagem 844×390 com título à esquerda e menu à direita
  (alvos de 44px); desktop com menu de 440px e rodapé visível também
  em alturas médias (media query de altura). Telas muito baixas rolam
  o palco sem cortar botão.
- **Foco/seleção visível dourada** para mouse, teclado
  (`:focus-visible`) e controle Xbox (`.pad-focus`): brilho dourado,
  leve escala e rótulo claro — sem o contorno retangular que brigava
  com o chanfro. Toque, teclado (setas/WASD + Enter/Espaço/Esc) e Xbox
  (D-pad/analógico + A/B) preservados; Esc e voltar coerentes em todas
  as telas abertas pelo menu.
- O Guia do Viajante passou a mencionar o atalho: a campanha abre pelo
  MAPAS do menu principal (ou por Nova Jornada → Campanha).

## Preservado

- IDs, eventos e fluxo dos botões existentes; save/progresso intactos
  (nenhuma chave nova); ícones próprios e câmera alta das entregas
  anteriores continuam na mesma prévia. Nada foi publicado: site e
  link de teste seguem na versão anterior até o Jefferson aprovar.

## Testes (headless, Chromium via CDP)

34/34 verificações em 390×844, 844×390 e 1440×900, capturas conferidas
visualmente:

- ordem/rótulos dos 6 botões, larguras uniformes, alvos ≥ 56px no
  retrato, sem overflow horizontal e sem rolagem do menu;
- MAPAS por toque, teclado (setas + Enter) e Xbox simulado
  (D-pad + A) abre a campanha com os 15 mapas; voltar/Esc/B devolve ao
  menu com foco no MAPAS; Nova Jornada → Campanha volta para a jornada;
- Configurações, Créditos e Guia abrem e voltam com foco no botão;
- CONTINUAR desabilitado sem save; com run real criada pelo fluxo
  (Nova Jornada → Run Clássica → mapa → menu), habilita com o resumo e
  retoma a run no mapa;
- `prefers-reduced-motion` sem animação; zero erros de console/exceção.
