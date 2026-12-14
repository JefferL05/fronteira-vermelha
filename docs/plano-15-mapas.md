# Documento de evolução do jogo --- 15 mapas, eventos e destruição de cenário

## 1. Objetivo geral

Expandir o jogo existente sem substituir o projeto nem remover
funcionalidades que já funcionam. A evolução deve preservar as mecânicas
aprovadas e acrescentar conteúdo, variedade, desafios e qualidade
visual.

**Plataformas-alvo:** navegador em celulares Android e PC.

**Diretrizes principais:** - Preservar a estrutura, os sistemas e as
mecânicas existentes. - Melhorar gradualmente gráficos, efeitos visuais
e HUD. - Projetar controles e interface responsivos para toque e
mouse/teclado. - Manter boa performance em celulares Android. - Criar
conteúdo modular e orientado a dados para facilitar futuras expansões. -
Não implementar tudo de uma vez: validar cada sistema antes de ampliar o
escopo.

------------------------------------------------------------------------

## 2. Eventos dinâmicos dentro dos mapas

Criar um sistema de eventos que possa acontecer durante a exploração ou
combate. Os eventos devem variar a partida, alterar a situação do mapa e
criar oportunidades e ameaças.

### 2.1 Portal tecnológico / teletransporte

Um portal dimensional aparece em uma área do mapa.

**Apresentação visual:** - Portal com aparência tecnológica e energia
instável. - Raios elétricos ou arcos de energia ao redor. - Distorção
visual do espaço e partículas. - Efeito de abertura, estabilização e
fechamento. - Avisos visuais e sonoros antes de inimigos surgirem.

**Comportamento:** - O portal pode liberar ondas de inimigos. - A
quantidade e a dificuldade podem aumentar conforme a campanha avança. -
O portal pode permanecer ativo por um período ou até ser
destruído/desativado. - A área próxima deve se tornar temporariamente
perigosa.

### 2.2 Invasão alienígena

-   Uma nave, fenda ou portal anuncia a invasão.
-   Inimigos alienígenas entram no mapa em grupos.
-   Alguns podem atacar à distância; outros podem perseguir o jogador.
-   A invasão pode incluir unidades especiais e um mini-chefe.
-   O evento deve ter começo, desenvolvimento e encerramento claros.

### 2.3 Zumbis robóticos

-   Inimigos com comportamento de zumbi e corpo mecanizado.
-   Movimentação irregular, porém com perseguição consistente.
-   Resistência e velocidade variadas.
-   Alguns podem explodir, emitir pulsos elétricos ou tentar cercar o
    jogador.
-   Efeitos de faíscas, fumaça e peças metálicas devem comunicar dano e
    destruição.

### 2.4 Touro mutante que se multiplica

-   Criatura de grande porte que investe contra o jogador.
-   Pode destruir objetos do cenário durante a investida.
-   Ao receber determinado tipo de dano ou atingir um marco da luta,
    pode gerar cópias ou criaturas menores.
-   As cópias devem ter atributos reduzidos e comportamento próprio.
-   A multiplicação precisa ter limites claros para evitar excesso de
    entidades e queda de desempenho.
-   O jogador deve receber sinais visuais antes de investidas e
    multiplicações.

### 2.5 Diretor de eventos

Implementar um **Event Director** responsável por: - Selecionar eventos
de acordo com o mapa, progresso e dificuldade. - Evitar que eventos
incompatíveis aconteçam simultaneamente. - Controlar frequência,
duração, intervalo e intensidade. - Aumentar a dificuldade de forma
gradual. - Evitar repetições excessivas. - Respeitar limites de
desempenho e quantidade de inimigos. - Permitir eventos roteirizados em
missões específicas e eventos aleatórios em exploração.

------------------------------------------------------------------------

## 3. Campanha com 15 mapas e biomas distintos

A campanha terá **15 mapas**, cada um com identidade visual, desafios,
inimigos comuns exclusivos e um chefe próprio.

**Regra de variedade:** não repetir os inimigos comuns entre biomas.
Cada mapa deve ter sua própria identidade de combate, silhuetas, padrões
de ataque, sons e efeitos.

### Mapa 1 --- Zona Militar Abandonada

**Bioma:** complexo militar industrial devastado.

**Inimigos exclusivos:** - Soldado Sucateado - Drone Sentinela - Cão de
Combate

**Chefe:** General Ferrugem.

**Cenário e destruição:** - Bunkers, depósitos e barricadas. - Depósitos
podem explodir e alterar rotas. - Coberturas podem ser destruídas
durante o combate. - O chefe pode derrubar estruturas militares e abrir
novos caminhos.

### Mapa 2 --- Deserto Extraterrestre

**Bioma:** deserto alienígena com formações minerais e tempestades.

**Inimigos exclusivos:** - Rastejante de Sílica - Vespa Cósmica -
Escavador de Plasma

**Chefe:** Devorador de Dunas.

**Cenário e destruição:** - Dunas, rochas e estruturas alienígenas. -
Investidas do chefe podem abrir crateras. - Tempestades podem reduzir
visibilidade. - O terreno pode ceder e revelar áreas subterrâneas.

### Mapa 3 --- Metrópole Infectada

**Bioma:** cidade tomada por infecção e estruturas abandonadas.

**Inimigos exclusivos:** - Infectado de Concreto - Carrasco Urbano -
Parasita de Asfalto

**Chefe:** Síndico do Apocalipse.

**Cenário e destruição:** - Ruas, fachadas, veículos e prédios. - Partes
de edifícios podem desabar. - Escombros podem bloquear ruas e criar
cobertura. - O chefe pode derrubar estruturas e mudar a arena.

### Mapa 4 --- Floresta Bioluminescente

**Bioma:** floresta alienígena com vegetação luminosa.

**Inimigos exclusivos:** - Esporo Saltador - Aranha-Lanterna - Cipó
Caçador

**Chefe:** Mãe das Raízes.

**Cenário e destruição:** - Árvores gigantes, raízes e plantas
reativas. - Raízes podem romper o solo e bloquear passagens. - Árvores
podem tombar e criar novas rotas. - A vegetação pode reagir aos ataques
do chefe.

### Mapa 5 --- Minas do Núcleo

**Bioma:** minas profundas com cristais e energia subterrânea.

**Inimigos exclusivos:** - Broca Carnívora - Escorpião de Cristal -
Larva Sísmica

**Chefe:** Colosso das Profundezas.

**Cenário e destruição:** - Túneis, trilhos, plataformas e veios de
cristal. - Ataques podem causar desmoronamentos. - Cristais podem
explodir ou liberar energia. - Algumas passagens podem ser abertas ou
soterradas.

### Mapa 6 --- Cordilheira Glacial

**Bioma:** montanhas congeladas e cavernas de gelo.

**Inimigos exclusivos:** - Lobo de Geada - Arpoador Glacial - Escultor
de Gelo

**Chefe:** Leviatã Congelado.

**Cenário e destruição:** - Pontes de gelo, paredões e cavernas. -
Avalanches podem alterar o percurso. - Pontes podem quebrar e
interromper rotas. - O chefe pode congelar ou romper partes da arena.

### Mapa 7 --- Vale Vulcânico

**Bioma:** região vulcânica com lava e rocha derretida.

**Inimigos exclusivos:** - Salamandra Magmática - Besouro de Cinzas -
Golem de Obsidiana

**Chefe:** Rei da Caldeira.

**Cenário e destruição:** - Campos de lava, colunas rochosas e pontes
naturais. - Rochas podem cair e bloquear áreas. - Erupções podem
remodelar zonas da arena. - O chefe pode romper o solo e criar novas
áreas de lava.

### Mapa 8 --- Abismo Oceânico

**Bioma:** estruturas submersas em águas profundas.

**Inimigos exclusivos:** - Enguia de Pressão - Caranguejo Abissal -
Medusa Predadora

**Chefe:** Kraken de Ferro.

**Cenário e destruição:** - Instalações subaquáticas, túneis e
estruturas metálicas. - Partes da estrutura podem romper e inundar
setores. - Correntes podem mudar a movimentação. - O chefe pode destruir
passarelas e abrir áreas inundadas.

### Mapa 9 --- Necrópole dos Antigos

**Bioma:** ruínas desérticas, templos e túmulos antigos.

**Inimigos exclusivos:** - Guardião de Areia - Escaravelho Fúnebre -
Sacerdote de Pedra

**Chefe:** Faraó de Mil Faces.

**Cenário e destruição:** - Templos, colunas, câmaras e pirâmides. -
Colunas podem cair e bloquear corredores. - Armadilhas antigas podem ser
ativadas. - O chefe pode destruir partes do templo e revelar câmaras
secretas.

### Mapa 10 --- Pântano Tóxico

**Bioma:** pântano contaminado com gases e água corrosiva.

**Inimigos exclusivos:** - Sanguessuga Ácida - Sapo Bombardeiro -
Mosquito de Névoa

**Chefe:** Hidra do Lodo.

**Cenário e destruição:** - Poças corrosivas, árvores mortas e
passarelas. - Gases podem se espalhar por áreas. - Passarelas podem
ceder. - O chefe pode abrir poças e alterar zonas seguras.

### Mapa 11 --- Arquipélago Suspenso

**Bioma:** ilhas flutuantes acima das nuvens.

**Inimigos exclusivos:** - Falcão Tempestuoso - Manta Celeste - Arqueiro
Nimbus

**Chefe:** Titã das Nuvens.

**Cenário e destruição:** - Ilhas, pontes aéreas e plataformas
suspensas. - Pontes podem ser destruídas, mudando o caminho. - Rajadas
de vento afetam deslocamento. - O chefe pode romper plataformas e criar
quedas perigosas.

### Mapa 12 --- Fábrica Autônoma

**Bioma:** complexo industrial controlado por máquinas.

**Inimigos exclusivos:** - Fundidor Autômato - Aranha Rebocadora -
Prensa Móvel

**Chefe:** Núcleo Fabricador.

**Cenário e destruição:** - Esteiras, prensas, braços mecânicos e linhas
de montagem. - Máquinas podem ser danificadas e parar. - Esteiras podem
mudar o fluxo de movimentação. - O chefe pode ativar ou destruir setores
da fábrica.

### Mapa 13 --- Dimensão Fragmentada

**Bioma:** dimensão instável com plataformas e estruturas impossíveis.

**Inimigos exclusivos:** - Duplicador Espectral - Rasgador Temporal -
Eco Predador

**Chefe:** Arquiteto do Vazio.

**Cenário e destruição:** - Plataformas flutuantes e estruturas
fragmentadas. - Partes do mapa podem desaparecer ou reaparecer. -
Portais podem reposicionar o jogador ou inimigos. - O chefe pode alterar
a geometria da arena em fases.

### Mapa 14 --- Vale dos Colossos

**Bioma:** vale pré-histórico com criaturas gigantes.

**Inimigos exclusivos:** - Raptor de Espinhos - Triceronte de Guerra -
Pterossauro Caçador

**Chefe:** Brontossauro Ancestral.

**Cenário e destruição:** - Florestas antigas, rochas e árvores
gigantes. - Criaturas podem derrubar árvores e romper obstáculos. -
Rochas podem rolar por encostas. - O chefe pode abrir trilhas e destruir
áreas da vegetação.

### Mapa 15 --- Fortaleza do Fim

**Bioma:** fortaleza final em uma região apocalíptica.

**Inimigos exclusivos:** - Ceifador Rubro - Arauto do Colapso -
Sentinela do Fim

**Chefe:** Entidade Primordial.

**Cenário e destruição:** - Torres, plataformas e estruturas da
fortaleza. - Partes da arena podem desaparecer ao longo da luta. - A
destruição deve acompanhar as fases do chefe. - A arena deve terminar
visualmente transformada pelo confronto.

------------------------------------------------------------------------

## 4. Chefes e destruição de cenário

Cada chefe deve ser capaz de danificar ou destruir elementos do mapa. A
destruição precisa ter consequência visual e tática, não ser apenas um
efeito decorativo.

### Requisitos para os chefes

-   Cada chefe deve ter identidade, silhueta, animações e padrões de
    ataque próprios.
-   Criar fases de combate, preferencialmente três quando fizer sentido.
-   Sinalizar ataques perigosos antes de executá-los.
-   Fazer o chefe interagir com o ambiente.
-   Permitir que ataques alterem rotas, cobertura, plataformas ou áreas
    seguras.
-   Deixar uma marca visual permanente ou persistente na arena após
    ataques importantes.
-   Ajustar vida, dano, velocidade e frequência de ataques à dificuldade
    da campanha.

### Estados de destruição

Cada objeto destrutível deve possuir estados bem definidos:

1.  **Intacto:** aparência e colisão originais.
2.  **Danificado:** rachaduras, deformações, faíscas ou partes soltas.
3.  **Muito danificado:** estrutura instável, efeitos mais intensos e
    aviso de colapso.
4.  **Destruído:** objeto removido, substituído por destroços ou
    convertido em obstáculo.

### Consequências táticas

-   Uma ponte destruída pode impedir o retorno por uma rota.
-   Uma parede destruída pode abrir um atalho.
-   Uma cobertura destruída deixa o jogador exposto.
-   Um desmoronamento pode bloquear uma passagem.
-   Uma estrutura caída pode criar uma nova plataforma ou obstáculo.
-   Uma área inundada, congelada ou coberta por lava pode alterar a
    movimentação.

### Regras técnicas

-   Atualizar colisões quando um objeto muda de estado.
-   Remover ou desativar objetos destruídos de forma segura.
-   Evitar simulação física pesada em todos os elementos
    simultaneamente.
-   Preferir destruição por estados e efeitos controlados quando
    possível.
-   Limitar destroços, partículas e objetos físicos ativos.
-   Permitir que o cenário seja restaurado ao reiniciar a missão, caso
    esse seja o comportamento desejado para o jogo.
-   Salvar alterações permanentes apenas quando forem parte explícita da
    progressão.

------------------------------------------------------------------------

## 5. Missões e progressão da campanha

Criar variedade de objetivos ao longo dos 15 mapas. Não limitar todas as
fases a eliminar inimigos.

### Tipos de missão sugeridos

-   Eliminar todos os inimigos de uma área.
-   Sobreviver a ondas durante um período.
-   Desativar portais ou geradores.
-   Defender um ponto ou equipamento.
-   Resgatar personagens ou recuperar itens.
-   Destruir estruturas inimigas.
-   Investigar áreas e coletar evidências.
-   Derrotar um mini-chefe.
-   Encontrar uma rota alternativa.
-   Escapar de uma área que está desabando.
-   Ativar mecanismos em uma ordem específica.
-   Derrotar o chefe principal do bioma.

### Progressão

-   Desbloquear mapas em sequência ou por requisitos de missão.
-   Mostrar claramente o mapa atual, os próximos mapas e as condições de
    desbloqueio.
-   Salvar progresso e objetivos concluídos.
-   Permitir revisitar mapas já liberados, se compatível com o projeto.
-   Conceder recompensas por conclusão e objetivos opcionais.
-   Aumentar a dificuldade de forma progressiva, sem tornar os primeiros
    mapas excessivamente difíceis.

------------------------------------------------------------------------

## 6. HUD e experiência de usuário

A HUD deve funcionar em telas pequenas e grandes, sem cobrir informações
importantes do jogo.

### Elementos recomendados

-   Vida e escudo do jogador, se existirem no jogo.
-   Munição ou energia, conforme as mecânicas existentes.
-   Objetivo atual e progresso da missão.
-   Indicador de ondas ou evento ativo.
-   Barra de vida do chefe durante confrontos.
-   Alertas de ataques perigosos.
-   Notificações de portal, invasão ou mudança de cenário.
-   Indicadores de interação e coleta.
-   Feedback claro de dano, cura e conclusão de objetivos.

### Android

-   Botões de toque com áreas adequadas.
-   Controles posicionados para não esconder o campo de visão.
-   HUD adaptável a diferentes proporções de tela.
-   Texto legível e contraste suficiente.
-   Evitar excesso de elementos simultâneos.
-   Permitir ajustar sensibilidade e tamanho dos controles, se possível.

### PC

-   Suporte a mouse e teclado.
-   Atalhos claros e configuráveis quando compatível.
-   HUD dimensionada para telas maiores.
-   Não deixar a interface excessivamente espalhada.

------------------------------------------------------------------------

## 7. Arquitetura técnica recomendada

A implementação deve se integrar à arquitetura existente. Antes de
alterar arquivos, analisar o repositório e identificar os sistemas
atuais.

### Organização conceitual

-   **BiomeData:** dados visuais e ambientais de cada bioma.
-   **EnemyData:** atributos, comportamento, animações e efeitos de cada
    inimigo.
-   **BossController:** fases, ataques, telemetria e interação com
    cenário.
-   **DestructibleObject:** estados, vida estrutural, colisão e efeitos
    de destruição.
-   **EventDirector:** seleção, agendamento e controle de eventos.
-   **MissionManager:** objetivos, etapas, recompensas e conclusão.
-   **CampaignManager:** desbloqueio e progresso dos 15 mapas.
-   **HUDController:** apresentação das informações e adaptação à tela.
-   **SaveSystem:** persistência de progresso e configurações.

Esses nomes são sugestões conceituais. Reutilizar nomes, módulos e
padrões que já existam no projeto sempre que possível.

### Conteúdo orientado a dados

Evitar espalhar regras específicas de cada mapa pelo código principal.
Configurar biomas, inimigos, chefes, missões e eventos em estruturas de
dados separadas, mantendo o comportamento reutilizável.

### Desempenho

-   Usar pooling para projéteis, partículas e efeitos recorrentes.
-   Limitar inimigos e efeitos simultâneos.
-   Reduzir partículas e detalhes em dispositivos menos potentes.
-   Evitar cálculos de IA para entidades muito distantes ou fora da área
    relevante.
-   Controlar atualizações de física e colisão.
-   Testar em Android real e em PC.
-   Manter carregamento progressivo quando possível.

------------------------------------------------------------------------

## 8. Plano de implementação por etapas

Não construir os 15 mapas e todos os sistemas de uma só vez. Evoluir em
etapas pequenas, testáveis e reversíveis.

### Etapa 1 --- Auditoria e preservação

-   Analisar o repositório e a estrutura atual.
-   Identificar mecânicas aprovadas e sistemas em funcionamento.
-   Mapear dependências e pontos de integração.
-   Registrar riscos antes de modificar arquivos.
-   Criar uma forma de reverter alterações.
-   Não reescrever o jogo sem necessidade.

### Etapa 2 --- Protótipo de destruição

-   Escolher uma arena pequena.
-   Implementar um objeto destrutível com quatro estados.
-   Atualizar colisões e navegação.
-   Criar um ataque de chefe que danifique o cenário.
-   Validar a consequência tática e o desempenho.

### Etapa 3 --- Eventos dinâmicos

-   Implementar o Event Director.
-   Criar primeiro o portal tecnológico.
-   Adicionar invasão alienígena.
-   Adicionar zumbis robóticos.
-   Adicionar o touro mutante com multiplicação limitada.
-   Testar combinações e limites de entidades.

### Etapa 4 --- Primeiros cinco mapas

-   Implementar os mapas 1 a 5.
-   Garantir identidade visual e inimigos exclusivos.
-   Criar missões e chefes correspondentes.
-   Testar destruição e progressão.

### Etapa 5 --- Mapas 6 a 10

-   Implementar os biomas glaciais, vulcânicos, oceânicos, antigos e
    tóxicos.
-   Criar mecânicas ambientais específicas.
-   Testar a variedade de combate.

### Etapa 6 --- Mapas 11 a 15

-   Implementar os biomas suspenso, industrial, dimensional,
    pré-histórico e final.
-   Criar os chefes finais e suas arenas dinâmicas.
-   Ajustar a curva de dificuldade.

### Etapa 7 --- Campanha e HUD

-   Conectar mapas à progressão.
-   Implementar desbloqueios e salvamento.
-   Adicionar objetivos, alertas e barras de chefe.
-   Ajustar interface para Android e PC.

### Etapa 8 --- Otimização e validação

-   Testar diferentes resoluções e proporções de tela.
-   Verificar controles de toque, mouse e teclado.
-   Medir desempenho em celulares Android.
-   Corrigir colisões, travamentos e problemas de progressão.
-   Verificar se as mecânicas originais continuam funcionando.

------------------------------------------------------------------------

## 9. Critérios de aceitação

A evolução só deve ser considerada concluída quando:

-   [ ] O projeto original continua funcionando.
-   [ ] As mecânicas aprovadas foram preservadas.
-   [ ] Existem 15 mapas de campanha identificáveis.
-   [ ] Cada bioma tem inimigos comuns exclusivos, sem repetição entre
    mapas.
-   [ ] Cada mapa possui um chefe próprio.
-   [ ] Os chefes conseguem alterar ou destruir partes do cenário.
-   [ ] A destruição produz consequências táticas e atualiza colisões.
-   [ ] Os eventos dinâmicos funcionam com limites de frequência e
    entidades.
-   [ ] As missões e os desbloqueios funcionam.
-   [ ] O progresso é salvo corretamente.
-   [ ] A HUD é legível e funcional em Android e PC.
-   [ ] O desempenho permanece aceitável em dispositivos móveis.
-   [ ] Não foram introduzidas regressões nas funcionalidades
    existentes.

------------------------------------------------------------------------

## 10. Prompt técnico consolidado para desenvolvimento

Use o texto abaixo como instrução principal para um agente de
programação que tenha acesso ao repositório:

> Você é um desenvolvedor sênior especializado em jogos
> HTML5/JavaScript, gameplay systems, level design, IA de inimigos, HUD
> responsiva e otimização mobile.
>
> Sua tarefa é evoluir o jogo existente, preservando integralmente as
> mecânicas aprovadas e tudo o que já funciona. O objetivo é expandir a
> campanha para 15 mapas com biomas distintos, inimigos exclusivos por
> bioma, chefes capazes de destruir o cenário, eventos dinâmicos e
> missões variadas.
>
> **Antes de programar:** inspecione o repositório, identifique a engine
> e a arquitetura real, localize os sistemas de jogador, combate,
> inimigos, mapas, colisão, HUD, salvamento e progressão. Não presuma
> que a arquitetura sugerida neste documento já existe. Apresente um
> diagnóstico e um plano de integração com os arquivos reais.
>
> **Preservação obrigatória:** não recrie o projeto do zero, não remova
> funcionalidades existentes e não substitua mecânicas aprovadas por
> versões simplificadas. Faça mudanças incrementais, compatíveis e
> fáceis de reverter. Se uma alteração puder quebrar uma mecânica
> existente, explique o risco e proponha uma alternativa segura.
>
> Implemente os 15 biomas e seus inimigos/chefes conforme este
> documento. Não reutilize os mesmos inimigos comuns entre biomas. Cada
> mapa deve ter ambientação, padrões de combate, desafios e elementos
> destrutíveis próprios.
>
> Implemente eventos dinâmicos: portal tecnológico com raios e
> teletransporte, invasão alienígena, zumbis robóticos e touro mutante
> que se multiplica com limites de quantidade. Controle os eventos por
> um diretor que considere o mapa, a dificuldade, o progresso, a
> frequência e o desempenho.
>
> Implemente destruição de cenário por estados, com atualização segura
> das colisões e consequências táticas. Os chefes devem possuir ataques
> sinalizados, fases de combate e capacidade de transformar a arena.
> Evite física pesada desnecessária; use soluções controladas e
> otimizadas.
>
> Crie missões variadas, progressão da campanha, desbloqueio de mapas e
> salvamento. Melhore a HUD para Android e PC, respeitando as mecânicas
> e os controles já existentes.
>
> **Ordem de execução:** auditoria; protótipo de destruição; primeiro
> chefe com interação ambiental; Event Director e eventos; mapas 1--5;
> mapas 6--10; mapas 11--15; missões e progressão; HUD; otimização e
> testes.
>
> Ao final de cada etapa, informe os arquivos alterados, o que foi
> implementado, como testar, quais riscos permanecem e se as mecânicas
> originais continuam funcionando. Não declare uma funcionalidade
> concluída sem implementá-la e testá-la no projeto.
>
> Prioridades máximas: preservar o jogo existente, garantir
> jogabilidade, criar variedade real entre biomas, oferecer destruição
> com impacto no gameplay e manter desempenho adequado em celulares
> Android e PC.

------------------------------------------------------------------------

## 11. Referências conceituais

As referências abaixo servem para estudar princípios de design, não para
copiar conteúdo ou assets:

-   **Returnal --- criação de inimigos e identidade por bioma:**
    https://blog.playstation.com/2021/04/14/creating-returnals-otherworldly-enemies-vfx-driven-tentacle-tech-and-deep-sea-inspirations/
-   **Red Faction: Guerrilla --- sistemas de terreno e destruição:**
    https://compendium.tallmove.com/systems/destructible-terrain
-   **GDC --- multiplayer level design em Red Faction:**
    https://www.gdcvault.com/play/1012330/Multiplayer-Level-Design-in-Red
-   **Teardown e ambientes destrutíveis --- análise de design:**
    https://www.gamedesignskills.com/game-design/games-with-destructible-environments/
-   **Centipedia --- ambientes destrutíveis:**
    https://centipedia.org/articles/destructible-environment
-   **GamesRadar --- exemplos de ambientes destrutíveis:**
    https://www.gamesradar.com/games-incredible-destructible-environments/

------------------------------------------------------------------------

## 12. Observação final

Este documento representa uma especificação de design e um plano
técnico. Ele não significa que os 15 mapas, eventos, chefes ou sistemas
já estejam implementados no repositório. A implementação deve começar
pela auditoria do projeto real e avançar por etapas, validando cada
entrega sem comprometer o que já funciona.
