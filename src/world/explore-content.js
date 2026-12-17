"use strict";
/* ---- conteúdo por mapa (EXPLORE_MAPS): regiões na ordem dos papéis
   [home, side, mini, elite, boss, extra?]; bounds na ordem canônica
   [norte, oeste, leste(faixa), sul]; split: 1 = elite se desdobra,
   2 = side se desdobra (6ª região). {mini}/{boss}/{elite0}/{elite1}
   são substituídos pelos nomes reais do ecossistema do mapa. ---- */
var EXPLORE_MAP_CONTENT = {
1: { rot: 0, mir: 0, split: 0,
  regions: [["BASE", "a arena original, agora com vizinhança"],
    ["HANGARES", "corredores de estrutura e coisa escondida"],
    ["ARSENAL SOTERRADO", "região opcional — o {mini} guarda o baú raro"],
    ["CAMPO MINADO", "artilharia viva e os dois elites do mapa"],
    ["PÁTIO DO GENERAL", "{boss}, em arena aberta"]],
  regionColors: ["#8a8f6a", "#6e7257", "#a84a33", "#c9905c", "#ff8a3d"],
  bounds: ["MURALHA", "ENCOSTA DE ENTULHO", "VALA INUNDADA", "CERCA DO SUL · ENTRADA"],
  strip: "#1d4a56", shortcutId: "portao_campo",
  rests: ["Descanso da Entrada Sul", "Descanso do Arsenal",
    "Descanso do Campo Minado", "Descanso do Pátio"],
  chests: ["Baú da Base", "Baú do Hangar", "Baú escondido", "Baú raro do Arsenal",
    "Baú do Campo Minado", "Baú do Pátio", "Baú da vala", "Baú do canto oeste"],
  lore: [
    ["REGISTRO DA ENTRADA", "“Ordem do dia, último dia: ninguém sai pela cerca do sul.",
      "A caravana do Firmino ainda cruza a estrada. Quem tiver moeda, compra; quem tiver coragem, explora. — assinado: a guarnição que ficou.”"],
    ["REGISTRO DOS HANGARES", "“Hangar 1 guarda relíquia boa atrás da emboscada. Hangar 2, só ferrugem e cão de combate.",
      "Atrás do depósito do fundo tem passagem que não está em mapa nenhum. Explode com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — a guarnição não vai mais precisar.",
      "A noite traz coisa pior que patrulha pra perto da vala. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO ARSENAL", "“O {mini} nunca desmobilizou. Ele guarda o baú raro como quem guarda a própria sombra.",
      "Flanqueia o escudo, espera o anel no chão e pune a recuperação. Sozinho, ele chama a matilha.”"],
    ["REGISTRO DO CAMPO MINADO", "“A artilharia não parou quando a guerra parou. Círculo no chão é aviso, não decoração.",
      "O portão do atalho abre por dentro, do lado do campo. Quem atravessa, volta pra Base em segundos.”"],
    ["REGISTRO DO PÁTIO", "“O {boss} espera no pátio como quem espera ordens que nunca vêm.",
      "Quando o céu fechar, é o Bombardeio de Saturação: sai dos círculos e cobra na recuperação. Derrubar ele aqui rende respeito e Poeira — o caminho pro próximo mapa continua sendo a run.”"]],
  rarePlace: "perto da vala", secretName: "passagem atrás do depósito",
  shortcutName: "portão do Campo Minado", roadName: "estrada do sul",
  portalPlace: "a noroeste dos Hangares" },
2: { rot: 1, mir: 0, split: 1,
  regions: [["ACAMPAMENTO DA QUEDA", "a arena original, entre destroços e areia"],
    ["NAVE PARTIDA", "corredores de casco e coisa escondida"],
    ["OÁSIS MORTO", "região opcional — o {mini} guarda o baú raro"],
    ["DUNAS DE SÍLICA", "cristais que explodem e os dois elites do mapa"],
    ["CRATERA DO DEVORADOR", "{boss}, em arena aberta"],
    ["PLANÍCIE DE VIDRO", "areia fundida, descanso e a rara da noite"]],
  bounds: ["CORDÃO DE DUNAS", "ENCOSTA DE SÍLICA", "RIO DE AREIA MOVEDIÇA", "CERCA DE OSSOS"],
  strip: "#8a6a3d",
  rests: ["Descanso da Queda", "Descanso do Oásis", "Descanso das Dunas", "Descanso da Cratera"],
  chests: ["Baú do Acampamento", "Baú da Nave", "Baú escondido", "Baú raro do Oásis",
    "Baú das Dunas", "Baú da Cratera", "Baú da areia movediça", "Baú do canto de vidro"],
  lore: [
    ["REGISTRO DA QUEDA", "“A nave caiu sem fazer barulho. O deserto é que fez, depois.",
      "A caravana do Firmino cruza a estrada de vidro. Compra água, vende coragem.”"],
    ["REGISTRO DA NAVE", "“O casco partido guarda relíquia boa atrás da emboscada. O resto é sílica e vespa.",
      "Atrás do compartimento selado tem passagem que não está em mapa nenhum. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou o compartimento. O baú é seu — a tripulação não vai mais precisar.",
      "À noite, coisa pior que patrulha anda perto do rio de areia. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO OÁSIS", "“O {mini} guarda água que não existe. Quem bebe da miragem, fica.”",
      "“Não segue a luz dele. Espera o círculo no chão e cobra na recuperação.”"],
    ["REGISTRO DAS DUNAS", "“Tempestade de areia empurra todo mundo — usa os cristais como cobertura, mas de longe.",
      "O portão de sílica abre por dentro, do lado das dunas. Quem atravessa, volta ao acampamento em segundos.”"],
    ["REGISTRO DA CRATERA", "“O {boss} dorme sob a areia e acorda com fome de mapa inteiro.",
      "Quando a duna abrir a boca, sai do anel e cobra na recuperação. Derrubar ele aqui rende Poeira — o próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio de areia", secretName: "compartimento selado da nave",
  shortcutName: "portão de sílica", roadName: "estrada de vidro",
  portalPlace: "perto da Nave Partida" },
3: { rot: 3, mir: 1, split: 2,
  regions: [["PRAÇA DA FEBRE", "a arena original, entre barracas vazias"],
    ["QUARTEIRÃO 13", "prédios em U e coisa escondida"],
    ["HOSPITAL SOTERRADO", "região opcional — o {mini} guarda o baú raro"],
    ["AVENIDA DOS DESABAMENTOS", "concreto caindo e os dois elites do mapa"],
    ["COBERTURA DO SÍNDICO", "{boss}, em arena aberta"],
    ["BECO DAS AMBULÂNCIAS", "sirenes mortas e o canto esquecido"]],
  bounds: ["MURALHA DE PRÉDIOS", "ENCOSTA DE ESCOMBRO", "CANAL DE ESGOTO", "GRADE DO METRÔ"],
  strip: "#1d3a2c",
  rests: ["Descanso da Praça", "Descanso do Hospital", "Descanso da Avenida", "Descanso da Cobertura"],
  chests: ["Baú da Praça", "Baú do Quarteirão", "Baú escondido", "Baú raro do Hospital",
    "Baú da Avenida", "Baú da Cobertura", "Baú do canal", "Baú do beco"],
  lore: [
    ["REGISTRO DA PRAÇA", "“Último boletim: ninguém sai pela grade do metrô. A febre cobra pedágio.”",
      "“A caravana do Firmino ainda cruza a avenida baixa. Quem tiver moeda, compra; quem tiver máscara, explora.”"],
    ["REGISTRO DO QUARTEIRÃO", "“O prédio da frente guarda relíquia boa atrás da emboscada. O de trás, só infectado e eco.”",
      "“Atrás da caixa d'água do fundo tem passagem que não está em planta nenhuma. Derruba com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — os moradores não vão mais precisar.”",
      "“À noite, coisa pior que ronda anda perto do canal. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO HOSPITAL", "“O {mini} ainda faz a ronda dos corredores, chaveiro na mão e febre nos olhos.”",
      "“Não deixa ele fechar distância: espera a pancada no chão e cobra na recuperação.”"],
    ["REGISTRO DA AVENIDA", "“Os prédios desabam em círculo marcado. Escombro bloqueia, machuca e derruba cobertura.”",
      "“O portão da garagem abre por dentro, do lado da avenida. Quem atravessa, volta à praça em segundos.”"],
    ["REGISTRO DA COBERTURA", "“O {boss} cobra o condomínio em vidas, do alto da cobertura.”",
      "“Quando o céu fechar, é o Desabamento Total: sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do canal de esgoto", secretName: "passagem atrás da caixa d'água",
  shortcutName: "portão da garagem", roadName: "avenida baixa",
  portalPlace: "perto do Quarteirão 13" },
4: { rot: 2, mir: 0, split: 0,
  regions: [["CLAREIRA DA ARENA", "a arena original, sob copas que brilham"],
    ["BOSQUE DOS ESPOROS", "troncos em U e coisa escondida"],
    ["CÍRCULO VERDE", "região opcional — o {mini} guarda o baú raro"],
    ["TRILHA DAS RAÍZES", "raízes vivas e os dois elites do mapa"],
    ["TRONO DA MÃE", "{boss}, em arena aberta"]],
  bounds: ["PAREDE DE CIPÓS", "ENCOSTA DE RAÍZES", "RIO LUMINOSO", "CERCA DE COGUMELOS"],
  strip: "#14424a",
  rests: ["Descanso da Clareira", "Descanso do Círculo", "Descanso da Trilha", "Descanso do Trono"],
  chests: ["Baú da Clareira", "Baú do Bosque", "Baú escondido", "Baú raro do Círculo",
    "Baú da Trilha", "Baú do Trono", "Baú do rio luminoso", "Baú do canto escuro"],
  lore: [
    ["REGISTRO DA CLAREIRA", "“A floresta acende quando escurece. Não é convite: é isca.”",
      "“A caravana do Firmino cruza a trilha de vagalumes. Compra com calma, a mata escuta.”"],
    ["REGISTRO DO BOSQUE", "“O bosque da frente guarda relíquia boa atrás da emboscada. O de trás, só esporo e aranha-lanterna.”",
      "“Atrás da raiz grossa do fundo tem passagem que não está em mapa nenhum. Corta com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — quem plantou não voltou.”",
      "“À noite, coisa pior que patrulha anda perto do rio luminoso. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO CÍRCULO", "“O {mini} é a floresta com braços emprestados. Ele guarda o baú raro como quem guarda a própria semente.”",
      "“Corta as raízes que ele planta e cobra na recuperação. Sozinho, ele se cura.”"],
    ["REGISTRO DA TRILHA", "“Raiz viva rompe o solo e fecha passagem — corta para abrir caminho.”",
      "“O portão de cipó abre por dentro, do lado da trilha. Quem atravessa, volta à clareira em segundos.”"],
    ["REGISTRO DO TRONO", "“A {boss} não mora na floresta: a floresta é o corpo dela.”",
      "“Quando o chão andar, é a Floresta que Anda: sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio luminoso", secretName: "passagem atrás da raiz grossa",
  shortcutName: "portão de cipó", roadName: "trilha de vagalumes",
  portalPlace: "perto do Bosque dos Esporos" },
5: { rot: 1, mir: 1, split: 2,
  regions: [["PÁTIO DO GUINCHO", "a arena original, entre trilhos e poeira"],
    ["GALERIAS BAIXAS", "túneis em U e coisa escondida"],
    ["POÇO DO ENGENHEIRO", "região opcional — o {mini} guarda o baú raro"],
    ["VEIO DE CRISTAL", "tremores, cristais e os dois elites do mapa"],
    ["CÂMARA DO NÚCLEO", "{boss}, em arena aberta"],
    ["RAMPA DOS VAGONETES", "trilhos mortos e o canto esquecido"]],
  bounds: ["PAREDE DA MONTANHA", "ENCOSTA DE PEDRA", "RIO SUBTERRÂNEO", "PORTÃO DA MINA"],
  strip: "#14333f",
  rests: ["Descanso do Guincho", "Descanso do Poço", "Descanso do Veio", "Descanso da Câmara"],
  chests: ["Baú do Guincho", "Baú das Galerias", "Baú escondido", "Baú raro do Poço",
    "Baú do Veio", "Baú da Câmara", "Baú do rio subterrâneo", "Baú da rampa"],
  lore: [
    ["REGISTRO DO GUINCHO", "“Último turno: ninguém sobe pelo portão da mina. A montanha cobra pedágio.”",
      "“A caravana do Firmino ainda cruza a rampa dos vagonetes. Quem tiver moeda, compra; quem tiver lanterna, explora.”"],
    ["REGISTRO DAS GALERIAS", "“A galeria da frente guarda relíquia boa atrás da emboscada. A de trás, só broca e larva.”",
      "“Atrás do cristal grosso do fundo tem passagem que não está em planta nenhuma. Explode com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — a turma do turno não vai mais precisar.”",
      "“À noite, coisa pior que ronda anda perto do rio subterrâneo. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO POÇO", "“O {mini} ouve a montanha respirar e guarda o baú raro no fundo do poço.”",
      "“Espera o salto dele, sai do círculo e cobra na recuperação.”"],
    ["REGISTRO DO VEIO", "“Tremor derruba teto em círculo marcado; cristal explode em energia.”",
      "“O portão do veio abre por dentro. Quem atravessa, volta ao pátio em segundos.”"],
    ["REGISTRO DA CÂMARA", "“O {boss} é o coração que bate na montanha. Cada batida redesenha a câmara.”",
      "“Quando o chão tremer em anéis, é o Coração Sísmico: sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio subterrâneo", secretName: "passagem atrás do cristal grosso",
  shortcutName: "portão do veio", roadName: "rampa dos vagonetes",
  portalPlace: "perto das Galerias Baixas" },
6: { rot: 0, mir: 1, split: 1,
  regions: [["ACAMPAMENTO DO GELO", "a arena original, sobre neve batida"],
    ["CAVERNAS DE GELO", "salas em U e coisa escondida"],
    ["ALTAR DA NEVASCA", "região opcional — o {mini} guarda o baú raro"],
    ["ENCOSTA DAS AVALANCHES", "gelo escorregadio e os dois elites do mapa"],
    ["LAGO DO LEVIATÃ", "{boss}, em arena aberta"],
    ["PLANÍCIE BRANCA", "descanso, vento e a rara da noite"]],
  bounds: ["CORDILHEIRA", "ENCOSTA DE NEVE", "RIO CONGELADO", "CERCA DE ESTACAS"],
  strip: "#7fb8cc",
  rests: ["Descanso do Acampamento", "Descanso do Altar", "Descanso da Encosta", "Descanso do Lago"],
  chests: ["Baú do Acampamento", "Baú das Cavernas", "Baú escondido", "Baú raro do Altar",
    "Baú da Encosta", "Baú do Lago", "Baú do rio congelado", "Baú do canto branco"],
  lore: [
    ["REGISTRO DO ACAMPAMENTO", "“Última fogueira: ninguém sai pela cerca de estacas. O inverno cobra pedágio.”",
      "“A caravana do Firmino cruza a estrada de neve. Compra lã, vende coragem.”"],
    ["REGISTRO DAS CAVERNAS", "“A caverna da frente guarda relíquia boa atrás da emboscada. A de trás, só lobo e eco.”",
      "“Atrás do bloco de gelo do fundo tem passagem que não está em mapa nenhum. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — a expedição não vai mais precisar.”",
      "“À noite, coisa pior que patrulha anda perto do rio congelado. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO ALTAR", "“O {mini} chama a neve pelo nome e guarda o baú raro no altar.”",
      "“Não fica no redemoinho dele: espera a chuva de gelo e cobra na recuperação.”"],
    ["REGISTRO DA ENCOSTA", "“Poça de gelo faz deslizar; avalanche desce em faixa marcada.”",
      "“O portão de gelo abre por dentro, do lado da encosta. Quem atravessa, volta ao acampamento em segundos.”"],
    ["REGISTRO DO LAGO", "“O {boss} é o inverno com dentes, dormindo sob o lago.”",
      "“Quando ele investir em cadeia, é a Avalanche Viva: sai da linha e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio congelado", secretName: "passagem atrás do bloco de gelo",
  shortcutName: "portão de gelo", roadName: "estrada de neve",
  portalPlace: "perto das Cavernas de Gelo" },
7: { rot: 3, mir: 0, split: 0,
  regions: [["CINZAL DA ARENA", "a arena original, entre cinza e brasa"],
    ["TÚNEIS DE ESCÓRIA", "galerias em U e coisa escondida"],
    ["FORJA DO SOPRADOR", "região opcional — o {mini} guarda o baú raro"],
    ["CAMPO DE ERUPÇÕES", "lava viva e os dois elites do mapa"],
    ["CALDEIRA DO REI", "{boss}, em arena aberta"]],
  bounds: ["PAREDE DA CALDEIRA", "ENCOSTA DE OBSIDIANA", "RIO DE LAVA", "CERCA DE PEDRA-PEZ"],
  strip: "#7a2c14",
  rests: ["Descanso do Cinzal", "Descanso da Forja", "Descanso das Erupções", "Descanso da Caldeira"],
  chests: ["Baú do Cinzal", "Baú dos Túneis", "Baú escondido", "Baú raro da Forja",
    "Baú das Erupções", "Baú da Caldeira", "Baú do rio de lava", "Baú do canto de cinza"],
  lore: [
    ["REGISTRO DO CINZAL", "“Última erupção: ninguém sai pela cerca de pedra-pez. O vale cobra pedágio em sola de bota.”",
      "“A caravana do Firmino cruza a estrada de cinza. Compra água, vende coragem.”"],
    ["REGISTRO DOS TÚNEIS", "“O túnel da frente guarda relíquia boa atrás da emboscada. O de trás, só salamandra e brasa.”",
      "“Atrás do cristal de enxofre do fundo tem passagem que não está em mapa nenhum. Explode com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — os mineiros não vão mais precisar.”",
      "“À noite, coisa pior que patrulha anda perto do rio de lava. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DA FORJA", "“O {mini} é o fole que nunca esfria e guarda o baú raro na forja.”",
      "“Sai do cone de fogo dele e cobra na recuperação.”"],
    ["REGISTRO DAS ERUPÇÕES", "“Erupção marcada abre poça de lava que fica. O chão seguro encolhe de verdade.”",
      "“O portão de obsidiana abre por dentro, do lado das erupções. Quem atravessa, volta ao cinzal em segundos.”"],
    ["REGISTRO DA CALDEIRA", "“O {boss} foi coroado em lava e redesenha as zonas seguras a cada fase.”",
      "“Quando o céu fechar, é a Erupção da Coroa: sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio de lava", secretName: "passagem atrás do cristal de enxofre",
  shortcutName: "portão de obsidiana", roadName: "estrada de cinza",
  portalPlace: "perto dos Túneis de Escória" },
8: { rot: 2, mir: 1, split: 1,
  regions: [["PLATAFORMA DA ARENA", "a arena original, sobre ferro afundado"],
    ["CASCO PARTIDO", "corredores em U e coisa escondida"],
    ["FAROL AFOGADO", "região opcional — o {mini} guarda o baú raro"],
    ["FOSSA DAS CORRENTES", "corrente viva e os dois elites do mapa"],
    ["NINHO DO KRAKEN", "{boss}, em arena aberta"],
    ["JARDIM DE OURIÇOS", "descanso, pressão e a rara da noite"]],
  bounds: ["PAREDE DA FOSSA", "ENCOSTA DE CORAL", "CANAL DA MARÉ", "GRADE DO PORTO"],
  strip: "#14424f",
  rests: ["Descanso da Plataforma", "Descanso do Farol", "Descanso da Fossa", "Descanso do Ninho"],
  chests: ["Baú da Plataforma", "Baú do Casco", "Baú escondido", "Baú raro do Farol",
    "Baú da Fossa", "Baú do Ninho", "Baú do canal", "Baú do jardim"],
  lore: [
    ["REGISTRO DA PLATAFORMA", "“Última maré: ninguém sai pela grade do porto. O abismo cobra pedágio em fôlego.”",
      "“A caravana do Firmino cruza a ponte de ferro. Compra com calma, a pressão escuta.”"],
    ["REGISTRO DO CASCO", "“O casco da frente guarda relíquia boa atrás da emboscada. O de trás, só enguia e ferrugem.”",
      "“Atrás da escotilha selada do fundo tem passagem que não está em planta nenhuma. Explode com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — a tripulação não vai mais precisar.”",
      "“À noite, coisa pior que patrulha anda perto do canal da maré. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO FAROL", "“O {mini} acende a luz que atrai para o fundo e guarda o baú raro.”",
      "“Não segue o redemoinho dele: espera a chuva de zonas e cobra na recuperação.”"],
    ["REGISTRO DA FOSSA", "“Corrente empurra em faixa e surto de inundação varre tudo.”",
      "“A comporta abre por dentro, do lado da fossa. Quem atravessa, volta à plataforma em segundos.”"],
    ["REGISTRO DO NINHO", "“O {boss} é o mar que aprendeu a forjar. Cada tentáculo é uma ferramenta.”",
      "“Quando a maré puxar em anel, é a Maré de Ferro: sai do círculo e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do canal da maré", secretName: "passagem atrás da escotilha selada",
  shortcutName: "comporta da fossa", roadName: "ponte de ferro",
  portalPlace: "perto do Casco Partido" },
9: { rot: 1, mir: 0, split: 2,
  regions: [["PÁTIO DAS OFERENDAS", "a arena original, entre colunas caídas"],
    ["TÚMULOS BAIXOS", "câmaras em U e coisa escondida"],
    ["CÂMARA DO CHAVEIRO", "região opcional — o {mini} guarda o baú raro"],
    ["AVENIDA DAS ARMADILHAS", "armadilhas antigas e os dois elites do mapa"],
    ["TRONO DAS MIL FACES", "{boss}, em arena aberta"],
    ["JARDIM DOS ESCARAVELHOS", "areia, ossos e o canto esquecido"]],
  bounds: ["MURALHA DA NECRÓPOLE", "ENCOSTA DE AREIA", "RIO DOS MORTOS", "PORTÃO DE BRONZE"],
  strip: "#2c4a3d",
  rests: ["Descanso das Oferendas", "Descanso da Câmara", "Descanso da Avenida", "Descanso do Trono"],
  chests: ["Baú das Oferendas", "Baú dos Túmulos", "Baú escondido", "Baú raro da Câmara",
    "Baú da Avenida", "Baú do Trono", "Baú do rio dos mortos", "Baú do jardim"],
  lore: [
    ["REGISTRO DAS OFERENDAS", "“Última oferenda: ninguém sai pelo portão de bronze. Os antigos cobram pedágio.”",
      "“A caravana do Firmino cruza a avenida de pedra. Compra com respeito, os mortos escutam.”"],
    ["REGISTRO DOS TÚMULOS", "“O túmulo da frente guarda relíquia boa atrás da emboscada. O de trás, só escaravelho e poeira.”",
      "“Atrás da laje selada do fundo tem passagem que não está em planta nenhuma. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — o dono do túmulo não vai mais precisar.”",
      "“À noite, coisa pior que ronda anda perto do rio dos mortos. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DA CÂMARA", "“O {mini} tem todas as chaves e guarda o baú raro como quem guarda o próprio nome.”",
      "“Ele some e aparece: espera o golpe de fenda e cobra na recuperação.”"],
    ["REGISTRO DA AVENIDA", "“Armadilha antiga dispara em círculo marcado; coluna cai e abre câmara.”",
      "“O portão da avenida abre por dentro. Quem atravessa, volta ao pátio em segundos.”"],
    ["REGISTRO DO TRONO", "“O {boss} julga com mil rostos e nenhum perdão.”",
      "“Quando as faces girarem em espiral, é o Julgamento: anda entre os projéteis e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio dos mortos", secretName: "passagem atrás da laje selada",
  shortcutName: "portão da avenida", roadName: "avenida de pedra",
  portalPlace: "perto dos Túmulos Baixos" },
10: { rot: 3, mir: 1, split: 0,
  regions: [["ILHA DA ARENA", "a arena original, sobre lama firme"],
    ["MANGUE FECHADO", "raízes em U e coisa escondida"],
    ["PORTO DO BARQUEIRO", "região opcional — o {mini} guarda o baú raro"],
    ["BREJO DO GÁS", "poças ácidas e os dois elites do mapa"],
    ["LAGOA DA HIDRA", "{boss}, em arena aberta"]],
  bounds: ["PAREDE DE CIPÓS", "ENCOSTA DE LODO", "CANAL ÁCIDO", "CERCA DE BAMBU"],
  strip: "#3d5c1d",
  rests: ["Descanso da Ilha", "Descanso do Porto", "Descanso do Brejo", "Descanso da Lagoa"],
  chests: ["Baú da Ilha", "Baú do Mangue", "Baú escondido", "Baú raro do Porto",
    "Baú do Brejo", "Baú da Lagoa", "Baú do canal ácido", "Baú do canto de lodo"],
  lore: [
    ["REGISTRO DA ILHA", "“Última travessia: ninguém sai pela cerca de bambu. O pântano cobra pedágio em bota.”",
      "“A caravana do Firmino cruza a passarela de tábuas. Compra com calma, o lodo escuta.”"],
    ["REGISTRO DO MANGUE", "“O mangue da frente guarda relíquia boa atrás da emboscada. O de trás, só sanguessuga e névoa.”",
      "“Atrás da raiz podre do fundo tem passagem que não está em mapa nenhum. Corta com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — quem escondeu não voltou.”",
      "“À noite, coisa pior que patrulha anda perto do canal ácido. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO PORTO", "“O {mini} cobra uma vida pela travessia e guarda o baú raro no porto.”",
      "“Sai do cone de gás dele e cobra na recuperação. Sozinho, ele chama a matilha.”"],
    ["REGISTRO DO BREJO", "“Poça ácida queima quem pisa e nuvem de gás deriva sem pressa.”",
      "“A cancela de bambu abre por dentro, do lado do brejo. Quem atravessa, volta à ilha em segundos.”"],
    ["REGISTRO DA LAGOA", "“A {boss} tem sete bocas e uma fome só. Cada fase abre poça nova.”",
      "“Quando as bocas cuspirem em leque, são as Sete Bocas de Lodo: anda entre as ondas e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do canal ácido", secretName: "passagem atrás da raiz podre",
  shortcutName: "cancela de bambu", roadName: "passarela de tábuas",
  portalPlace: "perto do Mangue Fechado" },
11: { rot: 2, mir: 0, split: 2,
  regions: [["ILHA DA ARENA", "a arena original, suspensa sobre as nuvens"],
    ["ILHAS PARTIDAS", "pontes em U e coisa escondida"],
    ["ÂNCORA DO MUNDO", "região opcional — o {mini} guarda o baú raro"],
    ["CORREDOR DAS RAJADAS", "vento vivo e os dois elites do mapa"],
    ["TRONO DAS NUVENS", "{boss}, em arena aberta"],
    ["ILHA DO FAROL", "sinos de vento e o canto esquecido"]],
  bounds: ["PAREDE DE NUVENS", "ENCOSTA DE PEDRA FLUTUANTE", "ABISMO DE VENTO", "CERCA DE CORDAS"],
  strip: "#a8c8d8",
  rests: ["Descanso da Ilha", "Descanso da Âncora", "Descanso do Corredor", "Descanso do Trono"],
  chests: ["Baú da Ilha", "Baú das Ilhas", "Baú escondido", "Baú raro da Âncora",
    "Baú do Corredor", "Baú do Trono", "Baú do abismo", "Baú do farol"],
  lore: [
    ["REGISTRO DA ILHA", "“Último voo: ninguém sai pela cerca de cordas. O céu cobra pedágio em equilíbrio.”",
      "“A caravana do Firmino cruza a ponte de cordas. Compra com calma, o vento escuta.”"],
    ["REGISTRO DAS ILHAS", "“A ilha da frente guarda relíquia boa atrás da emboscada. A de trás, só falcão e nuvem.”",
      "“Atrás da pedra-âncora do fundo tem passagem que não está em mapa nenhum. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — quem ancorou não voltou.”",
      "“À noite, coisa pior que patrulha anda perto do abismo de vento. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DA ÂNCORA", "“O {mini} segura as ilhas no lugar e guarda o baú raro na âncora.”",
      "“Não fica no redemoinho dele: espera a pancada e cobra na recuperação.”"],
    ["REGISTRO DO CORREDOR", "“Rajada empurra para a beirada e zona de queda joga longe.”",
      "“O portão de cordas abre por dentro, do lado do corredor. Quem atravessa, volta à ilha em segundos.”"],
    ["REGISTRO DO TRONO", "“O {boss} é o dono do céu e cobra aluguel em queda.”",
      "“Quando as zonas de mergulho marcarem o chão, é a Queda do Céu: sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do abismo de vento", secretName: "passagem atrás da pedra-âncora",
  shortcutName: "portão de cordas", roadName: "ponte de cordas",
  portalPlace: "perto das Ilhas Partidas" },
12: { rot: 1, mir: 1, split: 1,
  regions: [["PÁTIO DE CARGA", "a arena original, entre contêineres"],
    ["GALPÕES BAIXOS", "corredores em U e coisa escondida"],
    ["SALA DO GERENTE", "região opcional — o {mini} guarda o baú raro"],
    ["LINHA DAS PRENSAS", "esteiras vivas e os dois elites do mapa"],
    ["CÂMARA DO NÚCLEO", "{boss}, em arena aberta"],
    ["DEPÓSITO DE SUCATA", "descanso, óleo e a rara da noite"]],
  bounds: ["PAREDE DA FÁBRICA", "ENCOSTA DE SUCATA", "CANAL DE ÓLEO", "PORTÃO DE CARGA"],
  strip: "#2c2c33",
  rests: ["Descanso do Pátio", "Descanso da Sala", "Descanso da Linha", "Descanso da Câmara"],
  chests: ["Baú do Pátio", "Baú dos Galpões", "Baú escondido", "Baú raro da Sala",
    "Baú da Linha", "Baú da Câmara", "Baú do canal de óleo", "Baú da sucata"],
  lore: [
    ["REGISTRO DO PÁTIO", "“Último turno: ninguém sai pelo portão de carga. A fábrica cobra pedágio em hora extra.”",
      "“A caravana do Firmino cruza a rua de serviço. Compra com calma, as máquinas escutam.”"],
    ["REGISTRO DOS GALPÕES", "“O galpão da frente guarda relíquia boa atrás da emboscada. O de trás, só aranha rebocadora e óleo.”",
      "“Atrás da máquina selada do fundo tem passagem que não está em planta nenhuma. Explode com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — o turno da noite não vai mais precisar.”",
      "“À noite, coisa pior que ronda anda perto do canal de óleo. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DA SALA", "“O {mini} repete que a produção não pode parar e guarda o baú raro na sala.”",
      "“Ele chama a linha inteira: corta os reforços e cobra na recuperação.”"],
    ["REGISTRO DA LINHA", "“Esteira arrasta quem pisa e prensa desce em retângulo marcado.”",
      "“O portão da linha abre por dentro. Quem atravessa, volta ao pátio em segundos.”"],
    ["REGISTRO DA CÂMARA", "“O {boss} é a fábrica que se fabrica. Cada fase monta um problema novo.”",
      "“Quando a linha final ligar, sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do canal de óleo", secretName: "passagem atrás da máquina selada",
  shortcutName: "portão da linha", roadName: "rua de serviço",
  portalPlace: "perto dos Galpões Baixos" },
13: { rot: 0, mir: 1, split: 0,
  regions: [["PLATAFORMA DA ARENA", "a arena original, flutuando no vazio"],
    ["FRAGMENTOS BAIXOS", "ilhas em U e coisa escondida"],
    ["PORTA DA FENDA", "região opcional — o {mini} guarda o baú raro"],
    ["CAMPO DE PORTAIS", "fendas vivas e os dois elites do mapa"],
    ["PRANCHETA DO ARQUITETO", "{boss}, em arena aberta"]],
  bounds: ["PAREDE DO VAZIO", "ENCOSTA DE FRAGMENTOS", "RIO DE ESTRELAS", "CERCA DE LUZ"],
  strip: "#241d38",
  rests: ["Descanso da Plataforma", "Descanso da Porta", "Descanso do Campo", "Descanso da Prancheta"],
  chests: ["Baú da Plataforma", "Baú dos Fragmentos", "Baú escondido", "Baú raro da Porta",
    "Baú do Campo", "Baú da Prancheta", "Baú do rio de estrelas", "Baú do canto apagado"],
  lore: [
    ["REGISTRO DA PLATAFORMA", "“Último desenho: ninguém sai pela cerca de luz. A dimensão cobra pedágio em memória.”",
      "“A caravana do Firmino cruza a ponte de fragmentos. Compra com calma, o vazio escuta.”"],
    ["REGISTRO DOS FRAGMENTOS", "“O fragmento da frente guarda relíquia boa atrás da emboscada. O de trás, só eco faminto.”",
      "“Atrás do cristal de fenda do fundo tem passagem que não está em mapa nenhum. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — quem desenhou apagou o resto.”",
      "“À noite, coisa pior que patrulha anda perto do rio de estrelas. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DA PORTA", "“O {mini} decide quem atravessa e guarda o baú raro na porta.”",
      "“Ele some e aparece: espera o golpe de fenda e cobra na recuperação.”"],
    ["REGISTRO DO CAMPO", "“Portal liga lados opostos: pisar num sai no outro — vale para você e para os bichos.”",
      "“O portão de luz abre por dentro, do lado do campo. Quem atravessa, volta à plataforma em segundos.”"],
    ["REGISTRO DA PRANCHETA", "“O {boss} desenha e apaga mundos. Você é um rascunho teimoso.”",
      "“Quando o anel de fendas fechar, é o Desenho Apagado: anda entre os projéteis e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio de estrelas", secretName: "passagem atrás do cristal de fenda",
  shortcutName: "portão de luz", roadName: "ponte de fragmentos",
  portalPlace: "perto dos Fragmentos Baixos" },
14: { rot: 2, mir: 1, split: 2,
  regions: [["CLAREIRA DA ARENA", "a arena original, entre pegadas gigantes"],
    ["BOSQUE DOS NINHOS", "árvores em U e coisa escondida"],
    ["NINHO DA MATRIARCA", "região opcional — a {mini} guarda o baú raro"],
    ["ENCOSTA DAS ROCHAS", "rochas rolando e os dois elites do mapa"],
    ["VALE DO BRONTOSSAURO", "{boss}, em arena aberta"],
    ["CAMPO DE OSSOS", "fósseis, vento e o canto esquecido"]],
  bounds: ["PAREDE DA ENCOSTA", "ENCOSTA DE PEDRA", "RIO DOS COLOSSOS", "CERCA DE OSSOS"],
  strip: "#2c5c66",
  rests: ["Descanso da Clareira", "Descanso do Ninho", "Descanso da Encosta", "Descanso do Vale"],
  chests: ["Baú da Clareira", "Baú do Bosque", "Baú escondido", "Baú raro do Ninho",
    "Baú da Encosta", "Baú do Vale", "Baú do rio", "Baú dos ossos"],
  lore: [
    ["REGISTRO DA CLAREIRA", "“Última migração: ninguém sai pela cerca de ossos. O vale cobra pedágio em pegada.”",
      "“A caravana do Firmino cruza a trilha dos colossos. Compra com calma, o chão escuta.”"],
    ["REGISTRO DO BOSQUE", "“O bosque da frente guarda relíquia boa atrás da emboscada. O de trás, só raptor e ninho.”",
      "“Atrás da pedra de ninho do fundo tem passagem que não está em mapa nenhum. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — quem escondeu virou fóssil.”",
      "“À noite, coisa pior que patrulha anda perto do rio dos colossos. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO NINHO", "“A {mini} trata montanha como filhote e guarda o baú raro no ninho.”",
      "“Espera a pancada em anel, sai do círculo e cobra na recuperação.”"],
    ["REGISTRO DA ENCOSTA", "“Rocha desce a encosta atravessando tudo: derruba cobertura e quem estiver no caminho.”",
      "“A cancela de pedra abre por dentro, do lado da encosta. Quem atravessa, volta à clareira em segundos.”"],
    ["REGISTRO DO VALE", "“O {boss} é o passo que move a terra. Cada pisada é um terremoto pequeno.”",
      "“Quando os anéis tremerem, sai dos círculos e cobra na recuperação. O próximo mapa continua sendo pela run.”"]],
  rarePlace: "perto do rio dos colossos", secretName: "passagem atrás da pedra de ninho",
  shortcutName: "cancela de pedra", roadName: "trilha dos colossos",
  portalPlace: "perto do Bosque dos Ninhos" },
15: { rot: 0, mir: 1, split: 1,
  regions: [["PÁTIO DA ARENA", "a arena original, diante da última muralha"],
    ["QUARTÉIS DO FIM", "salas em U e coisa escondida"],
    ["ESCRITÓRIO DO CHANCELER", "região opcional — o {mini} guarda o baú raro"],
    ["CAMPO DO ANEL", "o anel que encolhe e os dois elites do mapa"],
    ["TRONO DA ENTIDADE", "{boss}, em arena aberta"],
    ["JARDIM DE CINZAS", "descanso, silêncio e a rara da noite"]],
  bounds: ["ÚLTIMA MURALHA", "ENCOSTA DE CINZAS", "RIO DE FOGO", "PORTÃO DO FIM"],
  strip: "#7a1d14",
  rests: ["Descanso do Pátio", "Descanso do Escritório", "Descanso do Campo", "Descanso do Trono"],
  chests: ["Baú do Pátio", "Baú dos Quartéis", "Baú escondido", "Baú raro do Escritório",
    "Baú do Campo", "Baú do Trono", "Baú do rio de fogo", "Baú das cinzas"],
  lore: [
    ["REGISTRO DO PÁTIO", "“Última ordem: ninguém sai pelo portão do fim. A fortaleza cobra pedágio em nome.”",
      "“A caravana do Firmino cruza a estrada de cinzas. Compra com calma, o fim escuta.”"],
    ["REGISTRO DOS QUARTÉIS", "“O quartel da frente guarda relíquia boa atrás da emboscada. O de trás, só arauto e silêncio.”",
      "“Atrás do selo de pedra do fundo tem passagem que não está em planta nenhuma. Quebra com cuidado.”"],
    ["REGISTRO ESCONDIDO", "“Se você leu isto, achou a passagem. O baú é seu — a guarnição do fim não vai mais precisar.”",
      "“À noite, coisa pior que patrulha anda perto do rio de fogo. Volta antes do escuro, ou volta armado.”"],
    ["REGISTRO DO ESCRITÓRIO", "“O {mini} assina o seu nome no livro e guarda o baú raro no escritório.”",
      "“Não deixa a maldição te arrastar: espera a invocação e cobra na recuperação.”"],
    ["REGISTRO DO CAMPO", "“O anel seguro encolhe com o tempo e com as fases da Entidade.”",
      "“O portão do anel abre por dentro, do lado do campo. Quem atravessa, volta ao pátio em segundos.”"],
    ["REGISTRO DO TRONO", "“A {boss} é o fim com nome e endereço. A arena termina transformada pelo confronto.”",
      "“Quando o anel fechar de vez, é o Fim do Anel: fica dentro, sai dos círculos e cobra na recuperação. Vencer aqui não fecha a campanha — a run de nós continua sendo o caminho.”"]],
  rarePlace: "perto do rio de fogo", secretName: "passagem atrás do selo de pedra",
  shortcutName: "portão do anel", roadName: "estrada de cinzas",
  portalPlace: "perto dos Quartéis do Fim" }
};
function exploreRegionCount(idx) {
  var c = EXPLORE_MAP_CONTENT[idx];
  return c ? c.regions.length : 5;
}

/* ===== Expansão Mundial — território de fronteira (15 mapas) =====
   Cada mapa ganha território físico novo a leste e ao sul do núcleo
   original (que fica intacto, nas mesmas coordenadas: save antigo
   continua válido): 3 regiões nomeadas, baús/descansos/registros,
   patrulhas, torre de observação, boca de subterrâneo e portais de
   passagem para os mapas vizinhos. Layout e geometria autorais por
   mapa (EXPLORE_FRONTIER_LAYOUTS: posições, rotas e estruturas
   próprias de cada bioma, sem molde repetido), sempre com folga de
   POIs/rotas/estradas (flood fill nos testes confirma alcance).
   Dimensões reais:
   núcleo 4800×3600 (ou 3600×4800) + 2400 a leste + 1800 ao sul. */
var EXPLORE_EXPAND_E = 2400, EXPLORE_EXPAND_S = 1800;
var EXPLORE_FRONTIER_CONTENT = {
1: { east: ["CAMPO DE TIRO VELHO", "alvos enferrujados e a torre vigiando a fronteira"],
  south: ["VALA BAIXA", "a estrada do sul continua além da cerca"],
  se: ["POSTO DA FRONTEIRA", "o portão de passagem para o próximo território"],
  cave: "TÚNEL DE SUPRIMENTOS" },
2: { east: ["DUNAS DO SINAL", "antenas enterradas piscando para o céu"],
  south: ["LEITO DE SÍLICA", "o rio de areia seca corre para o sul"],
  se: ["TORRE DA QUEDA", "destroço alto e o portão de passagem"],
  cave: "GRUTA DO CASCO" },
3: { east: ["AVENIDA SEM NOME", "prédios que a febre apagou do mapa"],
  south: ["BAIRRO ALAGADO", "ruas baixas onde o canal transborda"],
  se: ["TERMINAL MORTO", "ônibus parados e o portão de passagem"],
  cave: "ESTAÇÃO SUBTERRÂNEA" },
4: { east: ["COPAS ALTAS", "a floresta sobe e a luz muda de cor"],
  south: ["RAIZ PROFUNDA", "raízes grossas como estradas vivas"],
  se: ["CLAREIRA DO ECO", "o som volta diferente e o portão espera"],
  cave: "CAVERNA DAS RAÍZES VIVAS" },
5: { east: ["VEIO LESTE", "cristais expostos na parede da montanha"],
  south: ["RAMPA FUNDA", "vagonetes parados na descida sem fim"],
  se: ["FORNO APAGADO", "cinza fria e o portão de passagem"],
  cave: "GALERIA DO NÚCLEO" },
6: { east: ["CRISTA DO VENTO", "neve dura e vista até onde o olho alcança"],
  south: ["VALE BRANCO", "silêncio, pegadas e gelo que estala"],
  se: ["PORTO DE GELO", "barcos presos no lago e o portão de passagem"],
  cave: "GRUTA DE GELO AZUL" },
7: { east: ["COSTÃO DE CINZA", "encosta quente com veios de brasa"],
  south: ["RIO SECO DE LAVA", "o leito negro ainda guarda calor"],
  se: ["FORJA VELHA", "bigornas de pedra e o portão de passagem"],
  cave: "TÚNEL DE ESCÓRIA" },
8: { east: ["FOSSA LESTE", "a parede do abismo desce sem fundo visível"],
  south: ["JARDIM DE PRESSÃO", "corais e coisas que brilham no escuro"],
  se: ["CASCO DO FAROL", "ferro afundado e o portão de passagem"],
  cave: "GRUTA DA MARÉ BAIXA" },
9: { east: ["AVENIDA DOS REIS", "estátuas sem rosto guardando a passagem"],
  south: ["CAMPO DE OFERENDAS", "vasos quebrados de mil anos atrás"],
  se: ["PORTA DO JULGAMENTO", "bronze antigo e o portão de passagem"],
  cave: "CÂMARA FUNERÁRIA" },
10: { east: ["MANGUE ALTO", "raízes como pernas sobre a água ácida"],
  south: ["BREJO SEM FUNDO", "lodo que engole bota e coragem"],
  se: ["ILHA DO GÁS", "névoa verde e o portão de passagem"],
  cave: "GRUTA DO LODO" },
11: { east: ["ILHA DO VENTO LESTE", "a rajada nasce aqui e atravessa o céu"],
  south: ["PONTE BAIXA", "cordas velhas sobre o abismo de nuvens"],
  se: ["FAROL DO ABISMO", "sino de vento e o portão de passagem"],
  cave: "GRUTA SUSPENSA" },
12: { east: ["LINHA MORTA", "esteiras paradas no meio do turno eterno"],
  south: ["PÁTIO DE SUCATA FUNDO", "montanhas de máquina que já foi gente"],
  se: ["GALPÃO DO NÚCLEO", "o coração desligado e o portão de passagem"],
  cave: "SUBSOLO DA FÁBRICA" },
13: { east: ["FRAGMENTO LESTE", "pedaço de mundo que não encaixa em nenhum"],
  south: ["MAR DE ESTRELAS BAIXO", "o chão reflete um céu que não existe"],
  se: ["PORTA SEM PAREDE", "uma porta aberta no vazio e a passagem"],
  cave: "FENDA INTERIOR" },
14: { east: ["ENCOSTA DOS GIGANTES", "pegadas do tamanho de casas na pedra"],
  south: ["CAMPO DE PEGADAS", "a manada passou por aqui faz tempo"],
  se: ["NINHO ALTO", "ovos de pedra e o portão de passagem"],
  cave: "GRUTA DOS OSSOS" },
15: { east: ["MURALHA EXTERNA", "a última parede antes do fim do mundo"],
  south: ["ESTRADA DAS CINZAS", "cinza até onde a vista alcança"],
  se: ["PORTÃO DO ANEL EXTERNO", "o anel vigia e a passagem espera"],
  cave: "CRIPTA DA ENTIDADE" }
};
/* Layout autoral de cada mapa (dados, nao molde): posicoes intencionais
   por bioma para torre, boca do subterraneo, portais, passagens do
   nucleo, baus, descansos, registros, patrulhas (modo/rota), estradas,
   perigos e estruturas de geometria. Coordenadas por zona do territorio
   novo: "E" [dx a partir do nucleo, fracao da altura do nucleo],
   "S" [fracao da largura do nucleo, dy], "SE" [dx, dy],
   "A" [x, y] absoluto (Mapa 1, posicoes originais aprovadas),
   "W" [dy] borda oeste do sul, "Sedge" [fx] borda sul.
   Estradas: [largura, ponto...] com referencias "pE"/"pS" (passagens),
   "T" torre, "C" subterraneo, "N" portal seguinte, "P" portal anterior.
   Geometria: estruturas nomeadas por mapa (anel, U, colunata,
   zigue-zague, corredor de paredes paralelas, cruz, blocos, escada)
   + props destrutiveis autorais; a folga de POIs/rotas e validada em
   exploreFrontierGeometry e o flood fill prova o alcance. */
var EXPLORE_FRONTIER_LAYOUTS = {
1: { passE: .62, passS: .50,
  tower: ["A", 3780, 3080], cave: ["A", 1320, 3180],
  portalNext: ["SE", 2100, 900], portalPrev: ["W", 900],
  labelE: [1150, .38], labelS: [.42, 560], labelSE: [1150, 560],
  chests: [["E", 1980, .16], ["S", .84, 1380], ["SE", 640, 1320]],
  rests: [["E", 560, .44], ["S", .16, 460]],
  lore: [["E", 480, .82], ["SE", 1880, 1420]],
  hazards: [["E", 1250, .68], ["S", .55, 1350]],
  elite: ["SE", 1250, 950, 0],
  records: [
    ["E", 650, .14, "territory", 0], ["E", 1500, .30, "patrol", 1, ["r", 520, 340]],
    ["E", 2050, .48, "ambush", 2], ["E", 900, .80, "territory", 3],
    ["E", 1900, .88, "night", 4], ["S", .24, 720, "patrol", 2, ["h", 640, 0]],
    ["S", .62, 1250, "territory", 1], ["S", .88, 680, "ambush", 0],
    ["S", .44, 1520, "night", 3], ["SE", 600, 1250, "territory", 4],
    ["SE", 1650, 1350, "patrol", 0, ["R", -520, -340]],
    ["SE", 2050, 480, "territory", 2], ["E", 420, .58, "territory", 1],
    ["S", .70, 360, "territory", 4]],
  roads: [
    [96, "pE", ["E", 1000, .62], ["SE", 1000, 900], "N"],
    [96, "P", ["S", .30, 900], "pS"],
    [72, ["E", 1500, .18], ["E", 1500, .62]],
    [72, ["SE", 1250, 1250], ["S", .72, 1250]]],
  geo: [
    ["zig", "E", 700, .24, 4, 300, 170, "h"],
    ["corr", "E", 1350, .80, 1100, 420, "h"],
    ["ring", "SE", 1250, 950, 400, 3],
    ["blocks", "S", .80, 950, 0],
    ["col", "S", .30, 1180, 5, 230, "h"],
    ["u", "E", 1850, .34, 560, 480, 3]],
  props: [["boom", "E", 1150, .50], ["cover", "E", 1750, .68],
    ["crate", "S", .58, 760], ["barrel", "SE", 900, 620],
    ["cover", "SE", 1700, 1150], ["boom", "S", .34, 1420]] },
2: { passE: .34, passS: .68,
  tower: ["SE", 1500, 560], cave: ["E", 720, .15],
  portalNext: ["E", 2100, .20], portalPrev: ["Sedge", .16],
  labelE: [1200, .52], labelS: [.40, 520], labelSE: [1050, 980],
  chests: [["E", 1920, .58], ["S", .30, 1380], ["SE", 620, 1260]],
  rests: [["E", 540, .42], ["S", .80, 460]],
  lore: [["E", 460, .80], ["SE", 1920, 1420]],
  hazards: [["E", 1350, .70], ["S", .58, 1180]],
  elite: ["SE", 1150, 920, 1],
  records: [
    ["E", 620, .34, "ambush", 2], ["E", 1550, .44, "territory", 0],
    ["E", 2000, .78, "ambush", 3], ["E", 950, .88, "night", 1],
    ["E", 1750, .10, "territory", 4], ["S", .18, 760, "patrol", 1, ["t", 420, 340]],
    ["S", .52, 1320, "ambush", 4], ["S", .86, 900, "territory", 2],
    ["S", .38, 420, "night", 0], ["SE", 560, 620, "territory", 3],
    ["SE", 1850, 980, "patrol", 2, ["l", -560, 380]],
    ["SE", 900, 1480, "ambush", 1], ["E", 430, .62, "territory", 3],
    ["S", .70, 1520, "territory", 4]],
  roads: [
    [92, "pE", ["E", 1050, .34], ["E", 1700, .24], "N"],
    [92, "pS", ["S", .68, 820], ["S", .36, 1280], "P"],
    [72, "T", ["SE", 1500, 1220], ["S", .82, 1220]],
    [68, "C", ["E", 720, .34]]],
  geo: [
    ["steps", "E", 650, .62, 5, 1],
    ["ring", "SE", 1150, 920, 400, 3],
    ["blocks", "S", .55, 850, 1],
    ["zig", "S", .30, 1050, 4, 280, 160, "h"],
    ["col", "E", 1450, .16, 4, 260, "v"],
    ["u", "SE", 1850, 520, 520, 440, 2]],
  props: [["boom", "E", 1200, .52], ["crate", "E", 1850, .86],
    ["cover", "S", .44, 620], ["barrel", "SE", 800, 820],
    ["cover", "SE", 1650, 1280], ["boom", "S", .90, 1280]] },
3: { passE: .72, passS: .30,
  tower: ["E", 1650, .14], cave: ["S", .74, 1250],
  portalNext: ["SE", 2100, 1380], portalPrev: ["W", 420],
  labelE: [1050, .40], labelS: [.34, 600], labelSE: [1100, 640],
  chests: [["E", 700, .86], ["S", .22, 1420], ["SE", 1880, 520]],
  rests: [["E", 520, .58], ["S", .88, 460]],
  lore: [["E", 430, .30], ["SE", 620, 1420]],
  hazards: [["E", 1250, .66], ["S", .40, 1180]],
  elite: ["E", 1250, .48, 0],
  records: [
    ["E", 650, .22, "patrol", 0, ["v", 0, 620]],
    ["E", 1950, .36, "territory", 1], ["E", 900, .68, "ambush", 2],
    ["E", 1750, .88, "patrol", 3, ["r", -480, -320]],
    ["E", 2050, .08, "night", 4], ["S", .16, 820, "territory", 2],
    ["S", .46, 1320, "patrol", 4, ["h", 620, 0]],
    ["S", .62, 520, "ambush", 1], ["S", .90, 1050, "territory", 0],
    ["SE", 600, 620, "patrol", 3, ["R", 520, 340]],
    ["SE", 1500, 1050, "territory", 2], ["SE", 1950, 900, "ambush", 4],
    ["E", 440, .78, "territory", 3], ["S", .30, 380, "night", 1]],
  roads: [
    [100, "pE", ["E", 900, .72], ["SE", 900, 1050], ["SE", 1650, 1380], "N"],
    [92, "P", ["S", .30, 700], "pS"],
    [76, "T", ["E", 1650, .44], ["E", 1250, .62]],
    [72, "C", ["S", .74, 700], ["SE", 700, 700]]],
  geo: [
    ["corr", "E", 1250, .48, 1500, 460, "v"],
    ["blocks", "E", 750, .36, 2],
    ["u", "SE", 1250, 900, 640, 520, 0],
    ["col", "S", .40, 950, 6, 220, "h"],
    ["zig", "S", .78, 760, 3, 300, 180, "v"],
    ["ring", "SE", 1880, 520, 300, 3]],
  props: [["cover", "E", 850, .52], ["boom", "E", 1900, .62],
    ["crate", "S", .56, 1080], ["barrel", "SE", 950, 1180],
    ["cover", "SE", 1600, 700], ["boom", "S", .12, 1180]] },
4: { passE: .44, passS: .58,
  tower: ["S", .14, 620], cave: ["E", 1750, .78],
  portalNext: ["E", 2100, .40], portalPrev: ["Sedge", .55],
  labelE: [1100, .30], labelS: [.50, 500], labelSE: [1150, 700],
  chests: [["E", 650, .18], ["S", .86, 1350], ["SE", 1920, 1250]],
  rests: [["E", 1920, .58], ["S", .38, 480]],
  lore: [["E", 480, .54], ["SE", 620, 520]],
  hazards: [["E", 1100, .66], ["S", .66, 1250]],
  elite: ["S", .62, 950, 1],
  records: [
    ["E", 700, .36, "night", 1], ["E", 1450, .22, "territory", 2],
    ["E", 2000, .62, "ambush", 0], ["E", 950, .88, "night", 3],
    ["E", 1850, .10, "territory", 4], ["S", .28, 1050, "patrol", 0, ["t", 460, -360]],
    ["S", .48, 1420, "night", 2], ["S", .90, 760, "ambush", 4],
    ["S", .18, 1380, "territory", 3], ["SE", 650, 1050, "territory", 1],
    ["SE", 1450, 620, "patrol", 4, ["l", 520, 420]],
    ["SE", 2000, 900, "night", 0], ["E", 440, .70, "territory", 2],
    ["S", .74, 380, "territory", 1]],
  roads: [
    [88, "pE", ["E", 1100, .44], ["E", 1750, .40], "N"],
    [88, "T", ["S", .38, 900], ["S", .55, 1280], "P"],
    [70, "pS", ["S", .58, 700], ["SE", 800, 700]],
    [68, "C", ["E", 1750, .58]]],
  geo: [
    ["ring", "S", .62, 950, 380, 0],
    ["col", "S", .36, 1150, 6, 240, "h"],
    ["zig", "E", 850, .62, 4, 300, 180, "v"],
    ["u", "SE", 1250, 950, 600, 500, 3],
    ["blocks", "E", 1500, .16, 3],
    ["cross", "SE", 850, 1420, 240]],
  props: [["boom", "E", 1200, .36], ["cover", "E", 2050, .86],
    ["crate", "S", .50, 760], ["barrel", "SE", 950, 1180],
    ["cover", "SE", 1650, 520], ["boom", "S", .92, 1150]] },
5: { passE: .56, passS: .42,
  tower: ["E", 600, .82], cave: ["SE", 1250, 1180],
  portalNext: ["SE", 2100, 640], portalPrev: ["W", 1180],
  labelE: [1200, .34], labelS: [.46, 560], labelSE: [1100, 620],
  chests: [["E", 1880, .16], ["S", .16, 520], ["SE", 620, 420]],
  rests: [["E", 1520, .62], ["S", .70, 1400]],
  lore: [["E", 460, .34], ["S", .48, 840]],
  hazards: [["E", 1300, .76], ["S", .30, 1250]],
  elite: ["E", 1250, .44, 0],
  records: [
    ["E", 700, .22, "territory", 0], ["E", 1750, .36, "patrol", 1, ["r", 460, 380]],
    ["E", 2050, .70, "territory", 2], ["E", 1050, .90, "ambush", 3],
    ["E", 1900, .08, "night", 4], ["S", .24, 980, "territory", 2],
    ["S", .56, 520, "patrol", 3, ["v", 0, 560]],
    ["S", .88, 900, "territory", 1], ["S", .38, 1480, "night", 0],
    ["SE", 650, 900, "territory", 4], ["SE", 1750, 1250, "patrol", 0, ["R", -520, -360]],
    ["SE", 1980, 980, "ambush", 2], ["E", 440, .62, "territory", 4],
    ["S", .78, 380, "territory", 3]],
  roads: [
    [94, "pE", ["E", 1100, .56], ["SE", 1400, 900], "N"],
    [90, "P", ["S", .42, 1180], "pS"],
    [72, "T", ["E", 600, .56], ["E", 1000, .44]],
    [70, "C", ["SE", 1250, 760], ["S", .80, 760]]],
  geo: [
    ["corr", "E", 1250, .30, 1300, 420, "h"],
    ["corr", "E", 1250, .68, 1300, 420, "h"],
    ["cross", "SE", 1250, 1180, 340],
    ["u", "S", .52, 1050, 620, 480, 0],
    ["blocks", "E", 1850, .86, 0],
    ["col", "S", .22, 1250, 4, 240, "v"]],
  props: [["boom", "E", 900, .48], ["crate", "E", 1650, .84],
    ["cover", "S", .62, 760], ["barrel", "SE", 900, 620],
    ["cover", "SE", 1650, 1420], ["boom", "S", .90, 1320]] },
6: { passE: .30, passS: .74,
  tower: ["E", 1850, .14], cave: ["S", .46, 1180],
  portalNext: ["E", 2100, .32], portalPrev: ["Sedge", .82],
  labelE: [1050, .52], labelS: [.34, 540], labelSE: [1100, 620],
  chests: [["E", 700, .66], ["S", .12, 1380], ["SE", 1780, 1320]],
  rests: [["E", 560, .38], ["S", .86, 480]],
  lore: [["E", 1250, .52], ["SE", 620, 1420]],
  hazards: [["E", 1400, .80], ["S", .62, 900]],
  elite: ["SE", 1200, 900, 1],
  records: [
    ["E", 650, .20, "territory", 1], ["E", 1400, .38, "patrol", 2, ["l", 560, 360]],
    ["E", 2000, .56, "ambush", 3], ["E", 950, .86, "night", 0],
    ["E", 1850, .90, "territory", 4], ["S", .20, 760, "patrol", 3, ["h", 680, 0]],
    ["S", .58, 1420, "territory", 2], ["S", .90, 1020, "ambush", 1],
    ["S", .30, 420, "night", 4], ["SE", 620, 620, "territory", 0],
    ["SE", 1800, 820, "patrol", 1, ["t", -440, 380]],
    ["SE", 950, 1480, "territory", 3], ["E", 440, .78, "territory", 2],
    ["S", .70, 360, "territory", 0]],
  roads: [
    [90, "pE", ["E", 1200, .30], "N"],
    [90, "pS", ["S", .74, 900], "P"],
    [70, "T", ["E", 1850, .32], ["E", 1400, .52]],
    [70, "C", ["S", .46, 700], ["SE", 700, 700]]],
  geo: [
    ["steps", "E", 700, .50, 6, 1],
    ["col", "S", .36, 950, 6, 230, "h"],
    ["ring", "SE", 1200, 900, 400, 0],
    ["zig", "S", .72, 1150, 4, 300, 170, "h"],
    ["cross", "E", 1650, .72, 300],
    ["u", "SE", 1850, 480, 520, 420, 2]],
  props: [["boom", "E", 1100, .62], ["cover", "E", 2050, .44],
    ["crate", "S", .52, 640], ["barrel", "SE", 900, 1180],
    ["cover", "SE", 1600, 620], ["boom", "S", .14, 1050]] },
7: { passE: .64, passS: .36,
  tower: ["SE", 1780, 420], cave: ["E", 900, .46],
  portalNext: ["SE", 2100, 1420], portalPrev: ["W", 760],
  labelE: [1250, .24], labelS: [.48, 540], labelSE: [1050, 900],
  chests: [["E", 1920, .14], ["S", .84, 1380], ["SE", 620, 1250]],
  rests: [["E", 560, .72], ["S", .20, 480]],
  lore: [["E", 1520, .64], ["SE", 1050, 760]],
  hazards: [["E", 1450, .82], ["S", .58, 1180]],
  elite: ["S", .55, 920, 0],
  records: [
    ["E", 650, .18, "territory", 0], ["E", 1600, .34, "territory", 1],
    ["E", 2050, .58, "ambush", 2], ["E", 1100, .84, "night", 3],
    ["E", 1900, .90, "territory", 4], ["S", .22, 1020, "patrol", 2, ["r", 540, -360]],
    ["S", .72, 620, "ambush", 4], ["S", .90, 1050, "night", 1],
    ["S", .36, 1420, "night", 0], ["SE", 650, 620, "territory", 3],
    ["SE", 1500, 1150, "patrol", 4, ["v", 0, -520]],
    ["SE", 1980, 900, "ambush", 2], ["E", 440, .62, "ambush", 1],
    ["S", .64, 380, "territory", 3]],
  roads: [
    [94, "pE", ["E", 1150, .64], ["SE", 1150, 1150], ["SE", 1750, 1420], "N"],
    [90, "P", ["S", .36, 760], "pS"],
    [72, "T", ["SE", 1400, 760], ["SE", 1050, 1050]],
    [70, "C", ["E", 900, .64], ["E", 1150, .64]]],
  geo: [
    ["zig", "E", 750, .26, 5, 300, 180, "v"],
    ["ring", "S", .55, 920, 390, 0],
    ["blocks", "SE", 1500, 900, 2],
    ["corr", "S", .40, 1250, 1100, 400, "h"],
    ["steps", "E", 1600, .14, 4, -1],
    ["col", "SE", 700, 900, 4, 240, "v"]],
  props: [["boom", "E", 1250, .52], ["crate", "E", 1850, .72],
    ["cover", "S", .68, 900], ["barrel", "SE", 950, 520],
    ["cover", "SE", 1700, 1250], ["boom", "S", .14, 1250]] },
8: { passE: .52, passS: .24,
  tower: ["S", .84, 560], cave: ["SE", 1520, 1250],
  portalNext: ["E", 2100, .76], portalPrev: ["Sedge", .14],
  labelE: [1100, .34], labelS: [.44, 560], labelSE: [1050, 640],
  chests: [["E", 650, .22], ["S", .34, 1420], ["SE", 620, 520]],
  rests: [["E", 1280, .58], ["S", .58, 460]],
  lore: [["E", 1920, .36], ["SE", 1980, 760]],
  hazards: [["E", 1200, .68], ["S", .52, 1180]],
  elite: ["E", 1150, .84, 1],
  records: [
    ["E", 700, .38, "patrol", 1, ["v", 0, 640]],
    ["E", 1600, .20, "territory", 2], ["E", 2000, .54, "night", 3],
    ["E", 1750, .90, "night", 4], ["E", 2050, .10, "territory", 0],
    ["S", .18, 900, "patrol", 2, ["h", 720, 0]],
    ["S", .48, 1250, "territory", 4], ["S", .72, 980, "territory", 1],
    ["S", .26, 420, "night", 3], ["SE", 650, 950, "territory", 0],
    ["SE", 1350, 620, "patrol", 3, ["R", 500, 420]],
    ["SE", 2000, 1250, "territory", 2], ["E", 440, .66, "night", 4],
    ["S", .90, 1320, "territory", 1]],
  roads: [
    [92, "pE", ["E", 1200, .52], ["E", 1750, .68], "N"],
    [90, "pS", ["S", .24, 900], "P"],
    [72, "T", ["S", .70, 900], ["SE", 800, 900]],
    [70, "C", ["SE", 1520, 900], ["SE", 1150, 700]]],
  geo: [
    ["corr", "E", 1250, .44, 1400, 440, "v"],
    ["col", "S", .40, 950, 6, 235, "h"],
    ["u", "SE", 1150, 950, 620, 520, 1],
    ["zig", "S", .66, 1250, 4, 300, 170, "h"],
    ["blocks", "E", 1750, .16, 3],
    ["ring", "E", 1150, .84, 340, 0]],
  props: [["boom", "E", 900, .30], ["cover", "E", 1900, .64],
    ["crate", "S", .56, 760], ["barrel", "SE", 900, 1250],
    ["cover", "SE", 1750, 520], ["boom", "S", .12, 1250]] },
9: { passE: .40, passS: .62,
  tower: ["E", 1200, .50], cave: ["S", .18, 1250],
  portalNext: ["SE", 2100, 900], portalPrev: ["W", 1320],
  labelE: [1200, .22], labelS: [.50, 520], labelSE: [1050, 560],
  chests: [["E", 1920, .12], ["S", .78, 520], ["SE", 700, 1380]],
  rests: [["E", 560, .80], ["S", .88, 1320]],
  lore: [["E", 620, .24], ["S", .50, 1420]],
  hazards: [["E", 1500, .72], ["S", .40, 900]],
  elite: ["SE", 1200, 920, 0],
  records: [
    ["E", 700, .34, "night", 2], ["E", 1750, .30, "territory", 3],
    ["E", 2050, .62, "night", 4], ["E", 1050, .86, "ambush", 0],
    ["E", 1900, .90, "territory", 1], ["S", .34, 760, "patrol", 1, ["t", 440, 360]],
    ["S", .62, 1180, "night", 3], ["S", .90, 900, "territory", 2],
    ["S", .28, 420, "night", 4], ["SE", 650, 620, "territory", 0],
    ["SE", 1800, 1250, "patrol", 2, ["l", -560, -380]],
    ["SE", 1980, 520, "ambush", 4], ["E", 440, .66, "territory", 3],
    ["S", .72, 1520, "territory", 1]],
  roads: [
    [96, "pE", ["E", 1200, .40], "T", ["E", 1600, .68], ["SE", 1600, 900], "N"],
    [90, "P", ["S", .40, 1320], ["S", .62, 900], "pS"],
    [70, "C", ["S", .18, 900], ["S", .34, 700]],
    [68, ["SE", 700, 1050], ["S", .80, 1050]]],
  geo: [
    ["col", "E", 850, .50, 7, 230, "v"],
    ["col", "E", 1550, .50, 7, 230, "v"],
    ["u", "S", .40, 950, 560, 460, 0],
    ["u", "S", .76, 1050, 520, 440, 2],
    ["ring", "SE", 1200, 920, 400, 3],
    ["blocks", "E", 1850, .80, 0]],
  props: [["boom", "E", 1200, .70], ["crate", "E", 2000, .36],
    ["cover", "S", .56, 640], ["barrel", "SE", 900, 620],
    ["cover", "SE", 1650, 1250], ["boom", "S", .12, 900]] },
10: { passE: .76, passS: .48,
  tower: ["SE", 650, 480], cave: ["S", .80, 1180],
  portalNext: ["E", 2100, .18], portalPrev: ["W", 1450],
  labelE: [1150, .44], labelS: [.42, 540], labelSE: [1250, 900],
  chests: [["E", 750, .52], ["S", .24, 620], ["SE", 1920, 1320]],
  rests: [["E", 1620, .84], ["S", .52, 1420]],
  lore: [["E", 480, .30], ["SE", 1280, 820]],
  hazards: [["E", 1300, .64], ["S", .36, 1050]],
  elite: ["E", 1300, .66, 1],
  records: [
    ["E", 650, .24, "ambush", 3], ["E", 1600, .36, "night", 4],
    ["E", 2050, .52, "ambush", 0], ["E", 1050, .88, "night", 1],
    ["E", 1900, .08, "territory", 2], ["S", .20, 1050, "patrol", 4, ["r", 520, 340]],
    ["S", .58, 760, "ambush", 2], ["S", .90, 760, "territory", 3],
    ["S", .34, 1480, "territory", 0], ["SE", 700, 1050, "territory", 1],
    ["SE", 1500, 620, "patrol", 0, ["h", 560, 0]],
    ["SE", 2000, 980, "ambush", 4], ["E", 440, .70, "territory", 2],
    ["S", .70, 380, "ambush", 4]],
  roads: [
    [90, "pE", ["E", 1150, .76], ["E", 1600, .44], ["E", 1900, .24], "N"],
    [90, "P", ["S", .48, 1450], "pS"],
    [72, "T", ["SE", 1100, 820], ["SE", 1500, 1050]],
    [70, "C", ["S", .80, 800], ["SE", 800, 800]]],
  geo: [
    ["blocks", "E", 850, .38, 1],
    ["blocks", "S", .44, 950, 3],
    ["zig", "S", .62, 1250, 4, 300, 170, "h"],
    ["u", "SE", 1450, 1050, 620, 500, 3],
    ["ring", "E", 1300, .66, 360, 2],
    ["col", "SE", 700, 1150, 4, 240, "v"]],
  props: [["boom", "E", 1100, .50], ["cover", "E", 1950, .70],
    ["crate", "S", .60, 1180], ["barrel", "SE", 950, 620],
    ["cover", "SE", 1750, 1250], ["boom", "S", .14, 1320]] },
11: { passE: .36, passS: .66,
  tower: ["SE", 1820, 620], cave: ["E", 650, .20],
  portalNext: ["E", 2100, .34], portalPrev: ["Sedge", .38],
  labelE: [1200, .58], labelS: [.36, 540], labelSE: [1050, 1050],
  chests: [["E", 1880, .72], ["S", .16, 1250], ["SE", 620, 1380]],
  rests: [["E", 1180, .52], ["S", .86, 480]],
  lore: [["E", 1520, .14], ["S", .48, 760]],
  hazards: [["E", 1400, .84], ["S", .60, 1250]],
  elite: ["S", .60, 1180, 0],
  records: [
    ["E", 700, .44, "night", 4], ["E", 1600, .30, "patrol", 0, ["l", 520, 420]],
    ["E", 2050, .60, "ambush", 1], ["E", 1050, .88, "night", 2],
    ["E", 1950, .08, "territory", 3], ["S", .24, 820, "patrol", 1, ["h", 700, 0]],
    ["S", .82, 1050, "territory", 0], ["S", .44, 1420, "territory", 4],
    ["S", .18, 420, "night", 2], ["SE", 650, 820, "territory", 3],
    ["SE", 1450, 1250, "patrol", 4, ["t", 460, -380]],
    ["SE", 2020, 1050, "territory", 1], ["E", 440, .68, "territory", 0],
    ["S", .72, 360, "night", 2]],
  roads: [
    [88, "pE", ["E", 1200, .36], ["E", 1750, .34], "N"],
    [88, "pS", ["S", .66, 900], ["S", .48, 1280], "P"],
    [70, "T", ["SE", 1400, 1050], ["SE", 1000, 1250]],
    [68, "C", ["E", 650, .36], ["E", 1000, .36]]],
  geo: [
    ["col", "E", 1250, .62, 6, 240, "v"],
    ["steps", "S", .36, 1050, 5, 1],
    ["ring", "S", .60, 1180, 380, 0],
    ["zig", "SE", 900, 950, 4, 300, 170, "h"],
    ["blocks", "E", 1750, .86, 2],
    ["u", "E", 1850, .16, 520, 440, 3]],
  props: [["boom", "E", 950, .30], ["cover", "E", 2050, .84],
    ["crate", "S", .54, 620], ["barrel", "SE", 1150, 620],
    ["cover", "SE", 1650, 1420], ["boom", "S", .92, 1250]] },
12: { passE: .48, passS: .80,
  tower: ["E", 1720, .18], cave: ["S", .44, 1320],
  portalNext: ["SE", 2100, 1180], portalPrev: ["W", 520],
  labelE: [1100, .40], labelS: [.36, 560], labelSE: [1050, 620],
  chests: [["E", 650, .70], ["S", .14, 1380], ["SE", 700, 520]],
  rests: [["E", 920, .40], ["S", .86, 460]],
  lore: [["E", 480, .88], ["S", .72, 520]],
  hazards: [["E", 1350, .66], ["S", .30, 1050]],
  elite: ["E", 1250, .58, 1],
  records: [
    ["E", 700, .26, "patrol", 0, ["r", 540, 360]],
    ["E", 1950, .38, "territory", 1], ["E", 2050, .78, "patrol", 2, ["v", 0, -560]],
    ["E", 1050, .90, "ambush", 3], ["E", 2050, .08, "night", 4],
    ["S", .20, 900, "patrol", 3, ["h", 680, 0]],
    ["S", .58, 900, "territory", 0], ["S", .90, 1050, "patrol", 4, ["R", -500, 360]],
    ["S", .30, 420, "night", 1], ["SE", 650, 1050, "territory", 2],
    ["SE", 1500, 760, "patrol", 1, ["l", 520, 420]],
    ["SE", 1980, 620, "ambush", 0], ["E", 440, .60, "territory", 4],
    ["S", .66, 1520, "territory", 2]],
  roads: [
    [96, "pE", ["E", 1200, .48], ["SE", 1300, 900], "N"],
    [92, "P", ["S", .44, 700], ["S", .80, 700], "pS"],
    [72, "T", ["E", 1720, .40], ["E", 1400, .52]],
    [70, "C", ["S", .44, 900], ["SE", 750, 900]]],
  geo: [
    ["corr", "E", 1250, .34, 1400, 430, "h"],
    ["zig", "E", 1250, .72, 4, 300, 170, "h"],
    ["cross", "S", .52, 1050, 320],
    ["blocks", "SE", 1450, 1050, 0],
    ["u", "E", 1850, .86, 540, 420, 0],
    ["col", "S", .24, 1180, 5, 230, "h"]],
  props: [["boom", "E", 950, .52], ["crate", "E", 1900, .60],
    ["cover", "S", .62, 1250], ["barrel", "SE", 950, 1250],
    ["cover", "SE", 1750, 520], ["boom", "S", .12, 760]] },
13: { passE: .58, passS: .32,
  tower: ["S", .16, 1320], cave: ["E", 1820, .82],
  portalNext: ["SE", 2100, 780], portalPrev: ["Sedge", .64],
  labelE: [1150, .30], labelS: [.50, 540], labelSE: [1050, 1180],
  chests: [["E", 700, .16], ["S", .88, 620], ["SE", 650, 1380]],
  rests: [["E", 1320, .44], ["S", .42, 520]],
  lore: [["E", 1920, .30], ["SE", 1520, 1320]],
  hazards: [["E", 1250, .68], ["S", .58, 1180]],
  elite: ["SE", 1200, 920, 0],
  records: [
    ["E", 700, .38, "territory", 2], ["E", 1600, .20, "territory", 3],
    ["E", 2050, .56, "ambush", 4], ["E", 1050, .90, "night", 0],
    ["E", 2050, .08, "territory", 1], ["S", .26, 900, "patrol", 0, ["r", 560, 340]],
    ["S", .56, 1480, "ambush", 3], ["S", .90, 1050, "ambush", 2],
    ["S", .20, 420, "night", 4], ["SE", 650, 620, "territory", 1],
    ["SE", 1800, 1150, "patrol", 4, ["l", -540, -360]],
    ["SE", 1980, 520, "territory", 0], ["E", 440, .70, "night", 3],
    ["S", .74, 360, "territory", 1]],
  roads: [
    [90, "pE", ["E", 1200, .58], ["SE", 1300, 780], "N"],
    [90, "T", ["S", .40, 1320], "P"],
    [72, "pS", ["S", .32, 700], ["SE", 800, 700]],
    [68, "C", ["E", 1820, .62], ["E", 1500, .58]]],
  geo: [
    ["cross", "E", 1250, .40, 380],
    ["ring", "SE", 1200, 920, 400, 3],
    ["steps", "S", .44, 1050, 5, -1],
    ["zig", "E", 800, .76, 4, 300, 180, "v"],
    ["blocks", "S", .72, 900, 1],
    ["col", "SE", 1850, 1050, 4, 240, "v"]],
  props: [["boom", "E", 950, .26], ["cover", "E", 2050, .70],
    ["crate", "S", .56, 760], ["barrel", "SE", 900, 1250],
    ["cover", "SE", 1700, 620], ["boom", "S", .12, 1050]] },
14: { passE: .42, passS: .56,
  tower: ["E", 650, .84], cave: ["S", .20, 1180],
  portalNext: ["E", 2100, .16], portalPrev: ["W", 640],
  labelE: [1250, .56], labelS: [.46, 520], labelSE: [1100, 700],
  chests: [["E", 1920, .48], ["S", .82, 1380], ["SE", 1780, 1250]],
  rests: [["E", 1520, .24], ["S", .90, 460]],
  lore: [["E", 480, .60], ["SE", 620, 620]],
  hazards: [["E", 1350, .70], ["S", .40, 1350]],
  elite: ["S", .62, 920, 1],
  records: [
    ["E", 700, .22, "territory", 3], ["E", 1600, .38, "patrol", 4, ["r", 520, 380]],
    ["E", 2050, .66, "territory", 0], ["E", 1250, .90, "night", 1],
    ["E", 1950, .08, "territory", 2], ["S", .30, 760, "night", 2],
    ["S", .48, 1420, "territory", 4], ["S", .88, 920, "ambush", 3],
    ["S", .16, 420, "night", 0], ["SE", 650, 1050, "ambush", 1],
    ["SE", 1400, 720, "patrol", 0, ["R", 520, 400]],
    ["SE", 2020, 900, "territory", 4], ["E", 440, .74, "territory", 2],
    ["S", .72, 360, "territory", 3]],
  roads: [
    [92, "pE", ["E", 1250, .42], ["E", 1750, .24], "N"],
    [90, "P", ["S", .36, 900], "pS"],
    [72, "T", ["E", 650, .62], ["E", 1000, .52]],
    [70, "C", ["S", .20, 800], ["S", .36, 700]]],
  geo: [
    ["blocks", "E", 1250, .30, 3],
    ["corr", "S", .50, 1150, 1500, 420, "h"],
    ["u", "SE", 1250, 950, 640, 520, 0],
    ["ring", "S", .62, 920, 370, 0],
    ["col", "E", 1850, .82, 4, 240, "v"],
    ["zig", "SE", 700, 1350, 3, 300, 170, "h"]],
  props: [["boom", "E", 950, .50], ["cover", "E", 2050, .84],
    ["crate", "S", .56, 640], ["barrel", "SE", 950, 1250],
    ["cover", "SE", 1700, 620], ["boom", "S", .12, 1450]] },
15: { passE: .66, passS: .44,
  tower: ["E", 1780, .18], cave: ["SE", 1250, 1250],
  portalNext: null, portalPrev: ["Sedge", .20],
  labelE: [1100, .44], labelS: [.48, 560], labelSE: [1100, 520],
  chests: [["E", 700, .56], ["S", .86, 520], ["SE", 1920, 560]],
  rests: [["E", 560, .86], ["S", .36, 1380]],
  lore: [["E", 1220, .38], ["SE", 620, 820]],
  hazards: [["E", 1400, .80], ["S", .60, 1050]],
  elite: ["SE", 1250, 700, 0],
  records: [
    ["E", 700, .28, "territory", 4], ["E", 1600, .44, "patrol", 0, ["v", 0, 600]],
    ["E", 2050, .62, "ambush", 1], ["E", 1100, .90, "ambush", 2],
    ["E", 2050, .08, "territory", 3], ["S", .22, 900, "patrol", 1, ["r", 560, 340]],
    ["S", .56, 620, "territory", 0], ["S", .90, 1050, "ambush", 4],
    ["S", .28, 420, "territory", 3], ["SE", 650, 1250, "territory", 2],
    ["SE", 1850, 1050, "patrol", 3, ["l", -520, 380]],
    ["SE", 1980, 1420, "territory", 1], ["E", 440, .74, "ambush", 0],
    ["S", .74, 1520, "territory", 4]],
  roads: [
    [96, "pE", ["E", 1200, .66], ["SE", 1200, 950]],
    [92, "pS", ["S", .44, 900], ["S", .28, 1280], "P"],
    [74, "T", ["E", 1780, .44], ["E", 1500, .58]],
    [70, "C", ["SE", 1250, 950]]],
  geo: [
    ["ring", "SE", 1250, 950, 520, 3],
    ["corr", "E", 1250, .52, 1500, 460, "v"],
    ["col", "S", .44, 950, 6, 235, "h"],
    ["zig", "S", .70, 1250, 4, 300, 170, "h"],
    ["blocks", "E", 1850, .86, 2],
    ["u", "E", 1850, .30, 520, 440, 3]],
  props: [["boom", "E", 950, .40], ["cover", "E", 2050, .74],
    ["crate", "S", .60, 760], ["barrel", "SE", 900, 620],
    ["cover", "SE", 1750, 1420], ["boom", "S", .14, 1250]] }
};
function exploreFrontierPt(spec, coreW, coreH) {
  var W = coreW + EXPLORE_EXPAND_E, H = coreH + EXPLORE_EXPAND_S;
  if (!spec) return null;
  if (spec[0] === "A") return { x: spec[1], y: spec[2] };
  if (spec[0] === "E") return { x: Math.round(coreW + spec[1]),
    y: Math.round(spec[2] * coreH) };
  if (spec[0] === "S") return { x: Math.round(spec[1] * coreW),
    y: Math.round(coreH + spec[2]) };
  if (spec[0] === "SE") return { x: Math.round(coreW + spec[1]),
    y: Math.round(coreH + spec[2]) };
  if (spec[0] === "W") return { x: 300, y: Math.round(coreH + spec[1]) };
  if (spec[0] === "Sedge") return { x: Math.round(spec[1] * coreW), y: H - 300 };
  return { x: W / 2, y: H / 2 };
}
function exploreFrontierLayout(idx, coreW, coreH) {
  var c = EXPLORE_FRONTIER_CONTENT[idx];
  var d = EXPLORE_FRONTIER_LAYOUTS[idx];
  var W = coreW + EXPLORE_EXPAND_E, H = coreH + EXPLORE_EXPAND_S;
  function pt(spec) { return exploreFrontierPt(spec, coreW, coreH); }
  var passE = Math.round(coreH * d.passE), passS = Math.round(coreW * d.passS);
  var tower = pt(d.tower), cave = pt(d.cave);
  var portalNext = idx < 15 ? pt(d.portalNext) : null;
  var portalPrev = idx > 1 ? pt(d.portalPrev) : null;
  var regions = [
    { id: "frontierE", role: "frontierE", bit: 64, name: c.east[0],
      sub: c.east[1], rect: [coreW, 0, EXPLORE_EXPAND_E, coreH],
      labelAt: [coreW + d.labelE[0], Math.round(d.labelE[1] * coreH)] },
    { id: "frontierS", role: "frontierS", bit: 128, name: c.south[0],
      sub: c.south[1], rect: [0, coreH, coreW, EXPLORE_EXPAND_S],
      labelAt: [Math.round(d.labelS[0] * coreW), coreH + d.labelS[1]] },
    { id: "frontierSE", role: "frontierSE", bit: 256, name: c.se[0],
      sub: c.se[1], rect: [coreW, coreH, EXPLORE_EXPAND_E, EXPLORE_EXPAND_S],
      labelAt: [coreW + d.labelSE[0], coreH + d.labelSE[1]] }
  ];
  var chestKinds = [
    { id: "bau_fronteira_leste", kind: "coinsDust", coins: 70, dust: 2,
      item: "bomba", label: "Baú de " + c.east[0].toLowerCase() },
    { id: "bau_fronteira_sul", kind: "coinsHeal", coins: 55, heal: 40,
      item: "garrafa", label: "Baú de " + c.south[0].toLowerCase() },
    { id: "bau_fronteira_portao", kind: "relicDust", dust: 3,
      item: "pimenta", label: "Baú de " + c.se[0].toLowerCase() }
  ];
  var chests = d.chests.map(function (spec, i) {
    var p = pt(spec), k = chestKinds[i];
    return { id: k.id, x: p.x, y: p.y, kind: k.kind, coins: k.coins,
      dust: k.dust, heal: k.heal, item: k.item, label: k.label };
  });
  var rests = d.rests.map(function (spec, i) {
    var p = pt(spec);
    return { id: i === 0 ? "descanso_fronteira_leste" : "descanso_fronteira_sul",
      x: p.x, y: p.y,
      name: "Descanso de " + (i === 0 ? c.east[0] : c.south[0]).toLowerCase() };
  });
  var lore = d.lore.map(function (spec, i) {
    var p = pt(spec);
    if (i === 0) return { id: "lore_fronteira_leste", x: p.x, y: p.y,
      title: "REGISTRO DA FRONTEIRA LESTE",
      lines: ["“Quem chegou até " + c.east[0].toLowerCase() +
        " já passou do mapa desenhado. Daqui pra frente, o território é de quem anda.”",
        "“A torre de observação revela a névoa ao redor. Sobe, olha, marca — e volta vivo pra contar.”"] };
    return { id: "lore_fronteira_portao", x: p.x, y: p.y,
      title: "REGISTRO DO PORTÃO",
      lines: ["“O portão de passagem liga este território ao vizinho, sem voltar ao menu.”",
        "“Só abre para mapa já desbloqueado na campanha. O subterrâneo de " +
        c.cave.toLowerCase() + " guarda o resto do segredo.”"] };
  });
  /* patrulhas autorais do territorio novo: posicao, modo, tipo (slot) e
     rota proprios por mapa; tetos de acordados/aggro continuam valendo */
  function routeOf(p, spec) {
    if (!spec) return null;
    var w = spec[1], h = spec[2];
    if (spec[0] === "r") return [[p.x, p.y], [p.x + w, p.y],
      [p.x + w, p.y + h], [p.x, p.y + h]];
    if (spec[0] === "R") return [[p.x, p.y], [p.x, p.y + h],
      [p.x + w, p.y + h], [p.x + w, p.y]];
    if (spec[0] === "l") return [[p.x, p.y], [p.x + w, p.y], [p.x + w, p.y + h]];
    if (spec[0] === "t") return [[p.x, p.y], [p.x + w, p.y + h], [p.x - w, p.y + h]];
    if (spec[0] === "h") return [[p.x, p.y], [p.x + w, p.y]];
    if (spec[0] === "v") return [[p.x, p.y], [p.x, p.y + h]];
    return null;
  }
  var records = d.records.map(function (r) {
    var p = pt(r);
    return { x: p.x, y: p.y, mode: r[3], slot: r[4],
      route: r[3] === "patrol" ? routeOf(p, r[5]) : null };
  });
  var ep = pt(d.elite);
  records.push({ x: ep.x, y: ep.y, mode: "elite", slot: d.elite[3], route: null });
  /* estradas autorais: rotas entre passagens, torre, subterraneo e
     portais com desvios proprios de cada mapa */
  var refs = { pE: { x: coreW - 240, y: passE }, pS: { x: passS, y: coreH - 240 },
    T: tower, C: cave, N: portalNext, P: portalPrev };
  var roads = [];
  d.roads.forEach(function (route) {
    var width = route[0], pts = [];
    route.slice(1).forEach(function (spec) {
      var p = typeof spec === "string" ? refs[spec] : pt(spec);
      if (p) pts.push(p);
    });
    for (var i = 0; i + 1 < pts.length; i++)
      roads.push([pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, width]);
  });
  return { w: W, h: H, coreW: coreW, coreH: coreH, regions: regions,
    chests: chests, rests: rests, lore: lore, records: records,
    tower: tower, caveEntry: cave, caveName: c.cave,
    portalNext: portalNext, portalPrev: portalPrev,
    passageE: { x: coreW, y: passE }, passageS: { x: passS, y: coreH },
    hazardPts: d.hazards.map(pt), roads: roads };
}
/* geometria exclusiva autoral por mapa: estruturas nomeadas nos dados
   do layout (anel quebrado, U, colunata, zigue-zague, corredor de
   paredes paralelas com aberturas desencontradas, cruz, blocos,
   escada) + props destrutiveis autorais. clearPts = pontos que
   precisam de folga (POIs, registros e rotas, estradas, passagens);
   peca que invade folga e descartada, nunca sela rota (flood prova). */
var EXPLORE_FRONTIER_BLOCKS = [
  [[-260, -140, 150, 110], [-40, -200, 120, 150], [170, -120, 170, 100],
   [-190, 60, 130, 130], [60, 40, 180, 120], [300, 90, 110, 110]],
  [[-320, -60, 190, 90], [-80, -170, 130, 130], [150, -90, 150, 150],
   [-240, 130, 160, 100], [40, 90, 120, 160], [260, 160, 170, 90]],
  [[-280, -180, 140, 140], [-60, -90, 200, 90], [210, -190, 120, 170],
   [-310, 90, 170, 110], [10, 130, 140, 140], [240, 70, 150, 120]],
  [[-240, -200, 170, 110], [30, -150, 120, 190], [260, -80, 140, 140],
   [-300, 40, 130, 160], [-60, 110, 190, 100], [220, 150, 120, 120]]
];
function exploreFrontierGeometry(idx, def) {
  var lay = def.frontier, coreW = lay.coreW, coreH = lay.coreH;
  var d = EXPLORE_FRONTIER_LAYOUTS[idx];
  var list = [];
  function S(type, x, y, w, h) { list.push([1, type, Math.round(x), Math.round(y), w, h]); }
  function D(type, x, y, w, h) { list.push([0, type, Math.round(x), Math.round(y), w, h]); }
  var clear = [];
  def.chests.concat(def.rests).concat(def.lore).forEach(function (p) {
    clear.push([p.x, p.y, 240]);
  });
  [def.entry, def.gatePoint, def.secretRoom, def.homeCenter, def.miniCenter,
   def.bossCenter, def.portalAnchor, lay.tower, lay.caveEntry,
   lay.portalNext, lay.portalPrev].forEach(function (p) {
    if (p) clear.push([p.x, p.y, 280]);
  });
  lay.records.forEach(function (r) {
    clear.push([r.x, r.y, 190]);
    if (r.route) r.route.forEach(function (wp) { clear.push([wp[0], wp[1], 150]); });
  });
  EXPLORE_RECORD_CANON.forEach(function (r) {
    var p = exploreXformPoint(def.content, r[1], r[2]);
    clear.push([p[0], p[1], 170]);
  });
  def.roads.forEach(function (r) {
    var len = Math.hypot(r[2] - r[0], r[3] - r[1]);
    var steps = Math.max(1, Math.floor(len / 220));
    for (var i = 0; i <= steps; i++)
      clear.push([r[0] + (r[2] - r[0]) * i / steps,
        r[1] + (r[3] - r[1]) * i / steps, 185]);
  });
  clear.push([lay.passageE.x, lay.passageE.y, 330]);
  clear.push([lay.passageS.x, lay.passageS.y, 330]);
  function fits(x, y, w, h) {
    if (x < 90 || y < 90 || x + w > lay.w - 90 || y + h > lay.h - 90) return false;
    for (var i = 0; i < clear.length; i++) {
      var cx = Math.max(x, Math.min(clear[i][0], x + w));
      var cy = Math.max(y, Math.min(clear[i][1], y + h));
      if (Math.hypot(clear[i][0] - cx, clear[i][1] - cy) < clear[i][2])
        return false;
    }
    for (var j = 0; j < list.length; j++) {
      var o = list[j];
      if (x < o[2] + o[4] + 90 && x + w + 90 > o[2] &&
          y < o[3] + o[5] + 90 && y + h + 90 > o[3]) return false;
    }
    return true;
  }
  function piece(solid, type, x, y, w, h) {
    if (fits(x, y, w, h)) (solid ? S : D)(type, x, y, w, h);
  }
  /* limites do territorio novo, com vao onde o portal encosta na borda */
  var x, y;
  for (x = coreW + 44; x < lay.w - 44; x += 220) S("wall", x, 30, 224, 66);
  for (y = 44; y < lay.h - 44; y += 220) {
    if (lay.portalNext && Math.abs(y + 110 - lay.portalNext.y) < 230) continue;
    S("wall", lay.w - 96, y, 66, 224);
  }
  for (x = 44; x < lay.w - 44; x += 220) {
    if (lay.portalPrev && lay.portalPrev.y > lay.h - 400 &&
        Math.abs(x + 110 - lay.portalPrev.x) < 230) continue;
    S("wall", x, lay.h - 96, 224, 66);
  }
  for (y = coreH + 44; y < lay.h - 44; y += 240) {
    if (lay.portalPrev && lay.portalPrev.x < 400 &&
        Math.abs(y + 120 - lay.portalPrev.y) < 250) continue;
    S("rock", 30, y, 110, 246);
  }
  /* estruturas autorais do mapa */
  d.geo.forEach(function (g) {
    var c = exploreFrontierPt(g.slice(1, 4), coreW, coreH);
    var kind = g[0];
    if (kind === "ring") {
      var r = g[4], gap = g[5], t = 40, half = 130;
      var sides = [
        [c.x - r, c.y - r, 2 * r, t], [c.x + r - t, c.y - r, t, 2 * r],
        [c.x - r, c.y + r - t, 2 * r, t], [c.x - r, c.y - r, t, 2 * r]];
      sides.forEach(function (s, si) {
        if (si !== gap) { piece(1, "wall", s[0], s[1], s[2], s[3]); return; }
        if (s[2] > s[3]) {
          piece(1, "wall", s[0], s[1], r - half, t);
          piece(1, "wall", c.x + half, s[1], r - half, t);
        } else {
          piece(1, "wall", s[0], s[1], t, r - half);
          piece(1, "wall", s[0], c.y + half, t, r - half);
        }
      });
    } else if (kind === "u") {
      var w = g[4], h = g[5], open = g[6], tt = 42;
      var x0 = c.x - w / 2, y0 = c.y - h / 2;
      if (open !== 0) piece(1, "wall", x0, y0, w, tt);
      if (open !== 2) piece(1, "wall", x0, y0 + h - tt, w, tt);
      if (open !== 3) piece(1, "wall", x0, y0, tt, h);
      if (open !== 1) piece(1, "wall", x0 + w - tt, y0, tt, h);
    } else if (kind === "col") {
      var n = g[4], spacing = g[5], vert = g[6] === "v";
      for (var i = 0; i < n; i++) {
        var off = (i - (n - 1) / 2) * spacing;
        piece(1, "pillar", vert ? c.x - 32 : c.x + off - 32,
          vert ? c.y + off - 48 : c.y - 48, 64, 96);
      }
    } else if (kind === "zig") {
      var nz = g[4], seg = g[5], step = g[6], horiz = g[7] === "h";
      var zx = c.x - (horiz ? nz * step / 2 : seg / 2);
      var zy = c.y - (horiz ? seg / 2 : nz * step / 2);
      for (var zi = 0; zi < nz; zi++) {
        if (horiz) {
          piece(1, "wall", zx + zi * step, zy + (zi % 2) * seg, seg, 36);
          if (zi + 1 < nz)
            piece(1, "wall", zx + zi * step + seg - 36,
              zy + Math.min(zi % 2, (zi + 1) % 2) * seg, 36, seg);
        } else {
          piece(1, "wall", zx + (zi % 2) * seg, zy + zi * step, 36, seg);
          if (zi + 1 < nz)
            piece(1, "wall", zx + Math.min(zi % 2, (zi + 1) % 2) * seg,
              zy + zi * step + seg - 36, seg, 36);
        }
      }
    } else if (kind === "corr") {
      var len = g[4], gapD = g[5], ch = g[6] === "h", ct = 40, opening = 230;
      [-1, 1].forEach(function (side, si) {
        var gapAt = (si === 0 ? 0.30 : 0.70) * len;
        var a = gapAt - opening / 2, b = len - gapAt - opening / 2;
        if (ch) {
          piece(1, "wall", c.x - len / 2, c.y + side * gapD / 2 - ct / 2, a, ct);
          piece(1, "wall", c.x - len / 2 + gapAt + opening / 2,
            c.y + side * gapD / 2 - ct / 2, b, ct);
        } else {
          piece(1, "wall", c.x + side * gapD / 2 - ct / 2, c.y - len / 2, ct, a);
          piece(1, "wall", c.x + side * gapD / 2 - ct / 2,
            c.y - len / 2 + gapAt + opening / 2, ct, b);
        }
      });
    } else if (kind === "cross") {
      var arm = g[4];
      piece(1, "wall", c.x - arm, c.y - 22, 2 * arm, 44);
      piece(1, "wall", c.x - 22, c.y - arm, 44, 2 * arm);
    } else if (kind === "blocks") {
      EXPLORE_FRONTIER_BLOCKS[g[4] % EXPLORE_FRONTIER_BLOCKS.length]
        .forEach(function (b) {
          piece(1, "rock", c.x + b[0], c.y + b[1], b[2], b[3]);
        });
    } else if (kind === "steps") {
      var ns = g[4], dir = g[5] < 0 ? -1 : 1;
      for (var si2 = 0; si2 < ns; si2++)
        piece(1, "wall", c.x + dir * (si2 - (ns - 1) / 2) * 190 - 150,
          c.y + (si2 - (ns - 1) / 2) * 150 - 20, 300, 40);
    }
  });
  /* props destrutiveis autorais (cobertura, explosivo, caixa, barril) */
  var propSize = { cover: [100, 54], boom: [72, 72], crate: [44, 44],
    barrel: [34, 34] };
  d.props.forEach(function (spec) {
    var p = exploreFrontierPt(spec.slice(1), coreW, coreH);
    var sz = propSize[spec[0]] || [44, 44];
    piece(0, spec[0], p.x - sz[0] / 2, p.y - sz[1] / 2, sz[0], sz[1]);
  });
  return list;
}
