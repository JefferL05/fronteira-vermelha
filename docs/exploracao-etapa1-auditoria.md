# Exploração livre dos 15 mapas — Etapa 1 (auditoria) + Etapa 2 (proposta)

Auditoria somente leitura do código publicado (index.html ~1,04 MB, pós-ecossistema 135 arquétipos). Nada do jogo foi alterado.

## 1. Como é hoje (medido no código)

### Dimensões e câmera
- **Mundo único para tudo: `WORLD = { w:1600, h:1200, margin:44 }`** — área jogável 1512×1112 px. Vale para prólogo, eventos e os 15 mapas de campanha: cada nó é uma arena desse tamanho.
- Câmera: `view` = tamanho da janela em px CSS (sem zoom lógico fixo). Celular 390×844 enxerga ~24% da largura e ~70% da altura da arena; desktop 1280×800 enxerga ~80%×67%. Câmera com mola + look-ahead, presa às bordas do mundo.
- Velocidade do jogador: **238 px/s** (Peão). Atravessar a arena: ~6,7 s na largura, ~5,0 s na altura, ~8,3 s na diagonal. Ou seja: hoje não há "viagem", há arena.
- Limite do mundo é margem invisível (`collides` retorna true fora de margin..w-margin) — exatamente a "barreira invisível" que a spec quer substituir por limite natural desenhado.

### Estrutura de um mapa de campanha hoje
- Campanha = mapa de nós (8 camadas com bifurcação) por bioma; cada nó abre uma arena 1600×1200 com missão (sobreviver/defender/coletar/destruir/caçar/escoltar/fugir/elite/mini-chefe/chefe), comerciante e descanso são telas.
- Layout da arena: `buildCampaignWorld` com 5 padrões de obstáculos (cruz, anel, corredores, espalhado por semente, fortaleza em U) rodando por `idx % 5` + anel destrutível no nó de chefe/mini-chefe. Props do bioma (`propType/propType2`), perigos persistentes por mecânica (lava/gás/gelo/corrente/esteira/portais em coordenadas fixas), destruição em 4 estados.
- Coordenadas **fixas assumindo 1600×1200** espalhadas: centro (800,600), hazards, arena do chefe (anel raio 430×330), decor (260 itens sorteados no retângulo), tufos, spawns. Este é o maior custo oculto da expansão: `WORLD` virar variável por modo e caçar os literais.
- Inimigos: fila de ondas por orçamento de ameaça, spawn em formação nas bordas ("edge"), teto **40 vivos** (`HORDE.maxAlive`) + fila. 135 arquétipos (5 comuns + 2 elites + 1 mini-chefe + 1 chefe × 15) com ficha centralizada, IA com token de ataque/cercar/proteger/fugir/emboscada/território já existentes do ecossistema.
- Eventos: EventDirector com eventos dinâmicos por nó (portal, invasão, zumbis, touro, meteoros etc.), 1 maior por vez, âncora válida longe do jogador.
- Ciclo ambiental: horário **por nó** (dia/entardecer/noite sorteado pela semente; cada mapa tem `tod` preferido), com iluminação dinâmica, partículas e paleta. Não há ciclo contínuo nem clima (chuva/neblina) ainda — tempestade elétrica existe como evento.
- HUD: sem minimapa (0 ocorrências); mapa existente é o de nós. Objetivo/missão no HUD, notificações de evento no canto.
- Save (`fronteira-vermelha-save`, v1 aditivo): `campaign {unlocked 1-15, completed[], prologueDone}`, run salva ao abrir o mapa de nós (build/moedas/vida/rota), Poeira, conquistas, estatísticas, configurações. Export/import `FV1.`.

### Performance atual relevante
- Cache de chão: canvas único do mundo inteiro (1600×1200 ≈ **7,7 MB** RGBA), redesenhado quando bioma/horário muda; só a janela visível é copiada por quadro.
- Grade espacial de inimigos (rebuild por quadro, células) e grade de obstáculos (128 px) — ambas já escalam para mundo maior sem mudar algoritmo.
- Qualidade adaptativa com DPR limitado, pooling de FX, tetos de partículas.

## 2. Viabilidade técnica de mundo maior

| Escala | Dimensão | Área | Travessia (largura) | Cache de chão ingênuo |
|---|---|---|---|---|
| Hoje | 1600×1200 | 1× | 6,7 s | 7,7 MB |
| **Proposta piloto** | **4800×3600** | **9×** | **~20 s** (diag. ~25 s) | 69 MB ❌ |
| Teto cogitável | 6400×4800 | 16× | ~27 s | 123 MB ❌ |

- **Cache de chão é o gargalo**: mundo 3× por eixo exige cache em **chunks** (ex.: blocos 800×600 gerados sob demanda, LRU de ~6 blocos ≈ 11,5 MB) ou desenho procedural por tile visível. Viável: o desenho do chão já é função determinística por semente/coordenada.
- **Entidades**: teto de 40 vivos continua; exploração usa **ativação por proximidade** (inimigos "dormentes" como registro leve — tipo/posição/estado — viram entidade só a < ~900 px e voltam a dormir a > ~1200 px, preservando vida/dano). IA por distância já existe parcialmente (token/território).
- **Colisão**: grade de obstáculos já é espacial; custo cresce com nº de obstáculos no mundo (centenas), não com área. Obstáculos destrutíveis precisam estado persistente por região na sessão.
- **Câmera/HUD/controles**: sem mudança estrutural; indicadores fora da tela já existem e ganham papel de bússola.
- **Riscos reais**: (1) literais 1600×1200/800/600 espalhados — mitigação: `WORLD` mutável por modo + auditoria de literais com teste de equivalência do modo atual; (2) missões de nó assumem arena fechada — exploração não deve reusar missão de onda sem adaptar objetivo; (3) balanceamento: jogador livre pode farmar/chegar forte demais ao chefe — mitigação: recompensa de exploração é lateral (Poeira/relíquia/cura), chefe territorial escala com o mapa; (4) save: estado de exploração precisa ser aditivo e pequeno (bitmasks/ids, não posições de tudo); (5) memória em Android fraco: chunks + teto de entidades + qualidade adaptativa já existentes; (6) inimigo preso em geometria nova: spawn só em pontos definidos validados por teste automático de alcançabilidade (flood-fill da região).

## 3. Proposta Etapa 2

### Escala alvo
- **4800×3600 px por mapa** (3× por eixo, 9× de área), 5 regiões por mapa (4–6 conforme bioma), travessia ~20 s sem parar, sessão de exploração de 8–15 min por mapa com descobertas. Mapas finais (13–15) podem ir a 5600×4200 se o piloto provar performance.
- Região ≈ 1600×1200 (o tamanho da arena atual): o mapa original vira **uma região preservada** dentro do mundo maior — "ampliar o terreno ao redor", como pede a spec.

### Modo: novo, sem apagar o atual (recomendado)
**Exploração como modo novo por mapa já desbloqueado**, ao lado da run de nós:
- Prós: zero risco ao conteúdo aprovado/save/progressão; piloto validável isolado; run de nós continua sendo a progressão oficial (desbloqueio sequencial); exploração é recompensa/revisita com descobertas próprias.
- Contras: duas formas de jogar o mesmo mapa (mitigação: identidade visual/regiões compartilhadas; chefe territorial é o mesmo chefe em arena aberta).
- Alternativa (substituir nós por exploração como progressão): mais "Elden Ring", mas quebra run salva, missões, comerciante/descanso de nó, Desafio do Dia e balanceamento — **não recomendada** sem o piloto provar que exploração sustenta a campanha. Decisão pode ser revista depois do piloto, com dados.

### Progressão dentro da exploração
- Entrar com build escolhida (mesma tela), vida/moedas da sessão; **pontos de descanso** (fogueira do bioma): curam, viram ponto de retorno ao morrer na exploração e marcador no mapa; morrer devolve ao último descanso mantendo descobertas, perdendo moedas da sessão (sem tocar Poeira/save da campanha).
- **Descoberta**: região nomeada ao entrar (banner discreto), baús (moedas/Poeira/relíquia/cura), registros de história (texto curto original), atalhos que abrem de um lado só (portão/ponte/escada), passagem secreta, criatura rara condicional.
- **Chefe territorial**: arena ampla natural na região final; derrotar rende Poeira + conquista + marca no mapa; **não** desbloqueia o próximo mapa (isso segue na run) — no piloto. Mini-chefe guarda região opcional com baú raro.
- Eventos do EventDirector reaproveitados como eventos de mundo com sinal visual/sonoro à distância (coluna de luz/som), alguns sem notificação.
- Ciclo: horário avança devagar durante a exploração (dia→entardecer→noite, ~4 min por fase) reusando iluminação/paleta; noite aumenta patrulhas e ativa a criatura rara. Chuva/neblina como clima de região no piloto só se couber sem prejudicar leitura.

### Mapa de exploração
- Tela de mapa (botão + tecla M + View do Xbox): regiões reveladas por descoberta (névoa no resto), posição do jogador, descansos, baús abertos, chefe/mini-chefe derrotados, marcador pessoal (1 toque coloca/remove). Pausa o jogo ao abrir (decisão simples e segura no celular).
- Save aditivo: `SAVE.explore[mapIdx] = { regions: bitmask, chests: [ids], shortcuts: [ids], rests: [ids], miniboss: bool, boss: bool, marker: {x,y}|null, lore: [ids] }` — pequeno, migra sem tocar no resto, export/import continua válido.

## 4. Mapa-piloto — Mapa 1: Zona Militar Abandonada (4800×3600)

Identidade preservada: depósitos explosivos, bombardeio telegrafado, entardecer, General Ferrugem, fauna do bioma (5 comuns/2 elites/mini-chefe/chefe do ecossistema).

```
        N  [5] PÁTIO DO GENERAL (arena aberta, chefe territorial)
           muralha rompida · depósitos · torres
   ┌──────────────────┬──────────────────┐
   │ [3] ARSENAL      │ [4] CAMPO MINADO │  ← regiões perigosas/opcionais
   │  soterrado       │  (elite + baú)   │
   │  (mini-chefe)    │                  │
   ├────────┬─────────┴────────┬─────────┤
   │ [2]    │  [1] BASE        │ atalho  │
   │ HANGARES│  (arena original│ (portão)│
   │ embosc.│   preservada)    │         │
   └────────┴─── descanso ────┴─────────┘
        S  entrada · caravana (evento) · descanso inicial
   Limites naturais: cerca de arame+torres (S), encosta de entulho (O),
   vala inundada (L), muralha (N). Sem barreira invisível.
```

- **[1] Base (centro-sul)** — a arena atual 1600×1200 preservada como região central: patrulha de 3 comuns em rota entre depósitos, descanso na entrada sul, tutorial implícito de descoberta.
- **[2] Hangares (oeste)** — corredores de estruturas, emboscada de comuns saindo de hangar escuro, baú com relíquia, passagem secreta atrás de depósito destrutível → registro de história.
- **[3] Arsenal Soterrado (noroeste)** — região opcional perigosa: **mini-chefe territorial** guarda baú raro (Poeira+relíquia); entrada estreita, arena interna ampla.
- **[4] Campo Minado (leste)** — bombardeio ambiental mais denso, **grupo de elite** (os 2 elites do mapa) defendendo baú; atalho (portão) que abre por dentro ligando de volta à Base.
- **[5] Pátio do General (norte)** — **General Ferrugem territorial** em arena aberta com depósitos destrutíveis e torres; suprema existente; recompensa Poeira+conquista.
- **Eventos**: caravana do Seu Firmino cruzando o sul (comércio fora de nó), portal dimensional com coluna de luz visível de longe, criatura rara noturna (elite solitário) perto da vala.
- **Distribuição**: ~55 registros de inimigos no mapa, nunca >40 vivos; patrulhas em rota, territórios por região, spawn só em pontos definidos fora da vista.
- **Validação do Jefferson no celular (antes dos outros 14)**: atravessar sem travar em geometria; FPS estável andando e lutando; mapa de exploração legível; descanso/morte/retorno; mini-chefe e chefe em arena aberta; descoberta/atalho/baú funcionando; save de exploração persistindo ao fechar/abrir; sensação de "mundo" vs "arena grande" (o critério subjetivo que decide a expansão).

## 5. Esforço estimado (etapas 3–11) e reaproveitamento

| Etapa | Esforço | Reaproveita |
|---|---|---|
| 3 Expansão física (WORLD variável, chunks de chão, regiões em dados) | Alto | desenho de chão por semente, props/destruição |
| 4 Colisões/movimentação (limites naturais, alcançabilidade) | Médio | grade de obstáculos, collides |
| 5 Inimigos/patrulhas (registros dormentes, ativação) | Alto | 135 arquétipos, IA token/território/fugir |
| 6 Segredos (baús/atalhos/lore/descanso) | Médio | recompensas, fogueira, destruição |
| 7 Eventos de mundo | Baixo-médio | EventDirector inteiro |
| 8 Chefes territoriais/arenas | Médio | chefes/supremas/mini-chefes existentes |
| 9 Mapa de exploração | Médio | UI de mapa de nós como referência |
| 10 Otimização | Médio | qualidade adaptativa, pooling, tetos |
| 11 Testes (exploração/combate/save, flood-fill, regressão) | Médio-alto | harness headless existente |
| Replicar p/ 14 mapas (dados de regiões por bioma) | Médio/mapa, cai com template | piloto como molde |

**Não verificado**: FPS/memória em aparelho real com mundo 9× (só cálculo de cache), sensação de travessia, áudio de eventos à distância, comportamento da IA dormente em partida longa. Tudo isso é exatamente o que o piloto existe para provar antes da expansão em massa.
