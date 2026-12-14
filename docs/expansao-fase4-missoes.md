# Expansão Fase 4 — Missões e Recompensas

Entrega na branch `evolucao-visual` (main intacta até validação do
Jefferson). Preserva mecânicas, valores aprovados, animação procedural,
notificação de evento no canto e save v1 — campo novo só com migração
aditiva declarada (estatísticas de missões e snapshot da run ganham
campos que save antigo carrega como zero/vazio; provado em teste).

## MissionManager (em dados)
- Catálogo único `missionCatalog()`: principais lidas de `MISSION_DEFS`
  (sem duplicar), 11 secundárias de `SIDE_MISSIONS` e 4 secretas de
  `SECRET_MISSIONS`, cada uma com tipo, objetivo, progresso, recompensa
  e condição de falha/expiração.
- **1 secundária ativa por vez**, sorteada de forma determinística pela
  semente do nó + evento (Desafio do Dia igual para todo mundo), ligada
  ao evento maior do nó. Falhar/expirar nunca trava a run nem a missão
  principal; cancelar o evento (nó terminou, troca, fim de run) expira
  a secundária com motivo declarado.
- Resolução terminal única: recompensa creditada **uma única vez**
  (moedas, Poeira de Estrada, cura e/ou relíquia pendente).

## Secundárias jogáveis (11)
| Missão | Evento | Objetivo | Recompensa |
|---|---|---|---|
| ◆ Núcleo Intacto | Portal | Destruir o núcleo sem dano de descarga | 40 + 1 Poeira |
| ◆ Comandante Rápido | Invasão | Derrubar comandante/Imperador antes da última cápsula de grupo | 45 + 1 |
| ◆ Proteger a Estrutura | Invasão (defesa/escolta) | Vencer mantendo ≥70% da estrutura | 40 + cura 20 + 1 |
| ◆ Colosso Sem Acertar | Zumbis | Conter a infecção sem apanhar do Colosso | 45 + 2 |
| ◆ Manada Exterminada | Touro | ≥2 divisões e exterminar a manada | 50 + 2 |
| ◆ Cargas Tecnológicas | Todos | Coletar 3 cargas ⚡ durante o evento | 35 + 1 |
| ◆ Sem Dano do Evento | Meteoros/tempestade/contaminada/tesouro | Terminar sem dano do evento | 35 + cura 24 |
| ◆ Chuva a Favor | Meteoros/tempestade | Impactos do céu derrubarem 3 inimigos | 35 + 1 |
| ◆ Fora da Área | Contaminada | Derrotar os marcados sem pisar no círculo | 40 + 1 |
| ◆ Limpar o Tesouro | Tesouro | Derrubar todos os guardas antes do baú abrir | 45 + 1 |
| ◆ Lendário Vencido | Portal/invasão/touro | Vencer evento lendário → escolha de relíquia no fim do nó (se a run acabar antes, vira 35 moedas declaradas) | Relíquia |

Valores são hipóteses comparáveis aos opcionais de nó (20–24 moedas)
até a mão do Jefferson.

## Secretas (4, 1× por run, conquista permanente)
- ★ Vento Vingador: o tornado derrubar 4 inimigos num nó (45 + 2).
- ★ Pé no Chão: vencer um nó sem usar esquiva (40 + 2).
- ★ Cercado Quebrado: o touro quebrar 4 caixas/barris num nó (60 + 3).
- ★ Paciência Dimensional: deixar o portal fechar sozinho (50 + 2).
Na tela de conquistas, segredo bloqueado mostra "??? · segredo da
fronteira" com dica vaga — sem revelar nome nem condição. Ao cumprir,
notificação ★ no canto + recompensa + conquista.

## Interface (lição do print: nada de cartão no centro)
- Pílula de missão empilhada **sob** a notificação de evento no canto
  direito: expandida ao surgir/resolver (≈3,8s), encolhe para mínima
  (◆ nome · progresso), toque/Enter alterna. Telegrafia forma+cor:
  ◆ secundária, ★ segredo, ✓ cumprida, ✕ falhada, ◷ expirada.
- Resumo de missões (cumpridas/falhadas/expiradas com recompensa ou
  motivo) na tela de resultado do nó e no fim da run; histórico e
  estatísticas (secundárias ◆ / segredos ★) atualizados de verdade.
- Debug: forçar próxima secundária (cicla), cumprir, falhar, revelar
  segredo; `window.__game` expõe catálogo, snapshot e forçadores.

## Ajuste de viabilidade declarado (segredo do cercado)
O touro mutante e o Touro Alfa agora investem **através** de
caixas/barris (só obstáculo real bloqueia a linha), quebram também
perseguindo (não só investindo) e o raio de quebra subiu para `r+14`.
Sem isso o segredo era praticamente impossível (steering desviava das
caixas). Nenhum outro valor de gameplay mudou.

## Testes (headless, Chromium)
- Bateria Fase 4: **47/47**, zero erro de página — cada secundária
  cumprindo **e** falhando por mecânica real, secretas disparando
  (incl. negativo do Pé no Chão com esquiva), recompensa creditada 1×
  (núcleo: +140 moedas = 100 do evento + 40 da missão; +4 Poeira),
  expiração ao cancelar, relíquia entregue no fim do nó com fila de 2
  escolhas, determinismo de sorteio e do Desafio, save antigo v1 sem
  os campos novos carregando e migrando.
- Capturas 390×844 (pílulas empilhadas no canto, centro livre),
  844×390 e desktop.

## Gate
Fase 5 (novos mapas) aguarda aprovação do Jefferson — não avançar.
