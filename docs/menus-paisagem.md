# Menus em tela virada (paisagem)

Correção a partir dos prints reais do aparelho em paisagem (Nova Jornada com
título escondido atrás do VOLTAR, menu principal vazando por trás do painel,
texto do Desafio do Dia cortado; Mapas com texto sobreposto no topo, cards
altos demais com rolagem, bloqueados quase invisíveis e o aviso "role para
ver todos" tapando card).

## O que mudou

Bloco CSS único no fim do `<style>`, só em
`@media (orientation:landscape) and (max-height:540px)` — retrato e desktop
alto não mudam. Identidade dourada, valores, save e controles intactos.

- **Painel em tela cheia opaco** em todas as telas de menu (menu principal,
  Nova Jornada, Mapas/campanha, build/personagem, configurações, créditos,
  guia, Poeira/desbloqueios, conquistas, pausa, vitória/derrota, resultado,
  confirmação, escolha, relíquias, comerciante, mapa da run, mapa de
  exploração e fim da Colheita): fundo `#0a0605`, painel ocupando a área
  toda com safe areas (`env(safe-area-inset-*)` + `--bottom-padding`).
  Nada do menu/jogo vaza por trás.
- **Título e VOLTAR na mesma faixa, sem sobreposição**: VOLTAR fixo à
  esquerda, título centrado com respiro lateral maior que o botão; o
  "eyebrow" decorativo some em paisagem para ganhar altura.
- **Nova Jornada**: 4 modos em grade 2x2 de cards baixos e largos, texto
  inteiro, e o Desafio do Dia (data, modificadores, arma/habilidade)
  visível no rodapé, sem corte.
- **Mapas/campanha em grade 5x3**: os 15 mapas visíveis de uma vez, sem
  rolagem, em 844x390 e em 740x360. Tile compacto (faixa do bioma, número,
  nome, estado); inimigos/mecânica/chefe do card saem do tile em paisagem
  (continuam no retrato e aparecem na tela de build ao tocar no mapa).
  Bloqueado legível: sem o `opacity:.48` antigo (agora `.82` no retrato e
  opaco com cadeado dourado em paisagem). Mapa liberado ganha os chips
  EXPLORAR e 2.5D na mesma célula, sem esticar a grade. A intro longa vira
  uma linha de progresso + instrução curta em paisagem (texto completo no
  retrato).
- **Créditos** em 2 colunas, **pausa** com resumo à esquerda e botões à
  direita, **vitória/derrota** com as 7 estatísticas numa faixa e os 3
  botões numa linha, **resultado/confirmação/Colheita** centrados —
  tudo cabendo sem rolagem em 740x360.
- **Escolha, relíquias e comerciante**: 3 cards baixos e largos lado a
  lado, ações numa linha.
- **Telas longas por natureza** (build, guia, configurações, Poeira,
  conquistas): rolam por dentro do painel, com barra de rolagem dourada
  visível, VOLTAR/ABRIR O MAPA sempre visíveis (barra fixa opaca) e sem o
  aviso flutuante "role para ver tudo" tapando conteúdo (ele some em
  paisagem). Guia mantém abas fixas e só o corpo rola; build vira cards
  horizontais compactos (retrato/ícone à esquerda, descrição inteira).
- Rótulos dos botões de exploração encurtados para EXPLORAR / EXPLORAR 2.5D
  (o mapa e as regiões vão na linha pequena e no `aria-label`, intactos).

## Verificação

Harness headless (Chromium) com capturas de cada tela em 844x390, 740x360
e retrato 390x844, mais checagem automática de: painel em tela cheia e
fundo opaco, sobreposição VOLTAR x título (retângulo do texto), elementos
escapando da viewport, texto cortado nos cards da campanha, grade 5x3 com
15 cards visíveis, telas que devem caber sem rolagem, ações principais
visíveis e erro de JS. Resultado: 54/54 telas em paisagem sem problema;
retrato mantém o comportamento anterior (campanha rola, como antes).
Teste de interação (abrir/voltar de cada menu, mapa 1 -> build, run
clássica -> build -> mapa, configurações/guia/conquistas/créditos) nos
três tamanhos: 42/42, zero erro de JS.

Hipótese a calibrar no aparelho: altura dos chips EXPLORAR/2.5D (24px) e
das linhas de menu (38px) são alvos menores que os 44px ideais — foi o
preço de caber tudo sem rolagem em 740x360; se o toque falhar no teste
real, a alternativa é deixar a campanha rolar uma linha.
