# Expansão Avançada — Fase 1: Sistema de Eventos Dinâmicos

Entrega na branch `evolucao-visual`, sobre a HUD mobile da Fase 2 visual.
A `main` publicada não foi alterada. Portal, invasão alienígena, zumbis
robóticos e touro multiplicador **não** foram implementados nesta fase:
ficam registrados em dados como pontos de extensão desligados para as
Fases 2–3.

## Implementado

- `EventDirector` modular dentro do monólito atual, com tabela
  `DYNAMIC_EVENTS` em dados: id, nome, ícone, raridade
  (comum/incomum/raro/épico/lendário), peso, preparação, duração,
  objetivo, condição de encerramento, recompensa, capítulos e tipos de
  nó permitidos, dificuldade mínima e parâmetros próprios.
- Hordas especiais, redemoinho/tornado e elites existentes registrados
  como eventos legados (`scheduled:false`). O diretor reconhece esses
  sistemas para não sobrepor eventos maiores, sem duplicar spawner e sem
  alterar valores aprovados.
- Ciclo completo: plano por nó/onda → preparação telegrafada com alerta
  na HUD → evento ativo com objetivo, tempo, progresso e recompensa →
  encerramento com recompensa real ou falha sem recompensa → limpeza de
  zonas, marcas e inimigos do evento.
- No máximo um evento maior por nó/onda. Nunca durante chefe,
  mini-chefe, comerciante, descanso, evento de escolha, diálogo ou
  tornado ativo. Se uma horda especial legada ainda está na fila, o
  diretor espera; o tornado programado também espera o evento terminar.
- Posição válida: âncora fora de obstáculo e do rio, longe do jogador,
  da estrutura defendida, da carroça, da saída e da Dona Cida, com
  indicador de borda quando está fora da tela.
- Inimigos do evento são marcados, miram só o jogador e **não contam**
  para limpar a missão principal. Se o nó terminar antes do evento, a
  missão principal conclui normalmente e o evento encerra sem
  recompensa — ele nunca trava a progressão.
- Desafio do Dia determinístico: chance, tipo, instante e semente da
  âncora derivam da semente da run + nó, sem consumir o RNG de gameplay.
  A mesma rota oferece o mesmo plano de evento.
- Debug: botões para forçar meteoros, tempestade elétrica, área
  contaminada e tesouro guardado, botão para encerrar o evento e estado
  do diretor no painel (plano/ativo, fase, tempo e última decisão).
  Gancho de teste: `__game.forceDynamicEvent(id)`,
  `__game.endDynamicEvent()`, `__game.dynamicEvent`.

## Eventos jogáveis nesta fase

1. **Chuva de Meteoros** (comum): impactos telegrafados por 18s;
   atingem jogador e horda. Sobreviver paga 18 moedas + cura 18.
2. **Tempestade Elétrica** (incomum): descargas marcadas por 16s;
   atingem jogador e horda e atrasam inimigos. Sobreviver paga
   26 moedas + cura 18.
3. **Área Contaminada** (raro): zona que fortalece bichos dentro dela
   e machuca o jogador em pulsos; 5 bichos marcados para derrotar em
   38s. Paga 38 moedas + cura 24 + 1 de Poeira de Estrada.
4. **Tesouro Tecnológico Guardado** (épico): baú original por código,
   5 guardas e abertura por permanência junto ao baú em 42s. Paga
   60 moedas + cura 30 + 2 de Poeira de Estrada.

A dificuldade mínima sobe com camada do nó, capítulo e onda legada:
meteoros desde o início, tempestade a partir da dificuldade 2, área
contaminada da 3 e tesouro da 4.

## Preservado

Mecânicas e valores de combate, 4 armas, 3 personagens, 3 habilidades,
30 relíquias, famílias/fusões/conjuntos, inimigos, elites, tornados,
chefes, 2 capítulos, missões, mapa, comerciante, descanso, evento de
escolha, Desafio do Dia, conquistas, estatísticas, histórico,
desbloqueios, save local v1 com exportação/importação, áudio, controles
de teclado/toque, HUD mobile nova e pixelfx MIT. Nenhuma chave de save
nova; o estado do diretor vive só na partida.

## Desempenho

- Teto de 40 inimigos simultâneos respeitado: guardas/contaminados só
  nascem se houver vaga e esperam na fila interna do evento.
- Partículas reusam o pool e o teto existentes; qualidade reduzida e
  tier adaptativo cortam decoração dos eventos, nunca a telegrafia.
- Medição headless declarada (Chromium local, desktop 1280×800, 40
  inimigos de estresse): sem evento, trabalho médio de quadro de
  31,6 ms; com chuva de meteoros ativa, 30,9 ms — sem evidência de
  regressão de trabalho nesta sessão. O FPS absoluto do headless
  (24,0 → 17,0) é instável neste ambiente de CPU compartilhada e não é
  comparável à linha de base anterior de 47,5 FPS com 40 inimigos;
  o aparelho real continua sendo a prova de FPS.

## Testes executados (headless declarado)

Bateria automatizada no Chromium local, 19 verificações aprovadas:

- Cada evento novo do início ao fim: preparação com alerta visível →
  ativo → encerramento com recompensa e limpeza (moedas conferidas;
  poeira conferida em área contaminada e tesouro).
- Plano natural dispara sem debug no instante sorteado.
- Desafio do Dia: planos idênticos em duas execuções (defender,
  coletar, escoltar e elite), com plano não nulo em escoltar.
- Missão principal não interrompida: completar a coleta com o tesouro
  ativo conclui o nó e encerra o evento sem recompensa.
- Chefe em cena bloqueia evento maior.
- Save v1 carrega, exporta e importa sem perder poeira.
- 40 inimigos + evento sem estourar tetos de inimigos/partículas.
- Zero exceções de JavaScript e zero erros de console do jogo. A única
  falha de rede do ambiente foi a fonte do Google Fonts
  (`ERR_TUNNEL_CONNECTION_FAILED`), dependência já conhecida.
- Capturas reais do alerta ativo em 390×844, 844×390 e 1280×800,
  sem cobrir vida, objetivo, joystick ou botões; a barra de defesa
  desce enquanto o alerta está visível.

Não testado: aparelho Android real, ouvido humano nos sons novos e
balanceamento fino dos eventos em runs completas — hipóteses a validar
no teste do Jefferson.

## Como testar

1. Abra a prévia do artefato (a versão online da `main` não muda).
2. Jogue normalmente: em nós de combate/defesa/coleta/escolta/elite
   pode surgir o alerta de evento após alguns segundos.
3. Para forçar: abra o debug (`?debug` no endereço, F2 ou 5 toques no
   selo da onda) e use os botões **Evento: meteoros / tempestade
   elétrica / área contaminada / tesouro guardado**; **Encerrar
   evento** cancela sem recompensa. A linha de estado do painel mostra
   plano, evento ativo e última decisão do diretor.

## Gate

Fase 2 da expansão (portal tecnológico e invasões) aguardando aprovação
do Jefferson, junto com a validação da HUD mobile. Nada entra na `main`
sem essa validação.
