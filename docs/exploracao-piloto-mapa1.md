# Exploração livre — piloto do Mapa 1 (Zona Militar Abandonada)

Piloto das Etapas 3–11 da spec `exploracao-livre-15-mapas.md`, só no Mapa 1,
conforme a auditoria/proposta aprovada (`exploracao-etapa1-auditoria.md`).
**Não publicado** no site nem no link de teste: vive na prévia do artefato e
nesta branch, aguardando a validação do Jefferson no celular antes de
qualquer expansão para os outros 14 mapas.

## Como testar

1. Menu → **Campanha** → card do Mapa 1 → botão **🗺 EXPLORAR O MAPA 1**
   (só aparece com o Mapa 1 desbloqueado; os outros 14 seguem só na run).
2. Escolha a build normal (personagem/arma/habilidade) e confirme.
   Entrar na exploração **não apaga nem sobrescreve a run salva de nós** —
   nem pede a confirmação de nova run.
3. Você nasce no **Descanso da Entrada Sul** (ou no último descanso usado).
4. Mapa de exploração: botão **🗺** no HUD, tecla **M**/**Tab** ou **View**
   do controle Xbox (fecha com **B**/**Esc**). Toque no mapa para colocar ou
   remover seu marcador ✕. Abrir o mapa pausa o jogo.
5. Interagir: botão de toque contextual (ABRIR/DESCANSAR/LER/COMPRAR),
   tecla **E** ou **B/LB** do controle.
6. Sair: pausa → voltar ao menu (sempre possível, descobertas salvas).

Debug (painel de teste, 5 toques no selo): botões “Exploração: entrar no
Mapa 1 / mapa / noite / portal”.

## O que foi construído

- **Mundo 4800×3600** (3× por eixo, 9× de área da arena atual; travessia
  ~20 s na largura). A arena original vira a **Base** centro-sul preservada
  (anel de coberturas + depósitos explosivos), não é zoom de câmera.
- **5 regiões** com identidade, inimigos e recompensas próprios:
  1. **Base** — patrulha de 3 em rota, territórios, descanso na entrada sul,
     baú e registro de tutorial implícito.
  2. **Hangares** (oeste) — corredores, emboscada de 3 dentro do hangar,
     baú de relíquia, **passagem secreta atrás de depósito destrutível**
     com baú + registro escondidos.
  3. **Arsenal Soterrado** (noroeste, opcional) — entrada estreita, arena
     interna ampla, **Sargento Ferrão** territorial guardando o baú raro
     (relíquia + Poeira), descanso na porta.
  4. **Campo Minado** (leste) — bombardeio ambiental telegrafado mais denso
     (destrói cobertura e fere os dois lados), os **2 elites do mapa**
     (Capitão Sucata + Artilheiro Cego) defendendo baú, **atalho de portão
     que abre por dentro** ligando de volta à Base, descanso próprio.
  5. **Pátio do General** (norte) — **General Ferrugem** territorial em
     arena aberta, muralha rompida, torres e depósitos destrutíveis;
     suprema (Bombardeio de Saturação) e destruição de cenário existentes.
- **Limites naturais visíveis**, sem barreira invisível: muralha (norte),
  encosta de entulho (oeste), vala inundada (leste), cerca de arame +
  torres (sul). Rotas alternativas reais (oeste pelos hangares, leste pela
  estrada da vala, norte por cima da muralha do campo, vão Arsenal↔Pátio).
- **56 registros dormentes** dos arquétipos do Mapa 1 (5 comuns, 2 elites,
  mini-chefe, chefe): patrulhas em rota, territórios, emboscadas escondidas,
  solitários em rota larga, patrulhas extras noturnas. Acordam a <900 px,
  dormem a >1200 px preservando vida/posição; teto de 40 vivos e token de
  ataque preservados; nenhum surge na frente do jogador (deslocamento de
  segurança se ele já estiver em cima do posto). Aggro por proximidade ou
  dano; leash devolve ao posto (chefe/mini-chefe/elites recuperam o fôlego).
- **Eventos**: caravana do Seu Firmino cruzando a estrada do sul (para perto
  de você, sino audível, compra real na banca existente); **portal
  dimensional** com coluna de luz roxa visível de qualquer lugar do mapa +
  aviso sonoro/toast (Evento do EventDirector, núcleo destrutível, recompensa
  real; repete a cada ~4 min se não houver chefe em luta); **criatura rara
  noturna** (Capitão Sucata reforçado) perto da vala, só à noite, com
  recompensa especial e conquista.
- **Descobertas**: 8 baús (moedas/Poeira/cura/relíquia reais, sem repetir
  recompensa ao reentrar), 6 registros de história legíveis, 4 descansos
  (cura total + ponto de retorno + marcador no mapa), banner de descoberta
  de região (5/5 rende conquista), atalho persistente, passagem secreta.
- **Ciclo ambiental contínuo** dia → entardecer → noite (~4 min por fase,
  começa no entardecer do mapa), reusando iluminação/paleta existentes sem
  esconder telegrafia; noite acorda patrulhas extras e a criatura rara.
- **Mapa de exploração** com névoa de descoberta (regiões não descobertas
  são “?”, segredos nunca aparecem), posição do jogador, regiões, descansos
  descobertos, baús abertos, atalho aberto, chefe/mini-chefe derrotados,
  caravana, portal ativo e marcador pessoal. No celular o painel respeita
  safe-area e não cobre os controles de jogo (pausa ao abrir).
- **Regras declaradas na tela** (build, pausa, guia e banner de morte):
  morrer devolve ao último descanso, perde as moedas da sessão e mantém
  descobertas/Poeira/campanha; derrotar o General na exploração rende
  Poeira + conquista + marca no mapa, mas **não desbloqueia o Mapa 2** —
  desbloqueio continua sendo pela run de nós.
- **Save aditivo pequeno** `SAVE.explore[1] = { regions (bitmask), chests,
  shortcuts, rests, lore, miniboss, boss, marker, lastRest }`, sanitizado na
  carga: save antigo migra sem perder nada, export/import `FV1.` preservados,
  run salva de nós intacta durante e depois da exploração.
- **Performance**: chão em **chunks 800×600 com LRU de 8** (sem canvas único
  de 4800×3600 ≈ 69 MB), entidades dormentes, partículas nos tetos de
  qualidade existentes, indicadores fora da tela sem revelar patrulha
  distante.

## Provas (headless, Chromium, simulação declarada)

- Suíte de comportamento **26/26**: migração de save antigo, entrada pela
  campanha, patrulha em rota sem aggro, emboscada escondida, baú de
  relíquia, passagem secreta (flood-fill antes/depois de explodir o
  depósito), lore sem iniciar onda, descanso, morte/retorno sem apagar
  progresso, 2 elites, atalho, caravana comprável, portal longe do jogador,
  rara noturna + recompensa, mini-chefe e chefe territoriais com barra e
  save, chefe **sem** desbloquear mapa, marcador, export/import, save
  recarregando após reload, regressão (run de nós da campanha, nó de
  combate/missão, menu, Desafio do Dia) e performance.
- **Flood-fill** (grade de 40 px a partir da entrada sul): 5 regiões, 8
  baús, 4 descansos, 6 registros, 56 registros de inimigos e o lado leste
  do atalho alcançáveis; sala secreta só após destruir o depósito (por
  desenho). Nenhum spawn dentro de obstáculo (verificado por `collides`).
- **Teclado/controle**: M/Tab abre, Esc fecha; View do Xbox (simulado) abre
  o mapa de exploração e B fecha. Run salva de nós byte-idêntica antes,
  durante e depois da exploração.
- **Performance** (headless, renderização por software — número relativo):
  update da exploração no Campo Minado (10 vivos) **~0,7 ms/quadro** vs
  arena com 40 inimigos **~3,1 ms**; desenho **~7,3 ms** vs **~13–17 ms**
  da arena cheia. Chunks no teto do LRU (8). Aparelho real decide o FPS.
- **Capturas** em 390×844, 844×390 e 1280×800 (Base, Hangares, Arsenal,
  Campo Minado, Pátio, mapa aberto e tela da campanha) em
  `fronteira-vermelha-studio/exploracao-piloto-capturas/`.

## Limites honestos / não verificado

- **Sem teste em aparelho real**: sensação de “mundo vs arena grande”
  (critério decisivo), FPS andando/lutando no Android, legibilidade do mapa
  na mão, áudio dos eventos à distância e travessia sem travar em geometria
  são exatamente o que o piloto existe para o Jefferson validar.
- Balanceamento é hipótese: recompensas laterais (Poeira/relíquia/cura),
  chefe escala com o mapa; farm de moedas é limitado porque mortos não
  renascem na sessão e morrer perde as moedas da sessão. Calibrar jogando.
- Chuva/neblina de clima não entraram no piloto (ciclo dia/noite entrou);
  o portal usa os guardas alienígenas do evento existente (portal traz
  coisa de fora — identidade do evento, não fauna do bioma).
- Inimigos comuns mortos não renascem na mesma sessão; mini-chefe/chefe
  derrotados não voltam nem em sessões futuras (marca persistente). Se a
  validação pedir “reviver o chefe para treinar”, é decisão de desenho
  futura, não bug.
- Os outros 14 mapas **não** têm exploração: o botão só existe no Mapa 1 e
  a tela da campanha declara isso.

## Critérios de validação do Jefferson (antes dos outros 14)

1. Atravessar o mapa sem travar em geometria; rotas alternativas fazem sentido.
2. FPS estável andando e lutando (principalmente Campo Minado + elites).
3. Mapa de exploração legível no celular; marcador útil.
4. Descanso/morte/retorno justos e claros.
5. Mini-chefe e chefe em arena aberta: leitura da suprema e da destruição.
6. Descoberta/atalho/baú/passagem secreta recompensam sair do caminho.
7. Save de exploração persiste ao fechar/abrir.
8. **Sensação de mundo** — ou só arena grande? É o que decide a expansão.
