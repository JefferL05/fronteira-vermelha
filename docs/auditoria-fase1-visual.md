# Fronteira Vermelha — Auditoria Fase 1 (evolução visual/HUD)

Data: 2026-12-13 · Spec: `evolucao-visual-hud.md` · Repo: JefferL05/fronteira-vermelha
Online: https://jefferl05.github.io/fronteira-vermelha/ · Main auditada: `cf23de1`

## Backup
- Branch `backup/pre-evolucao-visual` criada da main (`cf23de1f783358fa4c8f581594d82a3414914874`).
- Branch de trabalho `evolucao-visual` criada da main; merge só após validação do Jefferson.
- Tag `v1.0-pre-visual`: o conector GitHub não tem ferramenta de criar tag (só listar/ler) — não criada.
- Backup local datado: `~/workspace/fronteira-vermelha-repo-backup-2026-12-13/` com `SHA256SUMS.txt`
  (index.html sha256 `2163eecf…9541c6e2b`).

## Estrutura real
- Monólito: `index.html` 440.357 bytes / 8.734 linhas, 1 bloco CSS, 9 blocos `<script>`,
  278 funções, 152 IDs de DOM. `assets/pixelfx.js` (bundle MIT). README, LICENSE MIT,
  docs/ (game-brief, art-bible, qa-plan, launch-checklist). Sem build, sem package.json.
- Dependências externas em runtime: Google Fonts (Press Start 2P + Sora) via CDN;
  `assets/icon-192.png` referenciado 2× mas **ausente do repo** (favicon 404 provável).
- Licenças: jogo MIT (Jefferson Vargas Lopes); pixelfx MIT (Patch/Hugo Duprez) com aviso no arquivo
  e crédito na tela inicial/pausa. Fontes Google sob OFL (via CDN, não embarcadas).

## Gameplay (conferido no código, via tabelas expostas em `window.__game`)
4 armas (+8 evoluções), 3 habilidades, 30 relíquias, 5 famílias, 5 fusões, 9 entradas em ENEMIES
(docs falam 8 tipos comuns; a 9ª é entrada extra na tabela), 4 elites, 4 capítulos em dados
(2 jogáveis, 3–4 "em breve"), 3 chefes, 10 definições de missão, 12 tipos de nó, 6 modificadores
diários. Sistemas: combo/hit-stop/esquiva, hordas por orçamento (teto 40 + fila), tornados,
mapa com bifurcações, comerciante, descanso, eventos, desafio diário com semente, conquistas,
estatísticas, histórico, desbloqueios (Poeira de Estrada), áudio WebAudio por código.
Nenhum valor foi alterado nesta fase.

## HUD atual
- Topo: vida (`hpFill/hpNum`), esquiva (`dodgeFill`), combo (`comboRow/comboBarFill`), moedas
  (`coinNum`), habilidade (`abilityRow`), onda (`wavePill`), objetivo (`objective`), barra de chefe
  (`bossWrap`), defesa (`defenseWrap`), banner, botões mudo/pausa.
- Toque: `touchControls` com `joyZone/joyBase/joyKnob` (esquerda) e `btnAttack/btnDodge/btnAbility/btnTalk`
  (direita). Teclado: WASD/setas, J/Espaço, K/Shift, L, E, números nas telas de build, F2/crase debug.
- Telas (overlays `.panel`): início, build, comerciante, relíquias, mapa, escolha, resultado, pausa,
  fim, meta/desbloqueios, conquistas/histórico, configurações, confirmação, diálogo, toast, debug/tweak.
- CSS: variáveis de paleta (`--terra --poeira --mata --rio --perigo --cura --habilidade --ouro`),
  media queries 860px/640px/paisagem max-height 480px, `safe-area` (23 usos), reduced-motion (6).
- Achado: com `?debug`, o painel de debug intercepta cliques sobre o botão "ABRIR O MAPA" em 390×844
  (só afeta teste, não o jogador; registrar para a Fase 2 não piorar).

## Save
- Chave `fronteira-vermelha-save`, `SAVE_VERSION = 1`, migração da melhor pontuação legada do Desafio,
  cópia `…-corrompido` em corrupção, `sanitizeSave/sanitizeRunSnapshot` na leitura.
- Export/import por código prefixo `FV1.` (base64 UTF-8), importação validada por sanitize;
  apagar com confirmação. Contrato: não trocar chave/versão sem migração; não executar HTML de save
  (36 usos de innerHTML no código — auditar na Fase 6 quais recebem dado de save).

## Renderização/animação
- Canvas único `#cv`, `requestAnimationFrame`, DPR considerado (1 uso), cache de chão
  (`buildGroundCache/drawGroundCached`), grade espacial de inimigos/obstáculos, pooling de FX,
  teto adaptativo de efeitos, indicadores fora da tela, `visibilitychange` presente,
  `imageSmoothing` controlado. Desenho por funções `draw*` por entidade (jogador, NPC, 8+ inimigos,
  chefes Carcará-Rei/Boitatá, tornado, projéteis, pickups, missões).

## Linha de base (simulação declarada)
Ambiente: Chromium headless (Playwright, VM Linux, sem GPU) servindo a cópia local — **não é o
aparelho do Jefferson**; números servem de comparação antes/depois no mesmo ambiente.
- Capturas em `auditoria-fase1-capturas/`: início/build/mapa em 390×844, 844×390, 1280×800 +
  gameplay com estresse de 40 em 390×844 (10 PNGs).
- Estresse via debug (`__game.stress(n)`, 3s de rAF): 40 inimigos = 47,5 FPS (21,0 ms/quadro);
  60 = 25,5 FPS (39,2 ms); 80 = 17,3 FPS (57,7 ms). Acima do teto de jogo (40) degrada forte —
  alvo da Fase 7, sem sacrificar combate.
- Console: zero erro de JS; único recurso falho foi a fonte do Google (túnel da VM bloqueado) —
  no aparelho real ela carrega; registrar dependência de rede para a Fase 6/7 (embarcar ou fallback).

## Divergências doc × código
1. `assets/icon-192.png` referenciado e ausente (docs falam em ícone entregue na Fase 6 do jogo).
2. ENEMIES tem 9 entradas; docs/README falam 8 tipos.
3. Workflow `.github/workflows/pages.yml` existe local, não está no repo (permissão) — Pages publica
   por branch; docs de lançamento devem refletir isso.
4. Fonte externa via CDN não citada no README (jogo "sem instalar", mas depende de rede p/ fonte).

## Riscos por fase
- F2 HUD mobile: quebrar IDs/classes usados pelo JS (152 IDs), joystick/toque, safe-area, paisagem;
  painel debug sobre botões. Mitigar: manter IDs, testar 390×844/390×700/844×390.
- F3 HUD desktop: layout próprio sem duplicar lógica de HUD; atalhos visíveis sem roubar teclas.
- F4 Sprites: silhueta/telegrafia forma+cor, performance de desenho por entidade, reduced-motion.
- F5 Cenários/efeitos: cache de chão invalidado por capítulo, colisão × decoração, teto de FX.
- F6 Menus: fluxos de build/comerciante/mapa, rolagem de painéis e botão fixo (bug já corrigido uma
  vez), innerHTML com dado de save, fonte/ícone.
- F7 Otimização/QA: 60/80 inimigos hoje a 25/17 FPS headless; qualidade reduzida sem mudar valores;
  regressão completa + aparelho real do Jefferson como prova final.

## Contratos que não podem quebrar
Save (chave/versão/migração/export-import), IDs da HUD e botões de toque, teclas, valores de
balanceamento/preços/desbloqueios, crédito pixelfx MIT, PT-BR, debug/tweak fora do caminho do jogador,
main publicada intocada até validação (trabalho em `evolucao-visual`).

## Gate Fase 2
Pronto para aprovação do Jefferson: backup feito, linha de base registrada, riscos mapeados.
Fase 2 = HUD mobile na branch `evolucao-visual`, sem publicar na main.
