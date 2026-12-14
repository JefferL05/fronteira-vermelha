# Exploração livre — os 15 mapas

Expansão aprovada pelo Jefferson em 2026-12-14 após validar o piloto do
Mapa 1 (`exploracao-piloto-mapa1.md`). **Não publicado** no site nem no
link de teste: vive na prévia do artefato e nesta branch, aguardando a
validação dele no aparelho antes de publicar.

## Como testar

1. Menu → **Campanha** → qualquer mapa **desbloqueado** → botão
   **🗺 EXPLORAR O MAPA N** (mapa bloqueado não tem botão).
2. Escolha a build normal e confirme. Entrar na exploração **não apaga
   nem sobrescreve a run salva de nós**.
3. Você nasce no descanso de entrada (ou no último descanso usado
   **naquele mapa** — cada mapa guarda descobertas separadas).
4. Mapa de exploração: botão **🗺** no HUD, tecla **M**/**Tab** ou **View**
   do controle Xbox. Toque para colocar/remover o marcador ✕.
5. Interagir: botão contextual (ABRIR/DESCANSAR/LER/COMPRAR/ABRIR ATALHO),
   tecla **E** ou **B/LB** do controle.
6. Sair: pausa → voltar ao menu (sempre possível, descobertas salvas).

## O que foi construído

- **Motor único orientado a dados** (`EXPLORE_MAP_CONTENT` por `mapIdx`):
  o molde geométrico canônico validado no piloto (arena original como
  região home, região de emboscada com passagem secreta, território
  opcional do mini-chefe com baú raro, território dos 2 elites com
  atalho que abre por dentro, arena aberta do chefe) é **transformado
  por mapa** — rotação (0°/90°/180°/270°) e espelho mudam a posição de
  regiões, rotas, segredo e atalho; 9 mapas desdobram uma região em duas
  (6 regiões) e 6 ficam com 5. Mundo **4800×3600** ou **3600×4800**
  (retrato) conforme a orientação. Sem 14 cópias de código.
- **Identidade por bioma**: regiões nomeadas próprias, limites naturais
  nomeados (sem barreira invisível), lore original (6 registros/mapa),
  baús/descansos nomeados, props e cores do bioma, variação de cenário
  (3 variantes) + props destrutíveis espalhados por semente do mapa
  (validados contra colisão/POIs), rotação da composição das patrulhas
  e jitter validado dos postos.
- **56 registros dormentes por mapa** com os 5 comuns, 2 elites,
  mini-chefe e chefe do próprio mapa: patrulhas em rota, territórios,
  emboscadas, solitários, patrulhas noturnas e **criatura rara noturna**
  (elite reforçado) perto do limite natural de cada bioma. Acordam a
  <900 px, dormem a >1200 px, teto de vivos preservado, nenhum surge
  na frente do jogador nem dentro de obstáculo (verificado).
- **Mecânica ambiental do bioma presente na exploração**: o motor de
  ambiente dos nós roda também aqui — tempestade de areia, desabamentos,
  raízes (temporárias, não selam rota), tremores, avalanche + poças de
  gelo, erupções + poças de lava, correntes + inundação, armadilhas,
  gás + poças ácidas, rajadas, esteiras + prensas, portais que
  reposicionam (+ par de portais ligando regiões), rochas rolando e o
  anel que encolhe **ao redor do território do chefe** (não pune quem
  está explorando longe). O Mapa 1 mantém o bombardeio do piloto,
  restrito ao Campo Minado.
- **Eventos**: caravana do Seu Firmino cruzando a estrada de cada mapa
  (para perto de você, compra real), **portal dimensional** com coluna
  de luz visível de longe e criatura rara noturna — adaptados ao bioma
  nos textos e lugares.
- **Descobertas por mapa**: 8 baús, 6 registros, 4 descansos, atalho
  persistente, passagem secreta atrás de bloqueador destrutível do
  bioma, banner de região, mapa com névoa (canvas retrato nos mundos
  retrato), marcador pessoal e ciclo dia → entardecer → noite
  começando no clima do bioma.
- **Regras declaradas na tela** (campanha, build, pausa, guia): morrer
  devolve ao último descanso e perde as moedas da sessão; derrotar o
  chefe na exploração rende Poeira + conquista + marca no mapa, mas
  **não desbloqueia o próximo mapa** — progressão segue na run de nós.
- **Save aditivo por mapa** `SAVE.explore[idx]`, sanitizado na carga
  (1–15, bitmask até 6 regiões): save antigo e o do piloto migram sem
  perder nada; export/import `FV1.` preservados; run salva intacta.
  O Mapa 1 mantém layout, ids e textos do piloto aprovado (um posto de
  guarda que nascia dentro de um pilar foi deslocado 100 px).
- **Conquistas genéricas novas**: território mapeado, atalho por dentro,
  território tomado e caçador da noite (as 4 do piloto seguem valendo).
- **Performance**: chão em chunks 800×600 com LRU de 8, entidades
  dormentes, tetos de partículas/qualidade existentes.

## Os 15 mapas

| Mapa | Mundo | Regiões | Segredo | Atalho | Mecânica |
|---|---|---|---|---|---|
| 1 Zona Militar Abandonada | 4800×3600 | Base · Hangares · Arsenal Soterrado · Campo Minado · Pátio Do General | passagem atrás do depósito | portão do Campo Minado | Depósitos explosivos e bombardeio |
| 2 Deserto Extraterrestre | 3600×4800 | Acampamento Da Queda · Nave Partida · Oásis Morto · Dunas De Sílica · Cratera Do Devorador · Planície De Vidro | compartimento selado da nave | portão de sílica | Tempestades de areia |
| 3 Metrópole Infectada | 3600×4800 | Praça Da Febre · Quarteirão 13 · Hospital Soterrado · Avenida Dos Desabamentos · Cobertura Do Síndico · Beco Das Ambulâncias | passagem atrás da caixa d'água | portão da garagem | Desabamentos |
| 4 Floresta Bioluminescente | 4800×3600 | Clareira Da Arena · Bosque Dos Esporos · Círculo Verde · Trilha Das Raízes · Trono Da Mãe | passagem atrás da raiz grossa | portão de cipó | Raízes vivas |
| 5 Minas do Núcleo | 3600×4800 | Pátio Do Guincho · Galerias Baixas · Poço Do Engenheiro · Veio De Cristal · Câmara Do Núcleo · Rampa Dos Vagonetes | passagem atrás do cristal grosso | portão do veio | Desmoronamentos e cristais |
| 6 Cordilheira Glacial | 4800×3600 | Acampamento Do Gelo · Cavernas De Gelo · Altar Da Nevasca · Encosta Das Avalanches · Lago Do Leviatã · Planície Branca | passagem atrás do bloco de gelo | portão de gelo | Gelo escorregadio e avalanches |
| 7 Vale Vulcânico | 3600×4800 | Cinzal Da Arena · Túneis De Escória · Forja Do Soprador · Campo De Erupções · Caldeira Do Rei | passagem atrás do cristal de enxofre | portão de obsidiana | Erupções e lava |
| 8 Abismo Oceânico | 4800×3600 | Plataforma Da Arena · Casco Partido · Farol Afogado · Fossa Das Correntes · Ninho Do Kraken · Jardim De Ouriços | passagem atrás da escotilha selada | comporta da fossa | Correntes e inundação |
| 9 Necrópole dos Antigos | 3600×4800 | Pátio Das Oferendas · Túmulos Baixos · Câmara Do Chaveiro · Avenida Das Armadilhas · Trono Das Mil Faces · Jardim Dos Escaravelhos | passagem atrás da laje selada | portão da avenida | Armadilhas e colunas |
| 10 Pântano Tóxico | 3600×4800 | Ilha Da Arena · Mangue Fechado · Porto Do Barqueiro · Brejo Do Gás · Lagoa Da Hidra | passagem atrás da raiz podre | cancela de bambu | Gás e poças ácidas |
| 11 Arquipélago Suspenso | 4800×3600 | Ilha Da Arena · Ilhas Partidas · Âncora Do Mundo · Corredor Das Rajadas · Trono Das Nuvens · Ilha Do Farol | passagem atrás da pedra-âncora | portão de cordas | Rajadas e quedas |
| 12 Fábrica Autônoma | 3600×4800 | Pátio De Carga · Galpões Baixos · Sala Do Gerente · Linha Das Prensas · Câmara Do Núcleo · Depósito De Sucata | passagem atrás da máquina selada | portão da linha | Esteiras e prensas |
| 13 Dimensão Fragmentada | 4800×3600 | Plataforma Da Arena · Fragmentos Baixos · Porta Da Fenda · Campo De Portais · Prancheta Do Arquiteto | passagem atrás do cristal de fenda | portão de luz | Portais que reposicionam |
| 14 Vale dos Colossos | 4800×3600 | Clareira Da Arena · Bosque Dos Ninhos · Ninho Da Matriarca · Encosta Das Rochas · Vale Do Brontossauro · Campo De Ossos | passagem atrás da pedra de ninho | cancela de pedra | Rochas rolando |
| 15 Fortaleza do Fim | 4800×3600 | Pátio Da Arena · Quartéis Do Fim · Escritório Do Chanceler · Campo Do Anel · Trono Da Entidade · Jardim De Cinzas | passagem atrás do selo de pedra | portão do anel | A arena desaparece |

Limites naturais, estrada da caravana e lugar da rara noturna são
nomeados por mapa no conteúdo (`bounds`/`roadName`/`rarePlace`) e
aparecem no mapa de exploração e nos registros de história.

## Provas (headless, Chromium, simulação declarada)

- Suíte de comportamento **242/242**: entrada nos 15 mapas, flood-fill
  **15/15** (regiões, baús, descansos, lore, 56 registros e lado de
  dentro do atalho alcançáveis; sala secreta fechada antes de destruir
  o bloqueador e aberta depois, amostrada nos mapas 2/7/13), nenhum
  spawn dentro de obstáculo, mini-chefe + chefe territoriais com barra
  e save amostrados nos mapas 2/4/6/7/10/13/15 **sem desbloquear** o
  próximo mapa, atalho que não abre de fora e abre de dentro, baú,
  descanso/morte/retorno, lore, mapa com névoa, rara noturna, portal,
  save por mapa recarregando após reload e regressão (campanha de nós,
  Desafio do Dia, menu, exploração sem apagar run salva).
- Regressão de nós com mecânica ambiental (mapas 6/7/12/13/15 + prólogo):
  combate roda, ambiente dispara, sem erros de página.
- **Performance** (headless, renderização por software — número relativo):
  mapa 15 no território dos elites com 11 entidades acordadas, **60 fps**
  de rAF por 2 s e chunks dentro do teto do LRU. Aparelho real decide.
- **Capturas** 390×844 dos mapas 2, 4, 6, 7, 10, 13 e 15, mapa aberto
  (7 retrato e 15) e tela da campanha em
  `fronteira-vermelha-studio/exploracao-15-capturas/`.

## Limites honestos / não verificado

- **Sem teste em aparelho real**: sensação de mundo nos 14 mapas novos,
  FPS andando/lutando no Android (principalmente mapas retrato e
  territórios com mecânica densa), legibilidade do mapa retrato na mão
  e travessia sem travar em geometria são o que a validação decide.
- **O molde geométrico é o mesmo do piloto, transformado** (rotação/
  espelho/desdobramento de região/props/perigos/composição). Quem jogou
  o Mapa 1 pode reconhecer a estrutura ao longo dos 15; identidade vem
  de nomes, lore, bioma, mecânica e orientação. Se a validação pedir
  geometrias únicas por mapa, é uma rodada própria de level design.
- Balanceamento é hipótese: recompensas laterais iguais em todos os
  mapas, chefe/mini-chefe escalam com o mapa, mortos não renascem na
  sessão e mini-chefe/chefe derrotados não voltam em sessões futuras.
- Chuva/neblina de clima seguem fora (ciclo dia/noite entrou); o portal
  usa os guardas alienígenas do evento existente em todos os mapas.
- Publicação (site/link/main) **não** foi feita nesta rodada, por ordem
  do Jefferson: prévia + branch aguardando validação no aparelho.

