# Relatório final — refatoração arquitetural (16/12/2026)

Escopo executado: auditoria completa → arquitetura modular de fonte com
build que remonta o `index.html` único → correções seguras de save →
otimizações mensuráveis por construção → regressão headless antes/depois.
**Sem publicar e sem commitar** (aguardando aprovação do Jefferson).
Gameplay, balanceamento, conteúdo, controles e identidade visual intactos.

## 1. Arquitetura antiga × nova

| | Antes | Depois |
| --- | --- | --- |
| Fonte | `index.html` único editado à mão (41.204 linhas) | `src/` com 51 módulos em `core/engine/world/entities/systems/ai/ui/data` |
| Publicado | o mesmo arquivo | `index.html` **gerado** por `tools/build.py` (mesmo arquivo único, mesma URL) |
| Ordem de execução | 21 blocos `<script>` históricos | idêntica — build preserva blocos e ordem; equivalência provada por diff |
| Save | v1, sanitize, cópia do corrompido | v1 igual + backup da última versão boa + recuperação + validação antes de gravar |
| Testes | hooks de debug, sem roteiro versionado | `tools/refatoracao-regressao.mjs` (14 cenários, paisagem+retrato) |

A estrutura sugerida na spec foi adaptada ao código real: só entraram
módulos com conteúdo real (nenhum vazio), e os nomes seguem os sistemas
que existem (ex.: `systems/colheita-arena.js` em vez de um
`QuestSystem.js` genérico). Mapa completo em `src/README.md` e inventário
sistema→módulo em `docs/refatoracao/auditoria.md`.

## 2. Arquivos criados

- `src/**` — 51 módulos (46 JS, 3 CSS, 2 HTML) + `src/README.md`.
- `tools/build.py` — build sem dependências (Python padrão), com
  `--check` de sincronia e validação de módulos.
- `tools/refatoracao-regressao.mjs` — regressão headless via CDP.
- `docs/refatoracao/auditoria.md` — inventário, dependências, problemas.
- `docs/refatoracao/relatorio-final.md` — este relatório.

## 3. Arquivos modificados

- `index.html` — agora gerado (2.653.894 bytes, 41.310 linhas; +0,22%
  pelos banners de módulo e pelas correções abaixo).
- `README.md` — seção Estrutura atualizada para `src/` + build.
- Dentro dos módulos, as únicas mudanças de comportamento são as do
  item 5; todo o resto é o código original movido sem alteração
  (provado: gerado pós-separação ≡ original, removidos os banners).

## 4. Sistemas refatorados

Todos os sistemas foram **separados** em módulos (fluxo, combate, IA,
chefes, campanha 15 mapas, exploração/chunks, 2.5D, Colheita/arena,
HUD/menus, áudio, entrada teclado/toque/Xbox, save/progressão, sprites,
renderização). Refatoração de lógica interna, só onde era segura e
provável: save, HUD, golpe corpo a corpo e culling (item 5). Nenhum
sistema foi reescrito, simplificado ou substituído.

## 5. Problemas encontrados e corrigidos

1. **Bug de save**: `spriteStyle`/`spritesNew`/`tutorialDone`/
   `landscapeLock` eram gravados pela UI mas derrubados pelo sanitize na
   carga — estilo de sprite, tutorial e trava de paisagem resetavam a
   cada abertura. Corrigido (`systems/save-system.js`).
2. **Save sem rede de segurança**: sobrescrita direta do save válido.
   Agora: valida o JSON novo antes de gravar (nunca sobrescreve válido
   com vazio/inválido), guarda `…-save-backup` da última versão boa e
   recupera dele se o principal corromper ou sumir. Export/import `FV1.`
   e schema v1 inalterados; apagar o save apaga o backup junto.
3. **DOM por quadro no HUD**: 5–6 `getElementById` por quadro removidos
   (cache `ui`).
4. **Alocações por quadro**: `map/join` da mochila, regex do objetivo
   transitório e `obstacles.slice().forEach(closure)` do golpe corpo a
   corpo trocados por laços/cache sem alocação, mesmo resultado.
5. **Culling faltante**: explosões, projéteis e tiros fora da câmera não
   são mais desenhados (margem generosa; nada muda na tela).

Encontrados e **não** mexidos (documentados na auditoria): 3 funções sem
referência (`camZoom`, `ecoCountCheck`, `ecoBalanceTable` — auditoria
manual), guardas `typeof` entre blocos, wrappers de encaixe dos modos.

## 6. Otimizações realizadas

As do item 5 (3–5), somadas ao que já existia e foi preservado: pools
(partículas/floaters/inimigos/draw items/sombras), grade espacial,
culling de obstáculos/props/inimigos/partículas/drops, chão em
cache/chunks LRU na exploração, qualidade adaptativa com histerese
(DPR/partículas), tetos de partículas/inimigos/floaters, HUD com escrita
só quando muda, resize coalescido, delta time com clamp (0,033s).

**Medição honesta**: no estresse headless de 40 inimigos (844×390, DPR 2,
renderização por software em CPU compartilhada), antes: 11–20 fps /
trabalho 27–30 ms por quadro; depois: 11 fps / 31–36 ms. A variância do
ambiente é maior que o efeito das otimizações — **não dá para declarar
ganho de FPS com esse instrumento**, e ele não representa o celular
(canvas por software × GPU). O ganho comprovável é por construção:
menos consultas ao DOM e alocações por quadro, e menos desenho fora da
câmera. Validação de fluidez continua sendo o teste no aparelho.

## 7. Testes executados

Regressão headless (`tools/refatoracao-regressao.mjs`, Chrome headless,
paisagem 844×390 e retrato 390×844, simulação declarada via hooks de
debug — não substitui jogar no aparelho), rodada **antes** (baseline) e
**depois** (2×), 14 cenários:

menu/boot · Nova Jornada · campanha (15 mapas) · configurações + toggle
de sprites (3 estados) · build · run clássica com semente fixa + combate
· chefe (onda 6) · campanha mapa 1 jogável · exploração + chunks + mapa
· EXPLORAR 2.5D · Colheita arena (intro→jogo, 3 rivais) · save
export/import (código inválido não apaga o válido) · estresse de 40
inimigos · retrato sem overflow · save corrompido recupera backup ·
zero erros de console (excluídos: fonte do Google sem rede no sandbox e
intervenção de `navigator.vibrate` do navegador headless).

Também: `tools/build.py --check` (index ≡ gerado) e diff de equivalência
pós-separação contra o arquivo original.

## 8. Testes aprovados e reprovados

- Baseline (antes): 13/14 — a falha era do roteiro/ambiente (fonte sem
  rede), não do jogo; chefe/campanha foram corrigidos no roteiro.
- Depois: **14/14 nas duas rodadas**, zero erros de console do jogo.
- Reprovados: nenhum. Não avaliado: FPS no aparelho real, controle Xbox
  físico, toque real (joystick/botões) — dependem do teste do Jefferson.

## 9. Funcionalidades preservadas

Tudo: 5 personagens, movimentação, combate/combo, armas/habilidades,
relíquias/fusões/evoluções, consumíveis, armas temporárias, inimigos/IA,
chefes e fases, campanha de 15 mapas, run clássica, Desafio do Dia,
exploração livre + 2.5D, Colheita/arena, eventos dinâmicos, missões
secundárias/secretas, economia/Poeira, conquistas, inventário/mochila,
save v1 + export/import `FV1.`, áudio sintetizado, controles de
teclado/toque/Xbox, câmera alta com pinça/roda, HUD compacto/completo,
menus em paisagem, toggle de sprites. Nenhum valor de dano, velocidade,
dificuldade, recompensa ou comportamento foi alterado.

## 10. Problemas pendentes (próxima fase, se aprovada)

1. Subdividir os módulos grandes (`entities/sprites-enemies.js` 6.993
   linhas; `systems/colheita-arena.js` 1.690; `dynamic-events` 1.327)
   por família/papel/evento.
2. Desfazer wrappers de encaixe e guardas `typeof` entre blocos, com
   testes por sistema (é a mudança de maior risco; não coube com
   segurança nesta rodada).
3. Decidir sobre as 3 funções sem referência e sobre build de publicação
   minificado (reduz o parse inicial; `src/` continua legível).
4. Teste no aparelho: fluidez com horda na câmera alta, toque, Xbox.

## 11. Instruções para publicação (quando aprovar)

1. Conferir: `python3 tools/build.py --check` e
   `node tools/refatoracao-regressao.mjs .` (14/14).
2. Commitar `src/`, `tools/build.py`, `tools/refatoracao-regressao.mjs`,
   `docs/refatoracao/`, `README.md` e o `index.html` gerado — o GitHub
   Pages serve o `index.html` como sempre, sem passo novo de deploy.
3. Atualizar o link compartilhável com o mesmo `index.html` gerado.
4. Daí em diante: editar em `src/`, rodar `python3 tools/build.py`,
   regressão, publicar. Nunca editar o `index.html` gerado à mão.
