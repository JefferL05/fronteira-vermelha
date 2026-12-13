# Fronteira Vermelha — Checklist de Lançamento (rascunho, Fase 7)

_Rascunho de 13/12/2026. Método adaptado de Donchitos/Claude-Code-Game-Studios
(MIT). **Nada aqui autoriza publicar**: rota, preço e qualquer custo/conta são
decisão do Jefferson, apresentada antes com valores e alternativa gratuita._

## Antes de qualquer rota (gate)

- [ ] Fases 5 e 6 entregues e aprovadas; nome definitivo e tom decididos.
- [ ] Capítulos do lançamento decididos (recomendação do Prompt v2: 2).
- [ ] Corte final (método `cut`/`scope-check`): lista do que fica de fora
      (caps. 3–4, Horda Infinita, EN, ranking online) aprovada item a item,
      congelamento de features e data-alvo — só se o Jefferson quiser vender.
- [ ] QA final: regressão da semente fixa, 3 níveis de balanceamento,
      retrato/paisagem/desktop, FPS no aparelho real registrado.
- [ ] Licenças conferidas: pixelfx MIT com crédito visível; origem de cada
      asset/som registrada; nada de terceiros sem licença compatível.
- [ ] Save local testado (não some, não corrompe, apagar só com confirmação);
      nenhum dado pessoal coletado sem necessidade declarada.

## Rota 1 — Web / itch.io (grátis, primeira)

- [ ] Build HTML5 limpa (zip) sem painel debug exposto ao jogador comum
      (debug só por parâmetro, se ficar).
- [ ] Página em PT-BR: descrição honesta, capturas reais de gameplay,
      trailer curto de gameplay real (sem encenação), controles e requisitos.
- [ ] Preço: gratuito ou "pague o que quiser" — **decisão do Jefferson**.
- [ ] Testar a build publicada no celular dele antes de divulgar.

## Rota 2 — Steam (só se ele aprovar o custo)

- [ ] Apresentar custo atual do Steam Direct, requisitos de página/build
      Windows e esforço — antes de qualquer compromisso.
- [ ] Avaliar migração para Godot **só** se o Canvas virar limite real;
      não reconstruir por moda.
- [ ] Página, capturas, trailer, preço em BRL — decisão do Jefferson.

## Rota 3 — Lojas mobile (depois, se fizer sentido)

- [ ] Contas de desenvolvedor (custos apresentados antes), políticas das
      lojas, teste fechado, ícone/loja em PT-BR.
- [ ] Empacotamento (ex.: Capacitor) testado em aparelho real.

## Dia do lançamento e depois

- [ ] Changelog/patch notes em PT-BR, honestos (o que mudou, o que quebrou).
- [ ] Canal de feedback simples; triagem de bugs com severidade.
- [ ] Plano de hotfix: corrigir, regressão da semente fixa, republicar —
      sem apagar save de ninguém.
- [ ] Medir só o que é real (downloads, avaliações); nada de número inventado
      em página ou rede social.
