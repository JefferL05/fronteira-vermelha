# Fronteira Vermelha

Roguelike de ação top-down em pixel art, em português, jogável no celular e
no desktop direto do navegador — sem instalar nada.

**Jogue online:** https://jefferl05.github.io/fronteira-vermelha/

Na fronteira entre Ponta Porã e Pedro Juan, hordas de bichos e lendas tomam
a praça e a mata — e o céu, de vez em quando, desce em redemoinho. O tornado
não escolhe lado: machuca você, mas também pega a horda. Atrair os bichos
para dentro do vento é tática de verdade.

## Como jogar

**Celular (retrato ou paisagem):**

- Joystick virtual à esquerda para mover.
- Botões **ATAQUE**, **ESQUIVA** e **HABIL.** (habilidade ativa) à direita.
- Toque nos cartões para escolher personagem, arma, relíquias e compras.

**Teclado:**

| Tecla | Ação |
| --- | --- |
| `WASD` ou setas | Mover |
| `J` ou `Espaço` | Atacar (combo de 3 golpes) |
| `K` ou `Shift` | Esquivar (com invencibilidade curta) |
| `L` | Habilidade ativa |
| `E` | Falar / interagir |
| `1`–`4`, `5`–`7`, `8`–`0` | Escolher arma, habilidade e personagem nas telas de build |

## O que tem no jogo

- **Run com mapa:** monte a build, escolha a rota num mapa de nós com
  bifurcações (combate, elite, comerciante, descanso, evento com risco
  declarado) e atravesse **2 capítulos**:
  - **Capítulo 1 — Praça e Estrada de Terra:** Touro Bravo como mini-chefe e
    o **Carcará-Rei** fechando, com rasantes telegrafados e revoada.
  - **Capítulo 2 — Mata e Rio:** rio com ponte, Guardião da ponte e a
    **Boitatá**, serpente de fogo com rastro que queima e baforada em cone.
- **Missões variadas** com objetivo sempre no HUD: sobreviver, defender
  estrutura, caçar elite que foge, coletar cargas, escoltar carroça e fugir
  do vento — cada nó com objetivo opcional e recompensa.
- **Builds:** 4 armas (Facão, Laço, Estilingue e Enxada, cada uma com
  evoluções), 3 habilidades ativas (Grito de Fronteira, Redemoinho de Bolso
  e Benzimento) e **30 relíquias em 5 famílias** — Vento, Fogo, Ferro,
  Poeira e Benzimento — com bônus de conjunto (2 e 4 da mesma família) e
  5 fusões. Dá para trocar, banir ou pular a escolha, e o **Seu Firmino, o
  mascate**, vende relíquias e cura no caminho.
- **3 personagens:** Peão da Fronteira, Benzedeira e Caçador de Vento, cada
  um com passiva e falas próprias (os dois últimos desbloqueiam jogando).
- **Hordas e tornados:** ondas por orçamento de ameaça, 8 tipos de inimigo
  com telegrafia legível (forma + cor), elites e 6 hordas especiais.
  Redemoinho e Tornado vêm com aviso de 3 segundos e trajeto marcado no
  chão — e atingem os inimigos também.
- **Progressão:** Poeira de Estrada entre runs com 7 desbloqueios, 16
  conquistas, estatísticas, histórico das últimas runs, continuar a run de
  onde parou e **Desafio do Dia** com modificadores declarados.
- **Arte e áudio por código:** pixel art desenhada em canvas, trilha de
  viola/baixo/percussão que muda por clima (menu, capítulos e chefe) e
  ambiência de vento e rio, tudo gerado via WebAudio. Nada toca antes do
  primeiro toque.

O progresso fica salvo **no seu aparelho** (armazenamento local do
navegador). Dá para exportar e importar o save por código nas configurações.
Limpar os dados do navegador apaga o save.

## Estado do projeto

Desenvolvimento por fases, cada uma aprovada antes da seguinte:

| Fase | Conteúdo | Estado |
| --- | --- | --- |
| 0 | Protótipo jogável (praça, combo, esquiva, chefe) | Entregue |
| 1 | Combate e game feel (hit-stop, telegrafia, elites) | Entregue |
| 2 | Hordas, inimigos novos e tornados | Entregue |
| 3 | Builds: armas, habilidade, relíquias, fusões, comerciante | Entregue |
| 4 | Mapa de nós, capítulos, missões, chefes e Desafio do Dia | Entregue |
| 5 | Save, meta-progressão e 3 personagens | Entregue |
| 6 | Arte, áudio e identidade (nome definitivo: Fronteira Vermelha) | Entregue |
| 7 | Publicação (rota e preço a decidir) | Não iniciada |

Capítulos 3 e 4 existem só em dados, como "em breve". Este repositório guarda
o estado atual pós-Fase 6; cada fase aprovada vira um novo commit e o site
atualiza sozinho.

## Estrutura

- `index.html` — o jogo inteiro (HTML, CSS e JavaScript clássico, sem build).
- `assets/pixelfx.js` — seleção de efeitos em pixel art (ver créditos).
- `docs/` — documentos do projeto: `game-brief.md`, `art-bible.md`,
  `qa-plan.md` e `launch-checklist.md`.

Para rodar localmente, basta abrir o `index.html` no navegador ou servir a
pasta com qualquer servidor estático.

## Créditos

- Jogo, arte e música: **Jefferson Vargas Lopes**.
- Efeitos em pixel art: [pixelfx](https://github.com/patch-gg/pixelfx), de
  patch-gg, sob licença MIT — o aviso de copyright e a licença estão
  mantidos no cabeçalho de `assets/pixelfx.js`.
- Método de trabalho (referência, sem código copiado):
  [Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios)
  e OpenGame, adaptados como processo de brief, QA, balanceamento e
  checklist de lançamento; engenharia de contexto adaptada de
  [Agent-Skills-for-Context-Engineering](https://github.com/muratcankoylan/Agent-Skills-for-Context-Engineering).

## Licença

MIT — veja [LICENSE](LICENSE). O arquivo `assets/pixelfx.js` mantém a
licença MIT própria dos autores originais.
