"use strict";
/* ================= Fase 5 — Progressão e personagens =================
   Save local versionado (localStorage, sem conta/servidor), meta-progressão
   leve (Poeira de Estrada), 3 personagens jogáveis, conquistas, histórico e
   continuar run a partir do mapa. Nada aqui é online nem pago: é tudo deste
   aparelho, e a tela de configurações declara isso. O Desafio do Dia ignora
   personagem e bônus meta (igual para todo mundo naquele dia), mas rende
   poeira e conquistas como qualquer run. */

/* ---- Personagens (números explícitos; hipóteses p/ teste humano) ----
   Peão: 130 HP, vel 238, esquiva recarga 0,92s. Passiva: +10% de dano e +25% de moedas de nó (na simulação o combo facão+grito era o mais duro; o ajuste é do personagem, não dos chefes).
   Benzedeira: 100 HP, vel 232, esquiva 1,05s. Passiva: curas +50%, escudo de
     25 no início de cada nó, Benzimento cura/escudo +40% e recarga −20%.
   Caçador de Vento: 105 HP, vel 262, esquiva recarga 0,78s e +0,12s de
     invencibilidade. Passiva: esquiva levanta poeira que atrasa a horda e
     +8% de crítico.
   Desbloqueio: Peão desde o início; Benzedeira ao vencer o capítulo 1 ou por
   90 de poeira; Caçador ao vencer uma run completa ou por 140 de poeira. */
var CHARACTERS = {
  peao: { id: "peao", name: "Peão da Fronteira", hp: 130, speed: 238, dodgeCd: 0.92, dmgMult: 1.10,
    dodgeIframesAdd: 0, healMult: 1, critAdd: 0, nodeShield: 0, blessMult: 1,
    blessCdMult: 1, dustDodge: 0, nodeCoinMult: 1.25,
    weapon: "facao", ability: "grito", dustCost: 0, unlockText: "Liberado desde o início",
    desc: "Equilibrado, conhece cada porteira. Passiva: +10% de dano e recompensas de nó rendem +25% de moedas.",
    trivia: "Dizem que ele já atravessou a fronteira a pé sete vezes — e voltou seis por vontade própria.",
    palette: { poncho: "#b93a2b", ponchoLight: "#d14a38", ponchoDark: "#8e2a1e", arm: "#9c3226",
      stripe: "#e8a13a", pants: "#2e4a5a", pantsDark: "#243d4b", skin: "#d99a68",
      hat: "#e8c87a", hatTop: "#dcb968", hatBand: "#b93a2b", scarf: "#1f6f66", hair: "#3a2415" },
    dialogue: [
      "Você chegou na hora certa, peão. Os bichos fecharam a praça, a estrada e até a ponte do rio.",
      "Siga o mapa: cada capítulo tem bifurcações. Às vezes é defender minhas barracas, às vezes coletar carga, escoltar a carroça ou caçar o elite que chama reforço. O objetivo fica sempre no alto da tela — e o objetivo opcional paga recompensa de verdade.",
      "Relíquias vêm depois dos combates e elites; junte famílias e fique de olho nas fusões. Seu Firmino vende no caminho, o descanso cura OU fortalece, e evento é risco declarado: leia antes de aceitar.",
      "O Touro Bravo guarda o fim da estrada, mas quem manda no céu da praça é o Carcará-Rei. Depois da mata e do rio, a Boitatá acende o caminho. Se o vento uivar, atraia a horda para dentro dele, como você sempre fez."
    ],
    firmino: "“Peão! A banca sentiu sua falta. " },
  benzedeira: { id: "benzedeira", name: "Benzedeira", hp: 100, speed: 232, dodgeCd: 1.05, dmgMult: 1,
    dodgeIframesAdd: 0, healMult: 1.5, critAdd: 0, nodeShield: 25, blessMult: 1.4,
    blessCdMult: 0.8, dustDodge: 0, nodeCoinMult: 1,
    weapon: "enxada", ability: "benzimento", dustCost: 90,
    unlockText: "Vença o capítulo 1 ou junte 90 de Poeira de Estrada",
    desc: "Vida menor, mão que cura. Passiva: curas +50%, escudo de 25 a cada nó e Benzimento mais forte e rápido.",
    trivia: "A reza dela já curou febre, espinhela caída e um redemoinho teimoso. Nessa ordem.",
    palette: { poncho: "#2e6b4f", ponchoLight: "#3d8a66", ponchoDark: "#1f4d37", arm: "#2e6b4f",
      stripe: "#f0e2c8", pants: "#5a4a8a", pantsDark: "#4a3d73", skin: "#c98a5e",
      hat: "#f0e2c8", hatTop: "#e2d2ae", hatBand: "#2e6b4f", scarf: "#d96b8a", hair: "#cfcfcf" },
    dialogue: [
      "Benzedeira, graças a Deus você veio. Os bichos fecharam a praça, a estrada e até a ponte do rio — e ninguém aqui dorme sem reza.",
      "Siga o mapa: cada capítulo tem bifurcações. Defenda minhas barracas quando pedirem, colete a carga, escolte a carroça e cace o elite que chama reforço. O objetivo fica no alto da tela, e o opcional paga recompensa de verdade.",
      "Relíquias vêm depois dos combates; junte famílias e fique de olho nas fusões — Benzimento com Ferro fecha o corpo, você sabe. Seu Firmino vende no caminho e o descanso cura OU fortalece.",
      "O Touro Bravo guarda o fim da estrada, o Carcará-Rei manda no céu da praça e a Boitatá acende a mata. Leve arruda no bolso: se o vento uivar, atraia a horda para dentro dele."
    ],
    firmino: "“Benzedeira! Benze essa banca que hoje ela vende. " },
  cacador: { id: "cacador", name: "Caçador de Vento", hp: 105, speed: 262, dodgeCd: 0.78, dmgMult: 1,
    dodgeIframesAdd: 0.12, healMult: 1, critAdd: 0.08, nodeShield: 0, blessMult: 1,
    blessCdMult: 1, dustDodge: 1, nodeCoinMult: 1,
    weapon: "estilingue", ability: "redemoinho", dustCost: 140,
    unlockText: "Vença uma run completa ou junte 140 de Poeira de Estrada",
    desc: "Rápido e escorregadio, vida menor. Passiva: esquiva recarrega rápido, levanta poeira que atrasa a horda e +8% de crítico.",
    trivia: "Ele lê o vento pelo cheiro da poeira: sabe se vem chuva, horda ou só saudade.",
    palette: { poncho: "#1f5a6b", ponchoLight: "#2b7a8f", ponchoDark: "#14404d", arm: "#1f5a6b",
      stripe: "#ffd166", pants: "#4a3826", pantsDark: "#382a1c", skin: "#8a5a3a",
      hat: "#5b3a22", hatTop: "#4a2f1a", hatBand: "#ffd166", scarf: "#e8a13a", hair: "#170d06" },
    dialogue: [
      "Caçador de Vento, bem na hora. Os bichos fecharam a praça, a estrada e até a ponte do rio — e o céu está com cara de redemoinho.",
      "Siga o mapa: cada capítulo tem bifurcações. Defenda, colete, escolte, cace o elite que chama reforço ou fuja do vento. O objetivo fica no alto da tela, e o opcional paga recompensa de verdade.",
      "Relíquias vêm depois dos combates; famílias de Vento e Poeira foram feitas para o seu passo. Seu Firmino vende no caminho, o descanso cura OU fortalece, e evento é risco declarado.",
      "O Touro Bravo guarda a estrada, o Carcará-Rei manda no céu e a Boitatá acende a mata. Você já sabe: se o vento uivar, atraia a horda para dentro dele e saia rolando."
    ],
    firmino: "“Caçador de Vento! Chegou sem levantar poeira. " }
};
function charDef(id) { return CHARACTERS[id] || CHARACTERS.peao; }
function dialogueLines() { return charDef(G.build.character).dialogue; }

/* ---- Meta: Poeira de Estrada (ganhos e custos em tabela) ---- */
var META_EARN = { node: 2, choiceNode: 1, miniboss: 6, boss: 10, optional: 2,
                  win: 10, dailyFinish: 6, dailyWinExtra: 4 };
var META_UNLOCKS = [
  { id: "bolso", name: "Bolso de Estrada", cost: 40,
    desc: "Começa cada run normal com +40 moedas na bolsa." },
  { id: "mochila", name: "Mochila do Mascate", cost: 45,
    desc: "Pular a escolha de relíquia rende 35 moedas (em vez de 20)." },
  { id: "olho", name: "Olho no Opcional", cost: 50,
    desc: "O mapa revela o objetivo opcional de cada nó antes de você entrar." },
  { id: "troca", name: "Troca a Mais", cost: 60,
    desc: "+1 troca grátis em cada escolha de relíquia (2 no total)." },
  { id: "descanso", name: "Rede Boa", cost: 70,
    desc: "Descanso cura +25% a mais e fortalecer custa 20% menos." },
  { id: "desconto", name: "Preço de Compadre", cost: 80,
    desc: "Seu Firmino faz 20% de desconto em tudo, sempre." },
  { id: "reliquia_inicial", name: "Relíquia de Partida", cost: 120,
    desc: "Começa cada run normal escolhendo 1 relíquia antes do mapa." }
];
var META_BY_ID = {};
META_UNLOCKS.forEach(function (u) { META_BY_ID[u.id] = u; });

var ACHIEVEMENTS = [
  { id: "primeira_run", icon: "➤", name: "Pé na estrada", desc: "Terminar a primeira run (vitória ou derrota)." },
  { id: "primeiro_capitulo", icon: "♟", name: "Céu da praça livre", desc: "Vencer o capítulo 1 (derrotar o Carcará-Rei)." },
  { id: "primeira_vitoria", icon: "♛", name: "Fronteira aberta", desc: "Vencer uma run completa, os dois capítulos." },
  { id: "desafio1", icon: "☀", name: "Compromisso do dia", desc: "Terminar um Desafio do Dia." },
  { id: "desafio_vitoria", icon: "☀", name: "Dia vencido", desc: "Vencer o Desafio do Dia." },
  { id: "fusao1", icon: "◉", name: "Duas viram uma", desc: "Fazer a primeira fusão de relíquias." },
  { id: "conjunto4", icon: "✦", name: "Família completa", desc: "Fechar um conjunto de 4 relíquias da mesma família." },
  { id: "vento_run", icon: "🌪", name: "Amigo do vento", desc: "Abater 5 inimigos no vento numa mesma run." },
  { id: "vento_total", icon: "🌪", name: "O vento trabalha", desc: "Abater 25 inimigos no vento no total." },
  { id: "sem_dano", icon: "♥", name: "Nem um arranhão", desc: "Cumprir o opcional de terminar um nó sem perder vida." },
  { id: "defesa_firme", icon: "🛡", name: "Barraca de pé", desc: "Cumprir o opcional de proteger com 85% da vida ou mais." },
  { id: "cacada_rapida", icon: "◎", name: "Caçada rápida", desc: "Derrubar o alvo da caça antes do 2º chamado de reforço." },
  { id: "elites25", icon: "★", name: "Respeito da horda", desc: "Derrotar 25 elites no total." },
  { id: "nos50", icon: "⚔", name: "Conhece o caminho", desc: "Vencer 50 nós no total." },
  { id: "poeira200", icon: "✦", name: "Bolso cheio de estrada", desc: "Juntar 200 de Poeira de Estrada no total." },
  { id: "personagem_todos", icon: "☾", name: "Turma completa", desc: "Desbloquear os 3 personagens." },
  { id: "manada_contida", icon: "♟", name: "Manada contida", desc: "Vencer o evento do touro que se multiplica, derrubando todas as divisões." },
  { id: "tita_derrotado", icon: "☠", name: "Vírus desligado", desc: "Derrotar o Titã Infectado no apocalipse dos zumbis robóticos." },
  { id: "alfa_derrotado", icon: "♟", name: "Rei do cercado", desc: "Derrotar o Touro Alfa." },
  { id: "imperador_derrotado", icon: "♛", name: "Império em retirada", desc: "Derrotar o Imperador Galáctico na invasão alienígena." },
  /* Expansão Fase 4 — missões secundárias e secretas */
  { id: "secundaria1", icon: "◆", name: "Missão cumprida", desc: "Cumprir a primeira missão secundária de evento." },
  { id: "missoes10", icon: "◆", name: "Resolve qualquer parada", desc: "Cumprir 10 missões secundárias no total." },
  { id: "segredo_vento", icon: "★", name: "O vento trabalha por você", secret: true,
    hint: "O vento da fronteira gosta de quem atrai a horda para dentro dele…",
    desc: "Segredo: deixar o redemoinho/tornado derrubar 4 inimigos num mesmo nó." },
  { id: "segredo_sem_esquiva", icon: "★", name: "Pé no chão", secret: true,
    hint: "Tem gente que atravessa a praça sem rolar uma vez sequer…",
    desc: "Segredo: vencer um nó inteiro sem usar a esquiva nenhuma vez." },
  { id: "segredo_cercado", icon: "★", name: "Cercado quebrado", secret: true,
    hint: "Caixa e barril no caminho de um touro bravo não duram muito…",
    desc: "Segredo: fazer o touro mutante quebrar 4 caixas e barris num mesmo nó." },
  { id: "campanha1", icon: "🗺", name: "Além da fronteira", desc: "Vencer o primeiro mapa da campanha (Zona Militar Abandonada)." },
  { id: "campanha8", icon: "🗺", name: "Metade do caminho", desc: "Vencer 8 mapas da campanha." },
  { id: "campanha15", icon: "♛", name: "Fim da fortaleza", desc: "Vencer os 15 mapas da campanha e derrubar a Entidade Primordial." },
  { id: "elite_arquetipo", icon: "★", name: "Nome próprio", desc: "Derrotar um elite exclusivo de um mapa da campanha." },
  { id: "miniboss_mapa", icon: "♟", name: "Guardião derrubado", desc: "Derrotar o mini-chefe de um mapa da campanha." },
  { id: "suprema_vista", icon: "✸", name: "Sobreviveu ao fim", desc: "Presenciar o ataque supremo de um chefe e punir a recuperação." },
  { id: "segredo_portal", icon: "★", name: "Paciência dimensional", secret: true,
    hint: "Nem todo portal precisa ser fechado na porrada…",
    desc: "Segredo: sobreviver ao portal e deixar ele fechar sozinho, sem destruir o núcleo." },
  /* Exploração livre — os 15 mapas (as do Mapa 1 são do piloto) */
  { id: "explorar_regioes", icon: "🗺", name: "Território mapeado",
    desc: "Descobrir todas as regiões de um mapa na exploração livre." },
  { id: "explorar_atalho", icon: "⚿", name: "Atalho por dentro",
    desc: "Abrir um atalho de exploração pelo lado de dentro." },
  { id: "explorar_chefe", icon: "♛", name: "Território tomado",
    desc: "Derrotar um chefe no território dele, em exploração livre." },
  { id: "explorar_raro", icon: "☾", name: "Caçador da noite",
    desc: "Derrotar uma criatura rara noturna na exploração livre." },
  { id: "explorar_regioes1", icon: "🗺", name: "Zona mapeada",
    desc: "Descobrir as 5 regiões da Zona Militar na exploração livre." },
  { id: "explorar_atalho1", icon: "⚿", name: "Portão por dentro",
    desc: "Abrir o atalho do Campo Minado de volta à Base na exploração." },
  { id: "explorar_general1", icon: "♟", name: "O pátio é seu",
    desc: "Derrotar o General Ferrugem no Pátio, em exploração livre." },
  { id: "explorar_raro1", icon: "☾", name: "O que anda à noite",
    desc: "Derrotar a criatura rara noturna perto da vala, na exploração." },
  /* Estudo 40 Mundos */
  { id: "maldicao1", icon: "☠", name: "Pacto assinado",
    desc: "Aceitar uma relíquia de maldição pela primeira vez." }
];
var ACH_BY_ID = {};
ACHIEVEMENTS.forEach(function (a) { ACH_BY_ID[a.id] = a; });

