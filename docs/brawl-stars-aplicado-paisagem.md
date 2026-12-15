# Brawl Stars aplicado + tela virada (paisagem principal)

Data: 2026-12-15. Método apenas, a partir da análise REA
(`fronteira-vermelha-studio/brawl-stars-rea-analise.md`) — nenhuma arte,
personagem, nome de modo ou marca da Supercell copiada. Valores, save,
controles, HUD compacto, câmera alta e menu novo preservados. Camada
aditiva no fim do `index.html` (wraps sobre o motor, sem reescrever
sistemas) + CSS/HTML pontuais.

## O que entrou

1. **Nome + vida sobre a cabeça e anel de facção** (desenho em espaço de
   tela, tamanho mínimo legível na câmera alta):
   - Jogador: nome curto do personagem + número + barra, anel dourado com
     anel interno verde.
   - Aliado (cão): nome "Cão da Estrada" + anel verde. O cão não tem HP
     próprio no motor, então não há barra inventada.
   - Inimigos relevantes (elite, mini-chefe, chefe, alvo de caça): anel
     vermelho/laranja + número de vida. O nome continua o que o mundo já
     desenhava (sem duplicar).
   - Comuns: só depois de dano, anel vermelho discreto + número, com teto
     de 10 (os mais perto) para a horda não poluir.
   - Neutro (Dona Cida): anel cinza.
2. **HABIL. muda de cor inteira**: enche de dourado conforme a recarga
   (`--cd`) e, pronta, fica dourada com rótulo escuro, além do pulso que
   já existia.
3. **Objetivo em 1 frase fixa no topo** também no HUD compacto (antes era
   transitório junto com o selo). Só o selo de região/onda continua
   transitório. No chefe, o objetivo continua oculto (a barra do chefe já
   diz tudo — polimento anterior preservado).
4. **Tutorial embutido em frases curtas** na primeira vez: mover → atacar
   → esquiva → habilidade dourada → mochila. Avança ao fazer a ação,
   dispensável no ✕, salvo em `SAVE.settings.tutorialDone` (aditivo v1).
   Configurações → "Tutorial em frases curtas" permite rever.
5. **COLHEITA DA FRONTEIRA** (Nova Jornada → Modo Rápido): objetivo único
   de juntar-e-segurar, 2–3 min, reaproveitando praça, inimigos, build e
   controles. Juntar 8 cristais (brotam na Mina de Cristal e ficam
   espalhados; seta na borda aponta cristal fora da tela; cristais na mão
   orbitam o jogador) e segurar a contagem de 15s em número gigante com a
   horda crescendo. Dano forte derruba cristal (≥10 de vida perdida: 1;
   ≥22: 2) e a contagem **pausa** até recuperar (retoma de onde parou).
   Limite de 3 min. Vitória: 120 moedas + bônus de tempo (teto 90) + 12
   de Poeira. Derrota/tempo: recompensa parcial declarada. Não apaga a
   run salva, não finge multiplayer. Hooks de teste declarados em
   `window.__colheita`.
6. **Tela virada (paisagem) como experiência principal**:
   - Layouts largos em paisagem baixa (≤540px de altura): menu título à
     esquerda/botões à direita cabendo sem rolar, Nova Jornada em grade
     2×2 com as 4 opções visíveis, build/campanha/mapa/relíquias com mais
     colunas, HUD com objetivo centrado no topo, joystick à esquerda e
     botões à direita (como já era), câmera alta aproveitando a largura.
   - Aviso amigável "Vire o celular" em retrato durante o combate,
     dispensável, sem travar — retrato continua jogável.
   - Trava de orientação: ao começar partida/nó em aparelho de toque,
     tenta tela cheia + `screen.orientation.lock('landscape')` onde o
     navegador permite; onde não permite, nada quebra e o aviso cobre.
     Desligável em Configurações → "Tela virada (paisagem) ao jogar"
     (`SAVE.settings.landscapeLock`, aditivo v1). Desktop normal.

## Testes headless (Chrome/CDP, 844×390 e 390×844)

34/34 verificações, capturas conferidas uma a uma:

- Menu/jornada/build/campanha/config em paisagem; GUIA e Colheita cabem
  sem rolar em 844×390.
- Colheita jogável até vitória e derrota: coletar encostando, contagem
  gigante, dano forte derruba cristal e pausa, recuperar retoma, tela de
  resultado com recompensa, jogar de novo, voltar ao menu.
- Tutorial 1ª vez visível, avança ao mover, dispensável e salvo.
- Placas/anéi conferidos em captura (jogador, Dona Cida cinza, elite
  laranja com número, comum vermelho com número).
- HABIL. pronta dourada (classe + gradiente computado).
- Aviso de virar em retrato no combate, dispensável, retrato jogável.
- Regressão: run clássica (mapa → nó → combate, objetivo fixo sem vazar
  texto da Colheita — bug de cache do HUD achado e corrigido no teste),
  EXPLORAR 2.5D sobe e joga, menu em retrato.
- Zero erro JS de console/exceção (ruído headless filtrado e declarado:
  fonte sem rede no sandbox e `navigator.vibrate` bloqueado sem toque).

## Hipóteses a calibrar no aparelho

- Balanceamento da Colheita (8 cristais/15s/3 min, ritmo da horda,
  limiares de derrubar cristal) é hipótese inicial.
- Trava de orientação depende do navegador (Chrome Android em tela cheia
  costuma aceitar; iOS Safari não expõe a API — fica o aviso).
- Nome do jogador sobre a cabeça sempre visível pode ser desligado depois
  se poluir no aparelho real.
