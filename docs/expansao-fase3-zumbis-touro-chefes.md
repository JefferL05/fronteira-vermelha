# Expansão Fase 3 — Zumbis Robóticos, Touro Multiplicador e Chefes

Entrega na branch `evolucao-visual` (main intacta até validação do Jefferson).
Preserva mecânicas, valores aprovados, save v1 (sem migração: conquistas
novas entram na tabela e saves antigos carregam igual), controles, HUD
mobile, eventos das Fases 1–2 e pixelfx (MIT). Arte e sons originais por
código, telegrafia forma+cor+rótulo, tetos de inimigos/partículas
respeitados, qualidade reduzida corta decoração (nunca o aviso).

## Apocalipse dos Zumbis Robóticos (épico, peso 8, dificuldade mínima 4)
- Alerta: `INFECÇÃO MECÂNICA EM ANDAMENTO`. Zona de infecção marcada com
  sucata e caveiras no chão; faíscas e olhos vermelhos em todas as classes.
- 4 ondas progressivas em dados (plano por onda, teto de 8 vivos do evento):
  básico (anda torto, tropeça, faísca, mordida), rastejante (baixo e rápido,
  bote curto), blindado (lento, placas, pancada em área, blindagem 0,72),
  explosivo (cola, acende pavio telegrafado de 0,85s e explode; também
  explode com telegrafia ao morrer), veloz (investidas curtas e longas) e
  **Colosso Mecânico** como miniboss na 4ª onda (400 HP, pancada em área).
- **Titã Infectado** (chefe do evento, 780 HP): barra com nome e fase,
  apresentação com banner, pancada em área telegrafada, carga telegrafada
  com atordoamento na parede, fases em 66%/33% (chama infectados com limite
  declarado — máx. 3 chamadas de 2 — e acelera). Derrubar paga recompensa
  única maior (125 moedas, cura 36, 5 de Poeira) + cura no chão + conquista
  "Vírus desligado". Estourar 110s perde sem recompensa.

## O Touro que se Multiplica (lendário, peso 6, dificuldade mínima 5)
- Touro mutante rápido que atropela com faixa telegrafada e cabeçada
  telegrafada de perto; **destrói caixas e barris** declarados ao atropelar
  (barraca, muro, poço e árvore ficam de pé).
- Divisão configurável e **limitada** (`BULL_SPLIT`): ao cair a 50% da vida
  divide em 2 menores — cada geração mais rápida (+18), com menos vida
  (×0,52), menor e batendo menos — até **3 gerações** e **teto de 8 touros
  vivos**. Sem multiplicação infinita (provado em teste: pico de 8 vivos e
  manada exterminável). Na última geração ou com teto cheio, morre normal.
- Variações jogáveis: **fogo** (rastro de fogo na investida e ao dividir),
  **elétrico** (descarga telegrafada ao dividir), **blindado** (placas,
  blindagem 0,72, mais lento) e **gigante** (maior e com mais vida; é a
  forma do Alfa e das divisões dele). Variante sorteada pela semente do nó.
- **Touro Alfa** (dificuldade ≥7, sorteio determinístico, ou debug): alerta
  `AMEAÇA ESPECIAL: TOURO ALFA`, 720 HP, barra/fases 66%/33%, investidas em
  cadeia (1→2→3), coice em área, divisões controladas nas fases (teto de 6
  touros vivos). Derrubar paga 140/36/5 + conquista "Rei do cercado".
  Manada comum contida paga 90/36/3 + conquista "Manada contida".

## Imperador Galáctico (invasão, dificuldade ≥7 ou debug)
- Evolução lendária do comandante: a cápsula de comando traz o Imperador
  (680 HP, coroa e manto, barra com nome/fase). Leque de plasma telegrafado
  (5→7→9 tiros por fase), corte corpo a corpo, guarda limitada nas fases
  (máx. 2 chamadas). Derrubar paga recompensa imperial (150/42/4) +
  conquista "Império em retirada". Abaixo da dificuldade 7, segue o
  comandante da Fase 2 sem mudança.
- Guardião Dimensional, Colosso (chefe) e Entidade do Vazio registrados em
  `EXPANSION_BOSSES` como `playable: false` para mapas/fases seguintes —
  não existem jogáveis ainda, sem fingimento.

## Integração
- Mesmo EventDirector/spawner: raridades no sorteio, nunca em
  chefe/comerciante/descanso, 1 evento maior por vez, inimigos do evento
  fora da contagem da missão, composição/variante/Alfa/Imperador semeados
  pelo plano do nó (Desafio do Dia determinístico).
- Chefes de evento têm barra/nome/fases próprios sem virar chefe de
  capítulo (não travam o nó nem a missão).
- Debug (F2 ou 5 toques no selo da onda): "Evento: zumbis robóticos",
  "Evento: touro multiplicador", "Chefe: Touro Alfa" e
  "Chefe: Imperador Galáctico".
- 4 conquistas novas reais e salvas no save v1 (sem migração).

## Balanceamento (hipóteses declaradas, simulação headless)
Valores em tabela comparáveis aos atuais (básico 58 HP, blindado 190,
colosso 400, Titã 780, touro 260→37 por geração, Alfa 720, Imperador 680).
Bots sem build (jogador base, só o evento, sem horda da missão junto):
habilidoso venceu os quatro cenários (zumbis 65s/92 HP, touro 16s/103,
Alfa 26s/120, Imperador 57s/89); fraco também venceu sofrendo mais no Alfa
(76 de dano) — variância alta por curas que caem. Na partida real entram
horda da missão junto e build do jogador; falta a mão do Jefferson para
calibrar. FPS headless com 40 inimigos + evento: ~60 (16,7ms/quadro
update+draw; simulação, não é o aparelho dele).

## Testes
35/35 headless: tabelas, divisão até o teto de 8 e exterminável, gerações,
caixa quebra/muro não, classes surgindo, Colosso, Titã/Alfa/Imperador
fases 2–3 e morte com recompensa e conquista, fora da contagem da missão,
cancelar limpa, save antigo/novo, determinismo por semente. Capturas
390×844 (horda zumbi e Imperador), 844×390 (touros divididos) e desktop
(Titã e Alfa) em `expansao-fase3-capturas/` no estúdio. Zero erro de
página (só a fonte do Google Fonts sem rede no ambiente de teste).
