# Fronteira Vermelha — Fase 2: HUD mobile (evolução visual/HUD)

Data: 2026-12-13 · Branch: `evolucao-visual` · `main` publicada intacta até validação do Jefferson no aparelho.
Spec: `evolucao-visual-hud.md` (estúdio) · Auditoria: `docs/auditoria-fase1-visual.md`

## Arquivos modificados
- `index.html` (único arquivo do jogo; +~15 KB de CSS/HTML/JS de apresentação)
- `docs/fase2-hud-mobile.md` (este relatório)

## Implementado
- **Topo (retrato):** duas linhas — vida + escudo (barra própria sempre visível, número exato)
  + moedas/habilidade em chips e pausa/mudo (52px) na 1ª linha; selo
  `CAP.1 PRAÇA · RESTAM n` / `CAP.1 · ONDA n/5 · RESTAM n` + objetivo em largura cheia na 2ª.
  Véu escuro no topo para leitura sobre chão claro. Safe areas (notch/laterais/baixo) respeitadas.
- **Topo (paisagem 844×390):** uma linha compacta; objetivo ao lado do selo; barra de chefe e
  de defesa abaixo do topo, com nome em fundo legível.
- **Centro livre:** indicadores fora da tela nunca nascem atrás da HUD nem dos controles;
  elite/chefe ganham losango + nome (forma+cor), grupo preparando golpe ganha seta vermelha
  com "!", berrante mantém rótulo; rótulos não cortam nas bordas.
- **Joystick:** base com cruz-guia, zona morta tracejada, knob de terra com centro vermelho,
  estado ativo acende a base. Mesma zona, mesmo cálculo, mesmos IDs.
- **Ações:** ataque 88px / esquiva e habilidade 68px (retrato), anel de cooldown que preenche
  nos três botões, segundos restantes na esquiva (décimos) e na habilidade, pulso ao ficar
  pronta (já existia, mantido).
- **Combo:** chip junto aos botões (retrato/paisagem) com `COMBO 2/3` / `COMBO ×1,6`, losangos
  e barra da janela; no desktop segue no canto da vida.
- **Dano no jogador:** vinheta vermelha nas bordas proporcional ao golpe + tremida da barra de
  vida; escudo que segura tudo = vinheta teal; vida ≤28% pulsa na barra. Reduced-motion e
  `reducedFx`: véu fraco, sem tremida/pulso.
- **Debug:** painel de teste não intercepta toques quando há tela do jogador aberta
  (achado da Fase 1 em 390×844).

## Preservado
Mecânicas e valores (dano/vida/cooldown/preço/desbloqueio), save `fronteira-vermelha-save` v1
e export/import `FV1.`, IDs da HUD/botões, teclas, áudio, crédito pixelfx MIT, PT-BR,
painéis de seleção roláveis com botão fixo no rodapé. Desktop >860px sem redesenho
(só escudo/feedback de dano) — HUD desktop é a Fase 3.

## Testes executados (Chromium headless, VM sem GPU — não é o aparelho do Jefferson)
- Capturas reais de gameplay com escudo/combo/cooldown/dano/elite fora da tela:
  390×844, 390×700, 844×390, 1280×800 (desktop sem regressão), chefe 844×390,
  defesa 390×844, build e mapa 390×844. Sem corte de botão, sem rolagem lateral.
- Toque simulado nos 3 tamanhos mobile: joystick arrasta e move o jogador e reseta ao soltar;
  ataque, esquiva, habilidade, pausa (abre/fecha) e mudo (alterna) funcionais.
- Save: exporta `FV1.`, importa de volta, chave presente.
- Reduced-motion emulado: vinheta sem transição e fraca, barra de vida sem pulso.
- Console: zero erro de JS (único recurso falho: Google Fonts pelo túnel da VM; no aparelho carrega).
- Estresse 40 inimigos 390×844: medições 45,5 e 41,9 FPS; A/B alternado contra o arquivo
  original no mesmo ambiente: original 44,9/36,5 (média 40,7) × novo 40,5/45,3 (média 42,9).
  Variância headless alta — sem evidência de regressão; a linha de base da Fase 1 (47,5)
  não se reproduziu nem no original nesta rodada.

## Problemas encontrados e corrigidos na fase
Pausa/mudo caíam para a 2ª linha no retrato (grade), combo largo demais, rótulo de seta
cortado nas bordas, seta atrás do joystick/combo, seta do chefe sobre a barra do chefe.

## Problemas ainda existentes (fora do escopo, registrados)
- `assets/icon-192.png` ausente no repo e fonte via Google Fonts: Fase 6.
- Performance 60/80 inimigos: Fase 7. Sprites: Fase 4. Cenários: Fase 5. Menus: Fase 6.
- Banner de título do nó pode sobrepor o objetivo por ~2s (comportamento anterior, fonte real
  é mais estreita que o fallback do teste).

## Como testar
Abrir a prévia do artefato (ou esta branch) no celular, retrato e paisagem: entrar num nó de
combate, apanhar com e sem escudo, usar esquiva/habilidade e olhar anel+segundos, montar combo
de 3 golpes, deixar um elite fora da tela e conferir o losango com nome, pausar e mutar.
Gate: Fase 3 (HUD desktop) só com aprovação do Jefferson.
