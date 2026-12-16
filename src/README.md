# src/ — código-fonte modular do Fronteira Vermelha

O jogo publicado continua sendo **um arquivo só** (`index.html`, servido
pelo GitHub Pages e pelo link compartilhável). Este diretório é a fonte:
edite o módulo, rode o build, e o `index.html` é remontado.

```bash
python3 tools/build.py          # gera ../index.html a partir de src/
python3 tools/build.py --check  # falha se index.html estiver dessincronizado
node tools/refatoracao-regressao.mjs .   # regressão headless (simulação)
```

## Regras da casa

1. **A ordem do `MANIFEST` em `tools/build.py` é a ordem de execução.**
   Os módulos são trechos contíguos dos 21 blocos `<script>` históricos e
   compartilham o escopo global (`G`, `SAVE`, `ui`, `ctx`…). Não reordene
   módulos nem blocos sem rodar a regressão completa: modos novos se
   encaixam envolvendo funções anteriores (`_arenaUpdate` etc.), então a
   ordem faz parte do comportamento.
2. **Um sistema, uma implementação.** Nada de duplicar sistema em dois
   módulos; se um modo precisa interceptar outro, o encaixe fica no módulo
   do modo (como Colheita/arena já fazem) e é comentado.
3. **Conteúdo em dados** (`data/`): inimigo/arma/relíquia novo é linha de
   tabela + comportamento/desenho pelo nome, como já era.
4. **Save é contrato**: chave `fronteira-vermelha-save`, versão 1, campos
   aditivos com sanitize/migração em `systems/save-system.js`. Campo novo
   precisa entrar no `defaultSave` **e** no `sanitizeSave` (foi assim que
   sprite/tutorial/paisagem se perdiam a cada abertura — ver auditoria).
5. Sem framework, sem dependência nova, Canvas 2D + JavaScript clássico.

## Mapa

| Pasta | Responsabilidade | Módulos |
| --- | --- | --- |
| `core/` | bootstrap/câmera/qualidade, áudio, laço principal, hooks de teste | 4 |
| `engine/` | animação procedural, entrada (teclado/toque/Xbox), fx, renderização | 8 |
| `world/` | mundo/obstáculos, mapa de nós, exploração (canon/conteúdo/chunks/2.5D/Fase 3 Mapa 1) | 8 |
| `entities/` | sprites por código (personagens, criaturas, clássicos) | 3 |
| `systems/` | fluxo, combate, eventos, missões, save, progressão, Colheita | 13 |
| `ai/` | IA de inimigos/chefes (prólogo, campanha, Fase 4) | 3 |
| `ui/` | head/body, CSS (base/telas/paisagem), HUD, menu/guia, mapa de exploração, debug | 9 |
| `data/` | balanceamento e tabelas de conteúdo | 4 |

Inventário completo sistema→módulo e dependências:
`docs/refatoracao/auditoria.md`. Resultado da rodada:
`docs/refatoracao/relatorio-final.md`.

## Próximas subdivisões (quando houver rodada para isso)

- `entities/sprites-enemies.js` (6.993 linhas) por família anatômica;
- `systems/colheita-arena.js` e `systems/dynamic-events.js` por papel/evento;
- desfazer wrappers e guardas `typeof` com testes por sistema;
- build de publicação minificado (opcional, decisão do Jefferson).
