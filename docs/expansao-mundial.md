# Expansão Mundial — aplicada aos 15 mapas

Pedido do proprietário ("aplica tudo", 2026-12-16): o que a Fase 3 fez
no Mapa 1 agora vale para os 15 mapas, **com aumento físico real da
área explorável**. Não publicado: aguarda aprovação (branch/PR e
publicação são feitos depois, com o ok dele).

## Dimensões reais (EXPLORAR e EXPLORAR 2.5D)

- Núcleo original intacto, nas mesmas coordenadas (save antigo válido):
  4800×3600 ou 3600×4800 conforme a orientação do bioma.
- Território novo: **+2400 a leste e +1800 ao sul**.
- Total por mapa: **7200×5400** (paisagem) ou **6000×6600** (retrato)
  — cerca de **2,3× a área** anterior. Escala conceitual a 800
  unidades/km: 9,0×6,75 km ou 7,5×8,25 km, com coordenadas no HUD,
  no mapa grande e na pausa.

## O que entrou (todos os 15 mapas)

1. **3 regiões de fronteira nomeadas por mapa** (leste, sul, sudeste)
   com identidade do bioma — ex.: Dunas do Sinal / Leito de Sílica /
   Torre da Queda (Mapa 2). Total: 8–9 regiões por mapa.
2. **Conteúdo proporcional, sem diluir**: +3 baús, +2 descansos,
   +2 registros, +15 patrulhas (território/patrulha/emboscada/noite +
   1 elite de fronteira) e perigos do bioma no território novo.
   Registros por mapa: 56 → 71, com os mesmos tetos de
   acordados/aggro (respiro preservado).
3. **Layout e geometria autorais por mapa** (`EXPLORE_FRONTIER_LAYOUTS`,
   dados por bioma, sem molde repetido): torre, boca do subterrâneo,
   portais, passagens do núcleo, baús, descansos, registros, patrulhas
   (posição/modo/rota), estradas, perigos e estruturas (anel quebrado,
   U, colunata, zigue-zague, corredor de paredes paralelas com
   aberturas desencontradas, cruz, blocos, escada) em posições
   intencionais diferentes nos 15 mapas — ex.: torre no sudeste do
   Mapa 2, no norte do Mapa 3, no sul do Mapa 4 e no núcleo do Mapa 1
   (original aprovada); portal anterior ora na borda oeste, ora na
   borda sul. Folga de POIs/registros/rotas/estradas/passagens sempre
   validada; arena original, chefes, mini-chefes, baú secreto e
   portão do atalho preservados.
4. **Passagens físicas** do núcleo para a fronteira (vão leste e sul
   no perímetro antigo, com estradas ligando regiões, torre, boca do
   subterrâneo e portais).
5. **Subterrâneo por mapa** no padrão do Túnel de Suprimentos, com
   nome, cores e planta próprios (3 plantas + espelho e posições de
   cristais/guardões/baú autorais por mapa; Mapa 1 mantém a planta
   original): Gruta do Casco, Estação Subterrânea, Caverna
   das Raízes Vivas, Galeria do Núcleo, Gruta de Gelo Azul, Túnel de
   Escória, Gruta da Maré Baixa, Câmara Funerária, Gruta do Lodo,
   Gruta Suspensa, Subsolo da Fábrica, Fenda Interior, Gruta dos
   Ossos, Cripta da Entidade. Entrada física, camada própria
   1920×1440, colisão/iluminação/minimapa próprios, 4 guardiões +
   1 guardião elite do bioma, 3 cristais, baú único, persistência.
6. **Torre de observação por mapa** (Mapa 1 mantém a original):
   revela névoa num raio de 1700 e marca POIs (baús/descansos/
   registros/subterrâneo/portais) no mapa grande e no minimapa 2.5D,
   salvo permanente, +2 Poeira na primeira vez.
7. **Interconexão caminhando**: portal de passagem no sudeste leva ao
   mapa seguinte e portal no sul volta ao anterior, sem sair da
   exploração (vale no EXPLORAR e no 2.5D). Só abre para mapa já
   desbloqueado na campanha — derrotar chefe explorando continua não
   desbloqueando o próximo mapa. Um mapa é carregado por vez.
8. **Persistência aditiva compatível** (save v1, ids intactos):
   posição exata em qualquer mapa (inclusive dentro do subterrâneo),
   destrutíveis, torre, subterrâneo, baú, guardiões derrotados,
   névoa/POIs revelados. Sanitização ampliada para o território maior
   (posições até 7600×7000, bits das novas regiões). Save antigo sem
   os campos migra com padrões vazios; export/import `FV1.` preservam.
9. **HUD/navegação**: região atual + coordenadas no objetivo, setas
   de borda para evento dinâmico, portal do próximo mapa e torre não
   ativada (quando a região já foi descoberta), mapa grande com
   torre/subterrâneo/portais e dimensões, pausa com território e
   estado da torre/subterrâneo. Sem sobrepor controles.

Performance: chunks LRU com culling (só a área visível é desenhada),
tetos de acordados/aggro inalterados, decor/props proporcionais à
área. FPS real no aparelho continua sendo a palavra final.

## Arquivos

- `src/world/explore-content.js`: conteúdo da fronteira dos 15 mapas
  (regiões, POIs, patrulhas, layout, gerador de geometria exclusiva).
- `src/world/explore-fase3.js`: sistema generalizado (escala, torre,
  subterrâneo, portais, persistência, desenho) — nomes `fase3*`
  mantidos por compatibilidade com hooks e save.
- `src/world/explore-world.js`: dimensões/regiões/POIs/estradas/
  perigos/registros da fronteira no def, região por retângulo,
  banner/pausa com dimensões.
- `src/systems/save-system.js`: limites de sanitização do território
  maior. `src/ui/explore-map.js`, `src/world/explore25.js`,
  `src/systems/explore-update.js`, `src/world/explore-chunks-render.js`:
  marcadores/HUD/setas genéricos por mapa.
- Novo: `tools/expansao-mundial-test.mjs`, capturas em
  `docs/expansao-mundial/`, este documento.
- `index.html` regenerado por `tools/build.py` (nunca editado à mão);
  sincronizado com o link de teste. **Sem commit, sem publicação.**

## Testes executados (headless real, Chromium)

- `node tools/expansao-mundial-test.mjs` — **19/19**: migração de
  save v1 antigo, dimensões reais dos 15 mapas, 8–9 regiões/71
  registros, flood fill alcançando regiões/baús/descansos/lore nos
  15 (baú/lore secretos atrás do bloqueador, como antes), **layouts
  distintos provados por assinatura** (menor distância média de
  POIs/patrulhas/passagens entre dois mapas: 0,063; geometria da
  fronteira com hash único nos 15; composição de patrulhas variando),
  torre e subterrâneo do Mapa 7, flood do subterrâneo nos 15 com
  spawn livre de parede, portal fechado sem desbloqueio e travessia
  ida/volta a pé, persistência de posição/destrutível após reabrir,
  2.5D com caverna/minimapa/portal, desktop (tecla E) e mobile
  retrato (botão ENTRAR, sem overflow), zero erros de console.
- `node tools/fase3-test.mjs` — **22/22** (regressão do Mapa 1).
- `node tools/refatoracao-regressao.mjs` — **14/14** (inclusive o
  estresse de 40 inimigos, 45 fps no headless desta máquina).
- `python3 tools/build.py --check` ok; `node --check` nos módulos
  editados ok.

Capturas: `docs/expansao-mundial/mapa2-fronteira-torre.png`,
`mapa2-portal-passagem.png`, `mapa7-subterraneo.png`,
`mapa-grande-expandido.png`, `mobile-retrato-subterraneo.png`.

## Limites honestos

- FPS/memória no aparelho seguem hipótese até o teste do Jefferson.
- O núcleo continua usando o molde canônico transformado por mapa
  (com geometria exclusiva nova por cima); redesenhar o núcleo inteiro
  de cada mapa seria outra rodada.
- Entrar no subterrâneo ou atravessar portal cancela evento dinâmico
  ativo, para não vazar âncoras entre camadas/mapas.
