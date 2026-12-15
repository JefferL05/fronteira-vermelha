# Ícones de UI próprios — kit casual da fronteira

## Por quê

Os pacotes Unity do Jefferson (GUI Casual Fantasy, Heat UI, Character
Auras 3) não baixam pelo navegador — a Asset Store só oferece "Open in
Unity" — e a EULA não permite arquivo cru (PNG/WAV) em repositório
público. Decisão dele: **desenhar ícones próprios nesse estilo**. Este kit
é arte original gerada por código, no mesmo clima (fantasia casual:
moldura de madeira/dourada, brilho de vidro, sombra, rebites), adaptado à
fronteira. Nenhum pixel copiado dos pacotes; licença limpa para o repo
público.

## O kit

Gerador: `tools/gen_icones_ui.py` (PIL, supersampling 4× → célula 48×48).

- **51 ícones** em atlas 8×7 (384×336, PNG quantizado ~37 KB), embutido no
  `index.html` como data-URI entre os marcadores `ICONES-UI`:
  consumíveis (bomba, garrafa, pimenta, véu), moedas, Poeira, coração,
  escudo; armas (facão, laço, estilingue, enxada + laser, choque, granada,
  explosão); famílias de relíquia (vento, fogo, ferro, poeira, benzimento,
  maldição, fusão, evolução); habilidades (grito, redemoinho, cura);
  mapa, descanso, comerciante, baú, conquista, configurações, som/mudo,
  pausa, voltar, play, cadeado; nós do mapa (combate, caçar, coletar,
  escoltar, elite, evento, mini-chefe, chefe), chave, portal, check,
  estrela.
- **5 auras** em atlas 5×1 (128×128, ~8,5 KB): círculo mágico verde
  (benzimento/escudo), círculo mágico roxo (maldição/suprema), chama
  (buff da pimenta), raio (choque/líder), poeira (véu). Desenhadas por
  código com glow; no jogo entram com blend aditivo (`lighter`), rotação
  lenta e **teto de 6 auras por quadro**; com efeitos reduzidos, sem
  rotação.

Regenerar e injetar:

```sh
python3 tools/gen_icones_ui.py --inject index.html
```

## Onde aparece (uso de verdade, não enfeite)

- **HUD**: escudo, moedas, habilidade, mochila (4 consumíveis), botões de
  som/pausa/mapa, pílula da arma temporária e botões de toque
  (ataque = arma atual/temporária, habilidade, esquiva = vento).
- **Build**: armas e habilidades; cadeado nos personagens bloqueados.
- **Relíquia e banca do Firmino**: ícone por família/consumível, preços e
  ações (cura, trocar, pular, sair) com ícone.
- **Mapa de nós**: ícone por tipo de nó + legenda; nó vencido ganha check.
- **Escolhas** (descanso/evento), **conquistas** e histórico, **Guia do
  Viajante** (armas, habilidades, consumíveis, famílias, nós, Poeira),
  **Poeira/desbloqueios**, **campanha** (chefe, cadeado, explorar),
  menu principal, jornada e todos os botões "voltar".
- **Canvas**: pickup de consumível/coletar/carga tecnológica e drop de
  arma temporária (com aura) usam o ícone do atlas.
- **Auras**: buff da pimenta (chama), véu (poeira), escudo de benzimento
  (círculo verde), relíquia de maldição equipada (círculo roxo sutil),
  suprema do chefe em preparo/execução (círculo roxo grande) e elite
  Líder (raio).

## Fallback e legibilidade

Se o atlas não carregar, `body.atlas-ok` nunca entra e o glifo/SVG de
reserva continua visível em cada lugar (testado). Tamanhos mínimos
pensados para celular: HUD 19–27 px, nós 25–30 px, cartas 44–54 px.
Valores, save e controles não mudaram — é só apresentação + sons de UI.

## Sons de UI

Os sons em camadas já existiam; agora consistentes: clique
(madeira/metal), **hover** novo (só mouse fino, teto de ~9/s, quase
sussurro), **confirmação** nova (clique + nota dourada) nos botões
principais/cartas/nós, e voltar com som próprio.

## Testes (headless, 390×844)

- Cobertura: 51/51 ícones, 5/5 auras, atlas e fallback conferidos.
- Telas fotografadas e conferidas: menu, jornada, build, HUD em jogo com
  buff/véu/escudo/maldição, arma temporária, relíquias, Firmino, escolha,
  Guia (combate/progressão), conquistas, Poeira, campanha e mapa de nós.
- Regressão: fluxo menu → build → mapa → nó em jogo, sem overflow
  horizontal em 390 px, zero erro de console do jogo (só a fonte externa
  sem rede no sandbox, pré-existente).
- Hipótese a validar no aparelho: legibilidade dos ícones menores no
  HUD e intensidade das auras com a horda cheia.
