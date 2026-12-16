/* ---------------- Estado do jogo ---------------- */
var G = null;
var DIALOGUE = [
  "Você chegou na hora certa, viajante. Os bichos fecharam a praça, a estrada e até a ponte do rio.",
  "Siga o mapa: cada capítulo tem bifurcações. Às vezes é defender minhas barracas, às vezes coletar carga, escoltar a carroça ou caçar o elite que chama reforço. O objetivo fica sempre no alto da tela — e o objetivo opcional paga recompensa de verdade.",
  "Relíquias vêm depois dos combates e elites; junte famílias e fique de olho nas fusões. Seu Firmino vende no caminho, o descanso cura OU fortalece, e evento é risco declarado: leia antes de aceitar.",
  "O Touro Bravo guarda o fim da estrada, mas quem manda no céu da praça é o Carcará-Rei. Depois da mata e do rio, a Boitatá acende o caminho. Se o vento uivar, atraia a horda para dentro dele!"
];

/* ===== Balanceamento (Fase 1) — números explícitos, hipóteses p/ teste =====
   Jogador: 120 HP, vel 238, combo 24/24/38 (x1/x1/x1,6), recarga 0,34/0,34/0,52s,
   janela de combo 1,15s, buffer guarda o golpe apertado na recuperação,
   esquiva 0,22s a 480 px/s, invencível 0,36s, recarga da esquiva 1,05s,
   +30 HP entre ondas.
   Cão do mato: 36 HP (2 golpes; cai num 3º golpe), vel 160, bote de 9 de dano.
   Brutamontes: 122 HP (ciclo completo + 2 golpes), vel 84, pancada em área 16.
   Touro Bravo: 430 HP, vel 100 (112 enfurecido <35%), golpe 20, investida 24.
   Ondas inalteradas: 4 cães+1 brutamontes / 5+2 / 6+3, surgimento a cada 0,72s.
   Simulação em 3 níveis (declarada): habilidoso vence em 66–75s terminando
   com 100–105 HP (41–63 de dano); fraco (cola no bicho, quase não esquiva)
   vence sofrendo, com 74–108 de dano e 75–80 HP; parado morre na onda 1
   em ~23s. Nem trivial, nem punitivo — falta o teste humano do Jefferson.
   Antes (Fase 0): dano 26 derrubava o cão num golpe só e o bot vencia em 50s
   sem apanhar nas ondas; agora as ondas pedem combo e esquiva do bote. */
var BALANCE = {
  player: { hp: 120, speed: 238, dmg: 24, comboMult: [1, 1, 1.6], atkCd: 0.34,
            atkDur: 0.16, atkRange: 74, atkArc: 2.0, comboWindow: 1.15, inputBuffer: 0.16,
            dodgeDur: 0.22, dodgeSpeed: 480, dodgeCd: 1.05, dodgeIframes: 0.36, hurtIframes: 0.65 },
  dog:   { hp: 36,  speed: 160, dmg: 9,  r: 14, atkRange: 38, windup: 0.38, cd: 1.05 },
  brute: { hp: 122, speed: 84,  dmg: 16, r: 21, atkRange: 52, windup: 0.62, cd: 1.55, slamR: 84 },
  boss:  { hp: 430, speed: 100, dmg: 20, chargeDmg: 24, r: 40, atkRange: 76, windup: 0.5, cd: 1.15 },
  healBetweenWaves: 25, spawnInterval: 0.72
};

/* ===== Fase 2 — conteúdo em dados (princípio 9 do prompt v2) =====
   Inimigo novo = uma linha aqui + comportamento/desenho pelo nome.
   Custo = orçamento de ameaça da onda. Moedas = queda média ao morrer. */
var ENEMIES = {
  dog:    { name: "Cão do mato",        cost: 1, hp: 36,  speed: 160, dmg: 9,  r: 14, atkRange: 38, windup: 0.38, cd: 1.05, coins: 1 },
  wasp:   { name: "Marimbondos",        cost: 2, hp: 24,  speed: 188, dmg: 7,  r: 11, atkRange: 30, windup: 0.30, cd: 0.95, coins: 2 },
  boar:   { name: "Queixada",           cost: 2, hp: 60,  speed: 122, dmg: 12, r: 16, atkRange: 60, windup: 0.55, cd: 1.6,  coins: 2 },
  slinger:{ name: "Capanga de estilingue", cost: 3, hp: 36, speed: 146, dmg: 10, r: 14, atkRange: 340, windup: 0.70, cd: 2.2, coins: 3 },
  carcara:{ name: "Carcará",            cost: 3, hp: 54,  speed: 178, dmg: 13, r: 15, atkRange: 70, windup: 0.60, cd: 1.9,  coins: 3 },
  brute:  { name: "Brutamontes",        cost: 4, hp: 122, speed: 84,  dmg: 16, r: 21, atkRange: 52, windup: 0.62, cd: 1.55, coins: 4 },
  fire:   { name: "Fogo-corredor",      cost: 4, hp: 84,  speed: 152, dmg: 10, r: 15, atkRange: 40, windup: 0.42, cd: 1.2,  coins: 4 },
  horn:   { name: "Tocador de berrante",cost: 5, hp: 96,  speed: 108, dmg: 8,  r: 15, atkRange: 44, windup: 1.0,  cd: 6.0,  coins: 6 },
  boss:   { name: "Touro Bravo",        cost: 0, hp: 480, speed: 100, dmg: 20, r: 40, atkRange: 76, windup: 0.50, cd: 1.15, coins: 0 },
  /* Expansão Fase 2 — portal/invasão. Valores comparáveis aos atuais por
     capítulo (soldado≈carcará atirador, robô≈brutamontes, tanque≈2×brute
     com blindagem, comandante = miniboss do evento). Hipóteses p/ teste. */
  alien_soldier:  { name: "Soldado alienígena",   cost: 3, hp: 54,  speed: 150, dmg: 11, r: 15, atkRange: 320, windup: 0.65, cd: 2.0, coins: 3 },
  combat_robot:   { name: "Robô de combate",      cost: 4, hp: 112, speed: 94,  dmg: 14, r: 19, atkRange: 54,  windup: 0.60, cd: 1.5, coins: 4, armor: 0.9 },
  alien_scout:    { name: "Batedor alienígena",   cost: 2, hp: 34,  speed: 198, dmg: 8,  r: 13, atkRange: 38,  windup: 0.32, cd: 1.0, coins: 2 },
  alien_warrior:  { name: "Guerreiro alienígena", cost: 3, hp: 80,  speed: 140, dmg: 13, r: 16, atkRange: 46,  windup: 0.48, cd: 1.3, coins: 3 },
  alien_plasma:   { name: "Atirador de plasma",   cost: 3, hp: 46,  speed: 144, dmg: 12, r: 14, atkRange: 370, windup: 0.75, cd: 2.3, coins: 3 },
  alien_tank:     { name: "Tanque alienígena",    cost: 6, hp: 215, speed: 68,  dmg: 18, r: 26, atkRange: 66,  windup: 0.80, cd: 1.9, coins: 6, armor: 0.75 },
  alien_commander:{ name: "Comandante extraterrestre", cost: 0, hp: 350, speed: 120, dmg: 16, r: 24, atkRange: 60, windup: 0.55, cd: 1.4, coins: 0, armor: 0.9 },
  /* Expansão Fase 3 — zumbis robóticos, touro mutante e chefes de evento.
     Valores comparáveis aos atuais (básico≈queixada, blindado≈tanque leve,
     colosso=miniboss, chefes de evento entre Touro Bravo e Carcará-Rei).
     Hipóteses de balanceamento para teste do Jefferson. */
  zombie_basic:    { name: "Zumbi robótico",       cost: 2, hp: 58,  speed: 96,  dmg: 11, r: 15, atkRange: 42, windup: 0.5,  cd: 1.25, coins: 2 },
  zombie_crawler:  { name: "Robô rastejante",      cost: 2, hp: 34,  speed: 172, dmg: 8,  r: 12, atkRange: 36, windup: 0.34, cd: 0.95, coins: 2 },
  zombie_armored:  { name: "Zumbi blindado",       cost: 5, hp: 190, speed: 66,  dmg: 16, r: 21, atkRange: 58, windup: 0.75, cd: 1.8,  coins: 5, armor: 0.72 },
  zombie_explosive:{ name: "Infectado explosivo",  cost: 3, hp: 42,  speed: 150, dmg: 16, r: 14, atkRange: 66, windup: 0.85, cd: 9.9,  coins: 3 },
  zombie_fast:     { name: "Zumbi veloz",          cost: 3, hp: 46,  speed: 205, dmg: 10, r: 13, atkRange: 44, windup: 0.36, cd: 1.05, coins: 3 },
  zombie_colossus: { name: "Colosso Mecânico",     cost: 0, hp: 400, speed: 62,  dmg: 20, r: 30, atkRange: 72, windup: 0.85, cd: 2.0,  coins: 8, armor: 0.85 },
  mut_bull:        { name: "Touro mutante",        cost: 0, hp: 260, speed: 150, dmg: 16, r: 26, atkRange: 60, windup: 0.62, cd: 1.6,  coins: 4 },
  boss_tita:       { name: "Titã Infectado",       cost: 0, hp: 780, speed: 74,  dmg: 22, r: 36, atkRange: 84, windup: 0.8,  cd: 1.9,  coins: 0, armor: 0.9 },
  boss_touro_alfa: { name: "Touro Alfa",           cost: 0, hp: 720, speed: 128, dmg: 22, r: 44, atkRange: 84, windup: 0.7,  cd: 1.5,  coins: 0 },
  boss_imperador:  { name: "Imperador Galáctico",  cost: 0, hp: 680, speed: 118, dmg: 17, r: 27, atkRange: 66, windup: 0.6,  cd: 1.35, coins: 0, armor: 0.9 }
};
/* Touro mutante: divisão configurável e LIMITADA (sem multiplicação
   infinita): ao cair à fração splitFrac da vida, divide em 2 da geração
   seguinte (mais rápidos, menos vida, menores), até maxGen e até o teto
   de touros vivos. Obstáculos destrutíveis declarados: caixas e barris. */
var BULL_SPLIT = { splitFrac: 0.5, maxGen: 3, maxAlive: 8, hpMultPerGen: 0.52,
  speedAddPerGen: 18, radiusSubPerGen: 3, dmgSubPerGen: 2,
  destructible: ["crate", "barrel"] };
var BULL_VARIANTS = {
  fogo:     { name: "Touro de fogo",     color: "#ff8a3d", trail: true },
  eletrico: { name: "Touro elétrico",    color: "#7dd8ff", dischargeOnSplit: true },
  blindado: { name: "Touro blindado",    color: "#b9c4cc", armor: 0.72, speedMult: 0.88 },
  gigante:  { name: "Touro gigante",     color: "#e2574c", hpMult: 1.6, radiusAdd: 8, speedMult: 0.9 }
};
/* Chefes da expansão em dados. Jogáveis nesta fase: Titã, Touro Alfa e
   Imperador (chefes de evento, com barra/fases/recompensa própria).
   Guardião Dimensional, Colosso (chefe) e Entidade do Vazio ficam só
   registrados para mapas/fases seguintes — NÃO existem jogáveis ainda. */
var EXPANSION_BOSSES = {
  titaInfectado:    { name: "Titã Infectado",      playable: true,  event: "zumbis_roboticos",
    bonus: { coins: 40, heal: 0, dust: 2 }, achievement: "tita_derrotado" },
  touroAlfa:        { name: "Touro Alfa",          playable: true,  event: "touro_multiplicador",
    bonus: { coins: 50, heal: 0, dust: 2 }, achievement: "alfa_derrotado" },
  imperadorGalactico:{ name: "Imperador Galáctico", playable: true, event: "invasao_alienigena",
    bonus: { coins: 50, heal: 6, dust: 1 }, achievement: "imperador_derrotado" },
  guardiaoDimensional:{ name: "Guardião Dimensional", playable: false, futurePhase: 5 },
  colossoChefe:     { name: "Colosso Mecânico (chefe)", playable: false, futurePhase: 5 },
  entidadeDoVazio:  { name: "Entidade do Vazio",   playable: false, futurePhase: 5 }
};
var ELITES = {
  swift:     { name: "Veloz",     hpMult: 1.2, speedMult: 1.38, dmgMult: 1.1, scale: 0.94, color: "#57c7b8", icon: "»" },
  armored:   { name: "Blindado",  hpMult: 2.2, speedMult: 0.85, dmgMult: 1.15, scale: 1.14, color: "#b9c4cc", icon: "◆" },
  explosive: { name: "Explosivo", hpMult: 1.1, speedMult: 1.05, dmgMult: 1.0, scale: 1.08, color: "#ff8a3d", icon: "✸" },
  leader:    { name: "Líder",     hpMult: 1.6, speedMult: 1.0,  dmgMult: 1.2, scale: 1.16, color: "#ffd166", icon: "♛" }
};
/* Ondas como pacotes ordenados [tipo, quantidade] com formação e cadência
   (referência de formato: auditoria OpenGame, ondas-como-dados).
   Orçamentos do prompt v2: 10 / 15 / 22 / 30 / 45 — a soma dos custos dos
   pacotes de cada onda é exatamente o orçamento (conferido em teste).
   Eventos especiais entram dentro do orçamento, sem custo extra injusto. */
var WAVE_DEFS = [
  { budget: 10, eliteChance: 0,    packs: [
    { units: [["dog", 4]], formation: "edge", interval: 0.55 },
    { units: [["wasp", 2], ["dog", 2]], formation: "edge", interval: 0.6 } ] },
  { budget: 15, eliteChance: 0.02, packs: [
    { units: [["dog", 3], ["boar", 2]], formation: "edge", interval: 0.5 },
    { units: [["slinger", 1], ["dog", 3], ["wasp", 1]], formation: "edge", interval: 0.55 } ] },
  { budget: 22, eliteChance: 0.04, tornado: "whirl", packs: [
    { units: [["dog", 4], ["carcara", 1]], formation: "edge", interval: 0.5 },
    { units: [["dog", 8]], formation: "ring", interval: 0.16, event: "cerco" },
    { units: [["fire", 1], ["boar", 1], ["dog", 1]], formation: "edge", interval: 0.55 } ] },
  { budget: 30, eliteChance: 0.06, packs: [
    { units: [["horn", 1], ["dog", 3], ["slinger", 1]], formation: "edge", interval: 0.55 },
    { units: [["carcara", 4]], formation: "flock", interval: 0.4, event: "revoada" },
    { units: [["brute", 1], ["wasp", 1], ["dog", 1]], formation: "edge", interval: 0.6, event: "apagao" } ] },
  { budget: 45, eliteChance: 0.08, tornado: "tornado", packs: [
    { units: [["dog", 12]], formation: "edge", interval: 0.24, event: "estouro" },
    { units: [["brute", 3]], formation: "line", interval: 0.5, event: "muralha" },
    { units: [["horn", 1], ["fire", 1], ["carcara", 1], ["slinger", 1], ["boar", 2], ["dog", 2]],
      formation: "ring", interval: 0.45, event: "redemoinho" } ] }
];
var SPECIAL_EVENTS = {
  cerco:      { title: "CERCO!", sub: "Eles surgem de todos os lados!" },
  revoada:    { title: "REVOADA!", sub: "Carcarás no céu — olhe as sombras no chão" },
  apagao:     { title: "APAGÃO!", sub: "A poeira fechou o céu — fique perto da luz" },
  estouro:    { title: "ESTOURO!", sub: "Uma manada de cães do mato!" },
  muralha:    { title: "MURALHA!", sub: "Brutamontes em linha — não fique no meio" },
  redemoinho: { title: "HORDA DO REDEMOINHO!", sub: "Horda e tornado juntos — use o vento!" }
};
var HORDE = {
  maxAlive: 40,          /* teto de inimigos simultâneos; excedente espera na fila */
  intermission: 5,       /* respiro entre ondas (s) */
  coinDropChance: 0.72, healDropChance: 0.13, healAmount: 18,
  eliteCoinMult: 4, fireTrailMax: 56, fireTrailLife: 3.2, fireTickDmg: 5, fireTickEnemyDmg: 7,
  explosionR: 98, explosionDmg: 18, explosionEnemyDmg: 34
};
var TORNADO_DEF = {
  warnTime: 3, whirl: { dur: 9, radius: 118, push: 330, speed: 92, dmg: 0 },
  tornado: { dur: 11, radius: 155, pull: 545, speed: 104, dmg: 6, tick: 0.8, enemyDmg: 15 }
};

/* ===== Expansão Fase 1 — EventDirector (conteúdo em dados) =====
   O diretor agenda no máximo um evento maior por nó/onda, sempre com
   preparação telegrafada e condição de encerramento. Hordas especiais,
   tornado e elites continuam nos sistemas atuais e entram aqui como
   registros legados (scheduled:false): o diretor os reconhece para não
   sobrepor eventos maiores, sem duplicar spawner nem mudar seus valores.
   Fase 2 liga portal dimensional e invasão alienígena (com núcleo
   destrutível, cápsulas e comandante-miniboss). Fase 3 liga zumbis robóticos (Colosso + Titã), touro multiplicador
   (divisão limitada + Touro Alfa) e o Imperador Galáctico na invasão. */
var EVENT_RARITIES = {
  comum:    { name: "Comum",    color: "#e8c87a", threat: 1 },
  incomum:  { name: "Incomum",  color: "#57c7b8", threat: 2 },
  raro:     { name: "Raro",     color: "#7dd8ff", threat: 3 },
  epico:    { name: "Épico",    color: "#e3a8d8", threat: 4 },
  lendario: { name: "Lendário", color: "#ffd166", threat: 5 }
};
var DYNAMIC_EVENTS = [
  { id: "chuva_meteoros", name: "Chuva de Meteoros", icon: "☄", rarity: "comum",
    weight: 34, prepTime: 3, duration: 18, minDifficulty: 1,
    chapters: [1, 2], nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Sobreviva aos impactos — eles também atingem a horda",
    endCondition: "sobreviver até o fim da chuva",
    reward: { coins: 18, heal: 18, dust: 0 }, scheduled: true, major: true,
    alert: "ALERTA: CHUVA DE METEOROS", color: "#ff9a3d",
    params: { radius: 240, impactEvery: 1.15, telegraph: 1.05, impactR: 72,
      playerDmg: 11, enemyDmg: 34, maxZones: 5 } },
  { id: "tempestade_eletrica", name: "Tempestade Elétrica", icon: "ϟ", rarity: "incomum",
    weight: 27, prepTime: 3, duration: 16, minDifficulty: 2,
    chapters: [1, 2], nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Sobreviva às descargas marcadas no chão",
    endCondition: "sobreviver até a tempestade passar",
    reward: { coins: 26, heal: 18, dust: 0 }, scheduled: true, major: true,
    alert: "ALERTA: TEMPESTADE ELÉTRICA", color: "#7dd8ff",
    params: { radius: 260, impactEvery: 1.35, telegraph: 0.95, impactR: 62,
      playerDmg: 10, enemyDmg: 26, slowTime: 1.4, maxZones: 5 } },
  { id: "area_contaminada", name: "Área Contaminada", icon: "☣", rarity: "raro",
    weight: 22, prepTime: 3.2, duration: 38, minDifficulty: 3,
    chapters: [1, 2], nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Derrote os bichos contaminados marcados",
    endCondition: "derrotar todos os marcados antes do tempo acabar",
    reward: { coins: 38, heal: 24, dust: 1 }, scheduled: true, major: true,
    alert: "ALERTA: ÁREA CONTAMINADA", color: "#9be15d",
    params: { radius: 205, enemyCount: 5, tickEvery: 0.85, playerDmg: 4,
      enemyTypes: ["dog", "wasp", "boar", "dog", "fire"] } },
  { id: "tesouro_guardado", name: "Tesouro Tecnológico Guardado", icon: "▣", rarity: "epico",
    weight: 17, prepTime: 3.2, duration: 42, minDifficulty: 4,
    chapters: [1, 2], nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Fique junto ao baú para abrir — os guardas vão tentar impedir",
    endCondition: "completar a abertura do baú antes do tempo acabar",
    reward: { coins: 60, heal: 30, dust: 2 }, scheduled: true, major: true,
    alert: "AMEAÇA ESPECIAL: TESOURO GUARDADO", color: "#ffd166",
    params: { radius: 150, channelTime: 3.2, channelR: 92, enemyCount: 5,
      enemyTypes: ["boar", "slinger", "dog", "carcara", "brute"] } },
  { id: "horda_especial_legada", name: "Horda Especial", icon: "⚔", rarity: "incomum",
    weight: 0, prepTime: 0, duration: 0, minDifficulty: 1, chapters: [1],
    nodeKinds: ["legacy"], objective: "Vencer o pacote especial da onda",
    endCondition: "sistema atual de pacotes da onda", reward: { coins: 0, heal: 0, dust: 0 },
    scheduled: false, major: true, legacy: "SPECIAL_EVENTS + buildWaveQueue" },
  { id: "redemoinho_legado", name: "Redemoinho / Tornado", icon: "🌪", rarity: "raro",
    weight: 0, prepTime: TORNADO_DEF.warnTime, duration: TORNADO_DEF.tornado.dur,
    minDifficulty: 1, chapters: [1, 2], nodeKinds: ["survive", "defend", "collect", "escort", "flee", "elite", "legacy"],
    objective: "Usar o vento sem ser puxado", endCondition: "sistema atual do tornado",
    reward: { coins: 0, heal: 0, dust: 0 }, scheduled: false, major: true,
    legacy: "startTornado/updateTornado" },
  { id: "elite_legado", name: "Elite da Horda", icon: "★", rarity: "incomum",
    weight: 0, prepTime: 0.45, duration: 0, minDifficulty: 1, chapters: [1, 2],
    nodeKinds: ["survive", "defend", "hunt", "collect", "escort", "flee", "elite", "legacy"],
    objective: "Derrotar o elite marcado", endCondition: "sistema atual de elites",
    reward: { coins: 0, heal: 0, dust: 0 }, scheduled: false, major: false,
    legacy: "ELITES + spawnEnemy" },
  { id: "portal_dimensional", name: "Portal Dimensional", icon: "◉", rarity: "lendario",
    weight: 7, prepTime: 4, duration: 50, minDifficulty: 4, chapters: [1, 2],
    nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Destrua o núcleo do portal (recompensa maior) ou sobreviva até ele fechar",
    endCondition: "destruir o núcleo ou sobreviver até o portal fechar sozinho",
    reward: { coins: 55, heal: 30, dust: 2 },
    coreReward: { coins: 45, heal: 0, dust: 1 },
    scheduled: true, major: true,
    alert: "ALERTA: ANOMALIA DIMENSIONAL DETECTADA", color: "#b388ff",
    params: { radius: 150, coreHp: 440, coreR: 34, waveEvery: 6.5, maxWaves: 5,
      wavePlan: [["alien_soldier", "alien_soldier"],
        ["alien_soldier", "combat_robot"],
        ["alien_soldier", "alien_soldier", "combat_robot"],
        ["combat_robot", "alien_soldier", "alien_soldier"],
        ["alien_soldier", "combat_robot", "alien_soldier", "combat_robot"]],
      dischargeEvery: 3.4, telegraph: 0.95, impactR: 58,
      playerDmg: 9, enemyDmg: 22 } },
  { id: "invasao_alienigena", name: "Invasão Alienígena", icon: "◍", rarity: "lendario",
    weight: 6, prepTime: 4.5, duration: 80, minDifficulty: 5, chapters: [1, 2],
    nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Derrote o Comandante extraterrestre para encerrar a invasão",
    endCondition: "derrotar o comandante antes do tempo acabar",
    reward: { coins: 100, heal: 36, dust: 3 },
    emperorReward: { coins: 150, heal: 42, dust: 4 },
    scheduled: true, major: true,
    alert: "INVASÃO ALIENÍGENA IDENTIFICADA", color: "#7dffcb",
    params: { radius: 270, groupEvery: 12, commanderAt: 22,
      capsuleTelegraph: 1.5, impactR: 56, playerDmg: 8, enemyDmg: 18,
      groups: [["alien_scout", "alien_warrior", "alien_plasma", "alien_scout"],
        ["alien_warrior", "alien_scout", "alien_plasma"],
        ["alien_tank", "alien_warrior", "alien_scout"],
        ["alien_plasma", "alien_warrior", "alien_tank"]],
      commanderEscort: ["alien_scout", "alien_scout"] } },
  { id: "zumbis_roboticos", name: "Apocalipse dos Zumbis Robóticos", icon: "☠", rarity: "epico",
    weight: 8, prepTime: 3.5, duration: 110, minDifficulty: 4, chapters: [1, 2],
    nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Contenha as ondas infectadas e derrube o Titã Infectado",
    endCondition: "derrotar o Titã Infectado antes do tempo acabar",
    reward: { coins: 85, heal: 36, dust: 3 },
    scheduled: true, major: true,
    alert: "INFECÇÃO MECÂNICA EM ANDAMENTO", color: "#ff3b2f",
    params: { radius: 230, waveEvery: 10, titanAt: 58,
      wavePlan: [["zombie_basic", "zombie_basic", "zombie_crawler"],
        ["zombie_basic", "zombie_fast", "zombie_explosive", "zombie_basic"],
        ["zombie_armored", "zombie_basic", "zombie_crawler", "zombie_fast"],
        ["zombie_colossus", "zombie_basic", "zombie_explosive"]] } },
  { id: "touro_multiplicador", name: "O Touro que se Multiplica", icon: "♟", rarity: "lendario",
    weight: 6, prepTime: 3.5, duration: 95, minDifficulty: 5, chapters: [1, 2],
    nodeKinds: ["survive", "defend", "collect", "escort", "elite", "legacy"],
    objective: "Derrube o touro mutante e todas as divisões (limite declarado)",
    endCondition: "derrotar todos os touros antes do tempo acabar",
    reward: { coins: 90, heal: 36, dust: 3 },
    scheduled: true, major: true,
    alert: "AMEAÇA ESPECIAL: TOURO MUTANTE", color: "#ff8a3d",
    params: { radius: 240 } }
];
var DYNAMIC_EVENT_BY_ID = {};
DYNAMIC_EVENTS.forEach(function (def) { DYNAMIC_EVENT_BY_ID[def.id] = def; });
var EVENT_DIRECTOR_RULES = {
  chancePerNode: 0.58, earliest: 9, latest: 18, maxPerNode: 1,
  maxAliveEventEnemies: 8, anchorMinPlayerDist: 300, anchorMaxPlayerDist: 760
};

/* ===== Expansão Fase 4 — MissionManager (conteúdo em dados) =====
   Missões principais continuam as dos nós (MISSION_DEFS, sem duplicar);
   aqui entram as SECUNDÁRIAS ligadas aos eventos dinâmicos (1 ativa por
   vez, sorteio determinístico pela semente do nó — Desafio do Dia igual
   para todo mundo) e as SECRETAS (condição escondida, revelada ao
   cumprir). Toda linha declara tipo, objetivo, progresso, recompensa e
   condição de falha/expiração. Falhar/expirar NUNCA trava a run nem a
   missão principal: só perde a recompensa extra. Recompensa creditada
   uma única vez (estado resolvido é terminal). Valores = hipóteses de
   balanceamento comparáveis aos opcionais de nó (20–24 moedas) e às
   recompensas de evento, para teste do Jefferson. */
var MISSION_RULES = {
  maxActiveSide: 1,          /* limite declarado: 1 secundária por vez */
  pillExpandMs: 3800,        /* pílula expandida ao surgir, depois encolhe */
  pillResultMs: 4200,        /* ✓/✕ visível após resolver */
  secretPillMs: 5200,        /* segredo revelado fica mais tempo */
  relicFallbackCoins: 35     /* relíquia pendente se a run acabar antes */
};
var SIDE_MISSIONS = [
  { id: "nucleo_intacto", kind: "secundaria", icon: "◆", color: "#b388ff",
    name: "Núcleo sem arranhão", short: "Núcleo intacto",
    events: ["portal_dimensional"], chapters: [1, 2],
    objective: "Destrua o núcleo do portal sem tomar dano das descargas dele",
    fail: "tomar dano de descarga do portal, ou o portal fechar sem o núcleo cair",
    reward: { coins: 40, heal: 0, dust: 1 } },
  { id: "comandante_rapido", kind: "secundaria", icon: "◆", color: "#7dffcb",
    name: "Antes das cápsulas acabarem", short: "Comandante rápido",
    events: ["invasao_alienigena"], chapters: [1, 2],
    objective: "Derrube o comandante (ou o Imperador) antes de todas as cápsulas de grupo descerem",
    fail: "a última cápsula de grupo descer com o comandante ainda de pé",
    reward: { coins: 45, heal: 0, dust: 1 } },
  { id: "proteger_estrutura", kind: "secundaria", icon: "◆", color: "#ffd166",
    name: "Segure a estrutura", short: "Proteger estrutura",
    events: ["invasao_alienigena"], chapters: [1, 2], requiresDefense: true,
    objective: "Vença a invasão mantendo a estrutura/carroça com pelo menos 70% da vida que ela tinha",
    fail: "a estrutura cair abaixo de 70% da vida do início da invasão",
    reward: { coins: 40, heal: 20, dust: 1 } },
  { id: "colosso_sem_acertar", kind: "secundaria", icon: "◆", color: "#ff8a75",
    name: "Longe do Colosso", short: "Sem apanhar do Colosso",
    events: ["zumbis_roboticos"], chapters: [1, 2],
    objective: "Contenha a infecção sem deixar o Colosso Mecânico te acertar",
    fail: "tomar uma pancada do Colosso, ou a infecção vencer no tempo",
    reward: { coins: 45, heal: 0, dust: 2 } },
  { id: "manada_exterminada", kind: "secundaria", icon: "◆", color: "#ff8a3d",
    name: "Exterminar a manada", short: "Exterminar manada",
    events: ["touro_multiplicador"], chapters: [1, 2], target: 2,
    objective: "Faça o touro se dividir pelo menos 2 vezes e extermine a manada inteira",
    fail: "a manada escapar no tempo, ou acabar sem 2 divisões",
    reward: { coins: 50, heal: 0, dust: 2 } },
  { id: "cargas_tecnologicas", kind: "secundaria", icon: "◆", color: "#7dd8ff",
    name: "Cargas tecnológicas", short: "Cargas tecnológicas",
    events: ["chuva_meteoros", "tempestade_eletrica", "area_contaminada",
      "tesouro_guardado", "portal_dimensional", "invasao_alienigena",
      "zumbis_roboticos", "touro_multiplicador"], chapters: [1, 2], target: 3,
    objective: "Colete as 3 cargas tecnológicas ⚡ espalhadas pelo evento antes dele acabar",
    fail: "o evento acabar com carga faltando",
    reward: { coins: 35, heal: 0, dust: 1 } },
  { id: "sem_dano_evento", kind: "secundaria", icon: "◆", color: "#57c7b8",
    name: "Nem um arranhão do céu", short: "Evento sem dano",
    events: ["chuva_meteoros", "tempestade_eletrica", "area_contaminada",
      "tesouro_guardado"], chapters: [1, 2],
    objective: "Termine o evento sem tomar dano nenhum",
    fail: "tomar qualquer dano durante o evento",
    reward: { coins: 35, heal: 24, dust: 0 } },
  { id: "chuva_a_favor", kind: "secundaria", icon: "◆", color: "#ff9a3d",
    name: "Chuva a seu favor", short: "Chuva a seu favor",
    events: ["chuva_meteoros", "tempestade_eletrica"], chapters: [1, 2], target: 3,
    objective: "Faça os impactos do céu derrubarem 3 inimigos por você",
    fail: "o céu fechar com menos de 3 abates dele",
    reward: { coins: 35, heal: 0, dust: 1 } },
  { id: "fora_da_area", kind: "secundaria", icon: "◆", color: "#9be15d",
    name: "Sem pisar na contaminação", short: "Fora da área",
    events: ["area_contaminada"], chapters: [1, 2],
    objective: "Derrote os contaminados marcados sem entrar na área contaminada",
    fail: "pisar dentro do círculo contaminado",
    reward: { coins: 40, heal: 0, dust: 1 } },
  { id: "limpar_tesouro", kind: "secundaria", icon: "◆", color: "#ffd166",
    name: "Limpar o tesouro", short: "Limpar o tesouro",
    events: ["tesouro_guardado"], chapters: [1, 2],
    objective: "Derrube todos os guardas do baú antes de terminar de abri-lo",
    fail: "o baú abrir (ou o tempo acabar) com guarda de pé",
    reward: { coins: 45, heal: 0, dust: 1 } },
  { id: "lendario_vencido", kind: "secundaria", icon: "◆", color: "#ffd166",
    name: "Lenda derrubada", short: "Vencer o lendário",
    events: ["portal_dimensional", "invasao_alienigena", "touro_multiplicador"],
    chapters: [1, 2],
    objective: "Vença este evento lendário — a recompensa é uma escolha de relíquia no fim do nó",
    fail: "o evento lendário vencer você (tempo esgotado)",
    reward: { coins: 0, heal: 0, dust: 0, relic: true } }
];
var SECRET_MISSIONS = [
  { id: "vento_vingador", kind: "secreta", icon: "★", color: "#ffd166",
    name: "O vento trabalha por você", target: 4,
    objective: "Deixar o redemoinho/tornado derrubar 4 inimigos num mesmo nó",
    hint: "O vento da fronteira gosta de quem atrai a horda para dentro dele…",
    fail: "não expira: vale em qualquer nó, uma vez por run",
    reward: { coins: 45, heal: 0, dust: 2 }, achievement: "segredo_vento" },
  { id: "pe_no_chao", kind: "secreta", icon: "★", color: "#ffd166",
    name: "Pé no chão", target: 1,
    objective: "Vencer um nó inteiro sem usar a esquiva nenhuma vez",
    hint: "Tem gente que atravessa a praça sem rolar uma vez sequer…",
    fail: "não expira: vale em qualquer nó, uma vez por run",
    reward: { coins: 40, heal: 0, dust: 2 }, achievement: "segredo_sem_esquiva" },
  { id: "cercado_quebrado", kind: "secreta", icon: "★", color: "#ffd166",
    name: "Cercado quebrado", target: 4,
    objective: "Fazer o touro mutante quebrar 4 caixas e barris num mesmo nó",
    hint: "Caixa e barril no caminho de um touro bravo não duram muito…",
    fail: "não expira: vale em qualquer nó com touro, uma vez por run",
    reward: { coins: 60, heal: 0, dust: 3 }, achievement: "segredo_cercado" },
  { id: "paciencia_dimensional", kind: "secreta", icon: "★", color: "#ffd166",
    name: "Paciência dimensional", target: 1,
    objective: "Sobreviver ao portal dimensional e deixar ele fechar sozinho, sem destruir o núcleo",
    hint: "Nem todo portal precisa ser fechado na porrada…",
    fail: "não expira: vale em qualquer portal, uma vez por run",
    reward: { coins: 50, heal: 0, dust: 2 }, achievement: "segredo_portal" }
];
var SIDE_MISSION_BY_ID = {}, SECRET_MISSION_BY_ID = {};
SIDE_MISSIONS.forEach(function (d) { SIDE_MISSION_BY_ID[d.id] = d; });
SECRET_MISSIONS.forEach(function (d) { SECRET_MISSION_BY_ID[d.id] = d; });
function newPlayer() {
  var B = BALANCE.player;
  return {
    x: 800, y: 800, r: 15, hp: B.hp, maxHp: B.hp, speed: B.speed, dmg: B.dmg,
    facing: -Math.PI / 2, moving: false, walk: 0,
    atkCd: 0, atkCdMax: B.atkCd, atkT: 0, atkDur: B.atkDur, atkRange: B.atkRange, atkArc: B.atkArc,
    hitSet: [], atkStep: 0, curDmg: B.dmg, curRange: B.atkRange, curArc: B.atkArc, swingHits: 0,
    comboStep: 0, comboShown: 0, comboTimer: 0, atkBuffer: 0, dodgeBuffer: 0, hitStopT: 0,
    lungeX: 0, lungeY: 0, ghostT: 0,
    dodgeT: 0, dodgeCd: 0, dodgeCdMax: B.dodgeCd, dodgeDx: 0, dodgeDy: -1,
    iframes: 0, flash: 0, kx: 0, ky: 0, armor: 0, dead: false, tornadoCd: 0, fireCd: 0,
    weapon: "facao", ability: "grito", abilityCd: 0, abilityCdMax: 18, shield: 0,
    mods: null, flags: {}, afterDodgeT: 0, fireTrailT: 0, shieldRegenT: 0, reviveUsed: false,
    ropeT: 0, ropeX: 0, ropeY: 0, shotSeq: 0, buffT: 0, veilT: 0,
    tempAimAng: -Math.PI / 2, tempAimRef: null
  };
}
/* Pools (Fase 1): partículas, textos de dano e inimigos são reaproveitados
   em vez de nascer/morrer a cada quadro — com horda cheia isso evita lixo
   para o coletor do navegador bem no meio do combate. */
var particlePool = [], floaterPool = [], enemyPool = [], enemyUid = 0;
function releaseAll() {
  if (!G) return;
  G.particles.forEach(function (o) { particlePool.push(o); });
  G.floaters.forEach(function (o) { floaterPool.push(o); });
  G.enemies.forEach(function (o) { enemyPool.push(o); });
}
function clearEnemies() {
  G.enemies.forEach(function (o) { enemyPool.push(o); });
  G.enemies.length = 0; G.boss = null;
}
/* Grade espacial: separação e acerto do golpe consultam só os vizinhos da
   célula, em vez de comparar todo inimigo com todo inimigo (O(n²)). */
var GRID_CELL = 72, grid = {}, gridUsedKeys = [];
function gridKey(cx, cy) { return (cx + 32) * 128 + (cy + 32); }
function rebuildGrid() {
  for (var u = 0; u < gridUsedKeys.length; u++) grid[gridUsedKeys[u]].length = 0;
  gridUsedKeys.length = 0;
  for (var i = 0; i < G.enemies.length; i++) {
    var e = G.enemies[i];
    if (e.dead) continue;
    var k = gridKey(Math.floor(e.x / GRID_CELL), Math.floor(e.y / GRID_CELL));
    var cellList = grid[k] || (grid[k] = []);
    if (!cellList.length) gridUsedKeys.push(k);
    cellList.push(e);
  }
}
function queryGrid(x, y, r, fn) {
  var x0 = Math.floor((x - r) / GRID_CELL), x1 = Math.floor((x + r) / GRID_CELL);
  var y0 = Math.floor((y - r) / GRID_CELL), y1 = Math.floor((y + r) / GRID_CELL);
  for (var cx = x0; cx <= x1; cx++) for (var cy = y0; cy <= y1; cy++) {
    var cell = grid[gridKey(cx, cy)];
    if (!cell) continue;
    for (var i = 0; i < cell.length; i++) fn(cell[i]);
  }
}

function resetGame() {
  releaseAll();
  G = {
    state: "menu", time: 0, kills: 0, wave: 0, waveActive: false,
    player: newPlayer(),
    npc: { x: 858, y: 768, r: 15, talked: false, walk: 0, active: true },
    enemies: [], queue: [], spawnT: 0, particles: [], floaters: [],
    dlgIdx: 0, relicsTaken: [], boss: null, bannerToken: 0, hitStop: 0,
    coins: 0, tornadoKills: 0, eliteKills: 0,
    pickups: [], projectiles: [], firePatches: [], explosions: [],
    tempWeapon: null, tempDrops: [], tempShots: [], tempFx: [],
    tempDirector: null,
    hazards: [], debris: [], env: null, campaignMap: 0,
    tornado: null, intermission: null, blackoutT: 0, specialIdx: 0,
    waveEventFired: {}, tornadoFired: false, bossTornadoFired: false,
    build: { character: "peao", weapon: "facao", ability: "grito", relics: [], fusions: [], evos: [],
             banned: [], origins: {}, coinsEarned: 0, coinsSpent: 0, rerollsUsed: 0, weaponUpgrades: 0, relicUpgrades: 0 },
    items: { bomba: 1, garrafa: 0, pimenta: 0, veu: 0 }, itemSel: "bomba", itemCd: 0,
    shots: [], ally: null, miniTornado: null, merchantNext: 4, afterRelic: null,
    relicChoice: null, merchantOffers: [],
    run: null, chapter: 1, node: null, mission: null, defense: null,
    collectItems: [], escort: null, exitZone: null, nodeStats: null,
    nodeWave: 0, nodeWavesTotal: 0, missionT: 0, reinforceT: 0, tornadoT: 0,
    afterMerchant: null, afterChoice: null, pendingAdvance: false,
    score: 0, endReason: "", daily: null, rngState: 123456789,
    eventDirector: null,
    /* Expansão Fase 4 — MissionManager: 1 secundária ativa, registro da
       run, rastreio de secretas por nó e relíquia pendente de missão */
    missionManager: null, secretTrack: null, secretsDoneRun: [],
    scene: { presetId: "praca_estrada", timeOfDay: "entardecer", seed: 0 },
    pendingMissionRelic: false, relicQueue: 0, missionRelicConverted: 0,
    reportNodes: [], damageTakenTotal: 0, endWon: null,
    dustRun: 0, endRecorded: false, statsTimeSaved: 0, newAchievements: []
  };
  ANIM_CORPSES.length = 0;
  G.tempDirector = newTempWeaponDirector();
  G.eventDirector = newEventDirectorState();
  G.missionManager = newMissionManagerState();
  G.secretTrack = newSecretTrack();
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  updateHUD();
}
function clampCam(snap) {
  /* rodada 2: câmera com mola 2ª ordem + look-ahead (updateCameraSpring) */
  updateCameraSpring(!!snap);
}

