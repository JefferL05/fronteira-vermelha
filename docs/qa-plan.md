# Fronteira Vermelha — Plano de QA

_13/12/2026. Método adaptado de Donchitos/Claude-Code-Game-Studios (MIT):
classificar por Lógica/Integração/Visual/UI, smoke enxuto, regressão com
semente fixa. Simulação é sempre rotulada como simulação; bot não prova mão
humana nem FPS de aparelho real._

## Caminhos críticos (regressão sempre)

Início → escolher arma/habilidade → diálogo Dona Cida → mapa → nó de missão
→ relíquia → comerciante/descanso/evento → chefe → vitória e derrota →
reinício limpo. A partir da Fase 5: save preservado entre sessões e nunca
apagado sem confirmação explícita.

## Smoke (toda entrega, rápido)

- Abre sem erro de console; JOGAR entra no gameplay; pausa/mudo funcionam.
- Toque (joystick, ATAQUE, ESQUIVA, HABIL.) e teclado (WASD, J/K/L/E).
- Uma derrota e um reinício limpo (build/moedas zeram; save, quando existir,
  não zera).
- Capturas retrato 390px e desktop; paisagem 844×390 quando a ferramenta
  permitir — se não capturar, declarar "não avaliado", não omitir.

## Por tipo de teste

- **Lógica (unitário, sem desenho):** cada relíquia muda número/comportamento
  (nenhuma morta), bônus de conjunto 2/4, fusões substituem o par, hooks
  (queimadura, escudo, revivência, aura de elite), orçamento de ameaça soma
  exato, teto de 40 + fila, trocar/banir/pular, comerciante sem moedas
  desabilita de verdade, pool esgotado não trava.
- **Integração (bot jogando):** run completa dos capítulos; cada tipo de
  missão vencível e perdível (defender caindo = derrota explicada);
  objetivos opcionais cumpridos e falhados contados; chefes mortos com
  fases 66%/33% observadas; Desafio do Dia determinístico (mesma semente =
  mesma rota/modificadores em 2 execuções).
- **Visual/UI:** pior caso (horda cheia + tornado + HUD) sem sobreposição em
  390px; telegrafia legível; telas de escolha/mapa/comerciante cabem;
  alvos de toque ≥48px; reduced-motion liga o modo reduzido.
- **Performance:** estresse 40/60/80 inimigos, horda + tornado + efeitos de
  build; registrar fps e ms/quadro com o ambiente declarado (headless).
  Número que vale: FPS medido pelo Jefferson no aparelho, via painel debug.

## Balanceamento (3 níveis, toda fase com combate/economia)

1. Habilidoso vence (tempo, vida final, dano sofrido registrados).
2. Fraco sofre (vence machucado ou cai no chefe — nunca vence mais fácil
   que o habilidoso; face-tank é bug de balanceamento).
3. Parado perde rápido (onda 1).
Mais: tempo-para-matar horda padrão por arma; builds distintas vencendo;
moedas ganhas vs. preços/ralos; nenhuma família inútil ou obrigatória.

## Regressão com semente fixa

- Rejogar a run de referência (semente do Desafio do Dia ou semente fixa
  declarada) após cada fase e comparar nós/tempo/vida/moedas/opcionais.
- Mudança sem explicação = investigar antes de entregar.
- Bug corrigido ganha caso permanente; lista de casos cresce, nunca encolhe
  sem justificativa.

## Por fase (foco)

| Fase | Foco de QA |
|---|---|
| 5 Progressão | save/migração, desbloqueios sem grind, personagens vs. chefes/missões, estatísticas só com números reais |
| 6 Arte/áudio | legibilidade das silhuetas/telegrafia com arte nova, origem/licença de cada asset, mudo/volume, print reconhecível |
| 7 Publicação | build limpa da rota escolhida, página/capturas reais, checklist de lançamento, plano de patch |

## Cartão de entrega

Toda fase fecha com o cartão honesto da skill
`fronteira-vermelha-studio`: o que mudou, o que foi testado e como, o que
está quebrado/faltando, o que foi chute, decisão do Jefferson — e "ainda
não jogado por uma pessoa" enquanto o teste no aparelho não acontecer.
