# Fronteira Vermelha — Art Bible (rascunho para a Fase 6)

_Rascunho de 13/12/2026 a partir do visual atual descrito nos relatórios das
Fases 0–4. Itens marcados **(hipótese)** precisam de validação visual com o
Jefferson no aparelho. Método adaptado de Donchitos/Claude-Code-Game-Studios
(MIT). Nada aqui autoriza trocar a arte antes da Fase 6 aprovada._

## Direção geral

Pixel art top-down desenhada por código, fronteira ao entardecer: poeira
vermelha, céu pesado de tempestade chegando, praça de cidadezinha e mata/rio.
Leitura acima de detalhe: com 40 inimigos e um tornado na tela, o jogador e
a telegrafia dos ataques continuam óbvios. Original sempre — nenhuma
referência visual copiada de outro jogo.

## Paleta

- **Base (hipótese a fechar com amostras da tela atual):** terra vermelha e
  ocre no chão, verde seco da mata, azul-esverdeado do rio, céu de fim de
  tarde (laranja → roxo) nas telas de título/mapa.
- **Capítulo 1 — Praça e Estrada de Terra:** tons quentes e empoeirados,
  calçamento claro, telhados de barro.
- **Capítulo 2 — Mata e Rio:** verdes fechados, água escura com brilho,
  ponte de madeira; contraste maior para o jogador não sumir no verde.
- **Cores de sinal (fixas, nunca decorativas):** vermelho = perigo/telegrafia
  inimiga; verde-água = invencibilidade da esquiva; roxo = habilidade ativa;
  dourado = moeda/recompensa; branco = dano do jogador. Elite tem cor/ícone
  próprios por modificador (Veloz, Blindado, Explosivo, Líder).

## Silhuetas e personagens

- Jogador sempre o elemento mais legível: contorno escuro, cor distinta do
  chão dos dois capítulos, sombra elíptica embaixo de tudo que anda.
- Cada inimigo reconhecível pela silhueta a 390px: cão baixo e rápido,
  brutamontes largo, carcará com sombra no chão marcando o rasante,
  tocador de berrante com indicador de alvo prioritário.
- Chefes grandes e com barra de vida própria: Touro Bravo (massa e chifres),
  Carcará-Rei (asas abertas), Boitatá (serpente de fogo segmentada).
- NPCs com leitura imediata: Dona Cida (aliada), Seu Firmino (mascate com
  banca). Personagens jogáveis entregues na Fase 5: Peão da Fronteira,
  Benzedeira e Caçador de Vento — silhuetas distintas, mesma altura de
  leitura, cada um com passiva e falas próprias.
- Animação mínima por personagem na Fase 6: andar, atacar, apanhar, morrer.
  Sem boneco padrão de biblioteca; efeitos corporais usam as silhuetas do jogo.

## Telegrafia (regra de ouro)

- Todo ataque inimigo avisa antes: faixa/círculo/cone no chão enchendo,
  som próprio quando ajuda (latido do bote, berrante, vento do tornado).
- Tornado: 3s de aviso — céu escurece, som de vento, trajeto marcado no
  chão; coluna translúcida para não esconder quem está dentro.
- Apagão reduz visão sem esconder telegrafia. Toggle de tremida/clarões
  respeitado em tudo, inclusive escurecimento do tornado.
- Números de dano agregados e com teto; indicadores de fora da tela
  agrupados por direção com contagem, nunca 40 setas.

## Interface e tipografia

- HUD mínimo: vida, onda/nó e objetivo, moedas, combo, recargas (esquiva e
  habilidade). Botões de toque grandes (ATAQUE 88px, ESQUIVA 72px,
  HABIL. sem apertar os vizinhos), nada cobrindo o centro da ação.
- Fonte pixel legível em PT-BR com acentos corretos; nunca a fonte Patch
  Pixel (fora da licença MIT do pixelfx). Fallback de fonte declarado.
- Telas de escolha (arma, relíquia, mapa, comerciante) cabem em 390px sem
  rolar o essencial; família/raridade/conjunto legíveis num relance.
- Crédito visível: "Efeitos: pixelfx (patch-gg) · MIT" na tela inicial e na
  pausa, sempre.

## Som (direção para a Fase 6)

- Hoje: WebAudio gerado, mudo respeitado, sons por golpe/bicho/telegrafia.
- Fase 6 (hipótese): trilha original curta e loopável por capítulo (viola/
  percussão seca no Cap. 1, ambiente de mata/rio no Cap. 2), vento como
  instrumento do tornado, volume separado de música/efeitos. Nada de música
  com direitos de terceiros; origem de cada som registrada.

## Registro de assets

Cada asset/biblioteca entra numa lista com origem e licença antes de ir para
o jogo (hoje: pixelfx MIT; todo o resto, código próprio). Asset sem origem
clara não entra.
