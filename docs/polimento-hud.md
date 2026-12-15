# Polimento do HUD (prints do aparelho, EXPLORAR 2.5D)

Pedido do Jefferson com prints reais do celular (Campo Minado, 2.5D):
HUD lotado e sobreposto — barra de vida invadida pelos botões
mapa/SOM/pausa, "27/100" cortado, ESCUDO sobreposto, pílulas grandes
de moedas e "GRITO PRONTA", mochila com 4 slots grandes + rótulo,
minimapa + placa da região + objetivo empilhados no terço superior e
rótulos HABIL./ESQUIVA/ATAQUE cortados nos botões. Objetivo: menos
informação na tela, centro livre, sem perder nenhuma função.

## O que mudou (padrão: HUD compacto)

- **Topo em uma linha:** vida compacta com número legível (a coluna da
  vida encolhe — nunca invade os botões), escudo como barra fina sob a
  vida com só o número, moedas e **Poeira** (saldo) como contadores
  pequenos com ícone. Mapa/som/pausa viram botões-ícone de 42px no
  canto (som sem o texto "SOM" no compacto; aria-label mantido).
- **Habilidade pronta:** a pílula permanente "GRITO PRONTA" some no
  celular; o botão **HABIL. pulsa com anel** enquanto está pronta
  (respeita "tremida e clarões reduzidos"), somado ao aviso flutuante
  curto que já existia ao sair da recarga. A barra/rótulo de esquiva
  também sai no compacto — o anel do botão ESQUIVA já diz a recarga.
- **Mochila compacta:** 4 slots de 44px em coluna discreta na lateral
  esquerda, sem o rótulo permanente "MOCHILA · TOQUE USA" (a dica vive
  no Guia do Viajante). Quantidade legível, toque continua usando,
  selecionado/ativo/ vazio como antes.
- **Região/objetivo transitórios:** uma única pílula pequena + linha
  curta de objetivo aparecem quando o texto muda e somem sozinhas em
  ~4,2s (mudança só de número — "RESTAM 4" → "RESTAM 3" — não reabre).
  Tocar no selo reexibe por 6s. A barra do chefe saiu de dentro do
  bloco transitório (não some junto).
- **Minimapa 2.5D menor** (72×54 no retrato) sob os botões do canto,
  sem placa duplicada; **toque amplia/encolhe** (156×117), teclado
  Enter/Espaço também. O mapa completo continua no botão 🗺/M/View.
- **Botões de ação:** ícone + rótulo curto inteiro (ATAQUE/ESQUIVA/
  HABIL. sem corte), tamanhos equilibrados e sem invadir o joystick
  em 390px nem em 360px (retrato 82/64/64, telas ≤380px 76/60/60;
  paisagem 78/62/62). Segundos de recarga viram selo no canto do
  botão. Tamanhos configurados (pequeno/normal/grande) continuam
  valendo, também sem sobreposição. Joystick como estava (só
  levemente menor no retrato para não encostar no HABIL.).
- **Evento/missão, arma temporária, chefe e defesa** reposicionados
  para nunca se sobreporem entre si nem ao FALAR/joystick/botões, no
  retrato e na paisagem. Safe areas preservadas em tudo.

## HUD completo (opção)

**Configurações → HUD na tela de jogo: Compacto (padrão) / Completo.**
Completo restaura rótulos e pílulas sempre visíveis ("22 moedas",
"ESCUDO 0", "GRITO PRONTA", "MOCHILA · TOQUE USA", mochila em fileira,
minimapa maior, região/objetivo fixos) — também sem sobreposição.
Persistido de forma aditiva no save v1 (`settings.hudMode`); save
antigo entra no compacto, nada se perde. No desktop o compacto mantém
a linha da habilidade (não há botão HABIL. na tela) e o restante do
desenho acompanha.

## Preservado

Todas as funções, valores, save, controles (toque/teclado/Xbox),
ícones, câmera e balanceamento. Só apresentação do HUD + o contador
de Poeira no topo (leitura do saldo já existente).

## Testes (headless, capturas conferidas visualmente)

- 390×844: EXPLORAR 2.5D (info transitória e tela limpa após sumir),
  nó de combate real (mapa da run → nó → praça), chefe+defesa+evento+
  missão+arma temporária forçados juntos, completo, tamanhos de toque
  grande/pequeno/normal, pausa e mapa de exploração.
- 360×740: EXPLORAR e run/nó. 844×390: 2.5D com tudo forçado junto.
- Toque em todos os botões/slots (minimapa amplia/encolhe, bomba da
  mochila consumida, habilidade/esquiva/ataque, mudo, mapa abre/fecha,
  pausa/retoma) e troca Compacto↔Completo pela tela de Configurações
  com persistência no save.
- Verificação automática de sobreposição entre os elementos do HUD:
  zero pares sobrepostos em todos os cenários acima; zero erro de
  console/página (só a fonte do Google Fonts bloqueada no sandbox
  headless — no aparelho ela carrega como antes).

Não publicado: site e link de teste seguem na versão anterior até o
Jefferson aprovar no aparelho.
