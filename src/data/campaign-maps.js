"use strict";
/* ===== Campanha dos 15 mapas (plano de evolução, etapas 4–7) =====
   Conteúdo orientado a dados: cada mapa declara paleta, props, mecânica
   ambiental, 3 inimigos comuns EXCLUSIVOS (45 no total, nenhum repetido
   entre biomas) e chefe próprio. Comportamento por arquétipo parametrizado
   (perseguidor, investidor, atirador, voador, explosivo, tanque,
   invocador, escavador) combinado com forma/silhueta e traço próprios —
   inimigo novo = uma linha de dados, sem código novo por bicho.
   O prólogo (capítulos 1–2: Praça/Estrada e Mata/Rio) fica intacto como
   modo clássico; a campanha reusa mapa de nós, missões, eventos, relíquias,
   comerciante e descanso, trocando bioma, inimigos e chefe. */
var ARCH_DEFS = {
  chaser:   { hp: 44,  speed: 168, dmg: 10, r: 14, atkRange: 40,  windup: 0.38, cd: 1.05, cost: 2, coins: 2 },
  charger:  { hp: 74,  speed: 130, dmg: 13, r: 16, atkRange: 64,  windup: 0.58, cd: 1.7,  cost: 3, coins: 3 },
  shooter:  { hp: 42,  speed: 144, dmg: 11, r: 14, atkRange: 335, windup: 0.68, cd: 2.15, cost: 3, coins: 3 },
  flyer:    { hp: 36,  speed: 188, dmg: 9,  r: 13, atkRange: 66,  windup: 0.55, cd: 1.8,  cost: 2, coins: 2 },
  exploder: { hp: 40,  speed: 160, dmg: 17, r: 14, atkRange: 62,  windup: 0.8,  cd: 9.9,  cost: 3, coins: 3 },
  tank:     { hp: 158, speed: 80,  dmg: 17, r: 22, atkRange: 56,  windup: 0.72, cd: 1.8,  cost: 5, coins: 5, armor: 0.8 },
  summoner: { hp: 70,  speed: 118, dmg: 9,  r: 15, atkRange: 46,  windup: 0.9,  cd: 5.5,  cost: 4, coins: 4 },
  burrower: { hp: 60,  speed: 152, dmg: 12, r: 15, atkRange: 48,  windup: 0.5,  cd: 1.6,  cost: 3, coins: 3 }
};
/* [nome, arquétipo, forma, traço] — traços: trail (rastro), armor,
   aura (fortalece vizinhos), blink (teleporte curto), fast, heavy */
var CAMPAIGN_MAPS = [
 { name:"Zona Militar Abandonada", short:"Zona Militar", boss:"General Ferrugem", bossArch:"slam", bossShape:"biped",
   mech:"shelling", mechName:"Depósitos explosivos e bombardeio",
   mechDesc:"Depósitos e barris explodem em cadeia — e a artilharia marca círculos no chão. Cobertura destrutível protege do tiro, mas some.",
   ground:"#6b6a58", ground2:"#5d5c4c", accent:"#8a8f6a", prop:"#4c4f3d", prop2:"#6e7257", glow:"#ffb37a",
   propType:"struct", propType2:"depot", tod:"entardecer",
   enemies:[["Soldado Sucateado","shooter","biped",""],["Drone Sentinela","flyer","machine",""],["Cão de Combate","chaser","quad","fast"]] },
 { name:"Deserto Extraterrestre", short:"Deserto Alienígena", boss:"Devorador de Dunas", bossArch:"burrower", bossShape:"serpent",
   mech:"sandstorm", mechName:"Tempestades de areia",
   mechDesc:"Rajadas empurram todo mundo e fecham a visão; cristais de sílica explodem. O chão cede onde o Devorador passa.",
   ground:"#c9a86a", ground2:"#bb9957", accent:"#e8d44d", prop:"#8a6a3d", prop2:"#a97e4c", glow:"#7dd8ff",
   propType:"rock", propType2:"crystal", tod:"dia",
   enemies:[["Rastejante de Sílica","chaser","serpent",""],["Vespa Cósmica","flyer","flyer","fast"],["Escavador de Plasma","burrower","machine",""]] },
 { name:"Metrópole Infectada", short:"Metrópole", boss:"Síndico do Apocalipse", bossArch:"summoner", bossShape:"biped",
   mech:"collapse", mechName:"Desabamentos",
   mechDesc:"Partes dos prédios desabam em círculos telegrafados: escombros bloqueiam, machucam quem pisa e derrubam cobertura.",
   ground:"#5a5a5e", ground2:"#4e4e54", accent:"#7dd87d", prop:"#3d3d44", prop2:"#5c5c66", glow:"#a8ff7a",
   propType:"struct", propType2:"pillar", tod:"noite",
   enemies:[["Infectado de Concreto","chaser","biped","armor"],["Carrasco Urbano","charger","biped",""],["Parasita de Asfalto","exploder","blob",""]] },
 { name:"Floresta Bioluminescente", short:"Floresta Luminosa", boss:"Mãe das Raízes", bossArch:"summoner", bossShape:"plant",
   mech:"roots", mechName:"Raízes vivas",
   mechDesc:"Raízes rompem o solo perto de você e fecham passagens — corte para abrir caminho. A vegetação brilha e reage.",
   ground:"#1f4034", ground2:"#1a362c", accent:"#57ffd8", prop:"#2e5a44", prop2:"#3d7a5c", glow:"#b8ffe0",
   propType:"root", propType2:"tree", tod:"noite",
   enemies:[["Esporo Saltador","exploder","blob",""],["Aranha-Lanterna","chaser","crab",""],["Cipó Caçador","shooter","plant",""]] },
 { name:"Minas do Núcleo", short:"Minas do Núcleo", boss:"Colosso das Profundezas", bossArch:"slam", bossShape:"biped",
   mech:"quake", mechName:"Desmoronamentos e cristais",
   mechDesc:"Tremores derrubam teto em círculos marcados; veios de cristal explodem em energia. Passagens abrem e soterram.",
   ground:"#4a3d33", ground2:"#3f342b", accent:"#7dd8ff", prop:"#5c4a3a", prop2:"#75604c", glow:"#b388ff",
   propType:"pillar", propType2:"crystal", tod:"noite",
   enemies:[["Broca Carnívora","burrower","machine",""],["Escorpião de Cristal","charger","crab","armor"],["Larva Sísmica","exploder","serpent",""]] },
 { name:"Cordilheira Glacial", short:"Cordilheira Glacial", boss:"Leviatã Congelado", bossArch:"charger", bossShape:"serpent",
   mech:"avalanche", mechName:"Gelo escorregadio e avalanches",
   mechDesc:"Poças de gelo fazem deslizar e avalanches descem em faixas telegrafadas. Blocos de gelo quebram e mudam a rota.",
   ground:"#cfe4ee", ground2:"#bcd6e6", accent:"#57c7e8", prop:"#8fb8cc", prop2:"#a8ccdd", glow:"#e8fbff",
   propType:"iceblock", propType2:"rock", tod:"dia",
   enemies:[["Lobo de Geada","chaser","quad","fast"],["Arpoador Glacial","shooter","biped",""],["Escultor de Gelo","tank","biped","armor"]] },
 { name:"Vale Vulcânico", short:"Vale Vulcânico", boss:"Rei da Caldeira", bossArch:"slam", bossShape:"biped",
   mech:"lava", mechName:"Erupções e lava",
   mechDesc:"Erupções telegrafadas abrem poças de lava permanentes no nó. O Rei rompe o solo e redesenha as zonas seguras.",
   ground:"#4a2c22", ground2:"#3f261d", accent:"#ff8a3d", prop:"#5c3a2c", prop2:"#75604c", glow:"#ffd166",
   propType:"rock", propType2:"crystal", tod:"entardecer",
   enemies:[["Salamandra Magmática","chaser","serpent","trail"],["Besouro de Cinzas","flyer","flyer",""],["Golem de Obsidiana","tank","biped","armor"]] },
 { name:"Abismo Oceânico", short:"Abismo Oceânico", boss:"Kraken de Ferro", bossArch:"slam", bossShape:"crab",
   mech:"current", mechName:"Correntes e inundação",
   mechDesc:"Correntes empurram em faixas do mapa e surtos de inundação varrem a arena. Estruturas rompem e viram destroço.",
   ground:"#1d3a4d", ground2:"#18303f", accent:"#57c7b8", prop:"#2c4a5c", prop2:"#3d6075", glow:"#7dd8ff",
   propType:"struct", propType2:"machine", tod:"noite",
   enemies:[["Enguia de Pressão","shooter","serpent",""],["Caranguejo Abissal","tank","crab",""],["Medusa Predadora","flyer","blob",""]] },
 { name:"Necrópole dos Antigos", short:"Necrópole", boss:"Faraó de Mil Faces", bossArch:"summoner", bossShape:"biped",
   mech:"traps", mechName:"Armadilhas e colunas",
   mechDesc:"Armadilhas antigas disparam em círculos marcados; colunas caem, bloqueiam corredores e abrem câmaras.",
   ground:"#c9b183", ground2:"#b89f6f", accent:"#e8a13a", prop:"#8a744d", prop2:"#a98d5c", glow:"#ffd166",
   propType:"pillar", propType2:"struct", tod:"entardecer",
   enemies:[["Guardião de Areia","tank","biped",""],["Escaravelho Fúnebre","chaser","crab","fast"],["Sacerdote de Pedra","shooter","biped","aura"]] },
 { name:"Pântano Tóxico", short:"Pântano Tóxico", boss:"Hidra do Lodo", bossArch:"shooter", bossShape:"serpent",
   mech:"gas", mechName:"Gás e poças ácidas",
   mechDesc:"Poças ácidas queimam quem pisa e nuvens de gás derivam pela arena. A Hidra abre poças novas a cada fase.",
   ground:"#3d4a2c", ground2:"#333f24", accent:"#a8e83d", prop:"#4c5c38", prop2:"#5f7347", glow:"#d8ff7a",
   propType:"root", propType2:"barrel", tod:"entardecer",
   enemies:[["Sanguessuga Ácida","chaser","serpent","trail"],["Sapo Bombardeiro","exploder","blob",""],["Mosquito de Névoa","flyer","flyer","fast"]] },
 { name:"Arquipélago Suspenso", short:"Arquipélago Suspenso", boss:"Titã das Nuvens", bossArch:"flyer", bossShape:"biped",
   mech:"wind", mechName:"Rajadas e quedas",
   mechDesc:"Rajadas empurram para as bordas e zonas de queda telegrafadas jogam você longe. Pontes e pilares quebram.",
   ground:"#a8c8d8", ground2:"#96b8cc", accent:"#ffffff", prop:"#7a9ab0", prop2:"#93b3c6", glow:"#ffd166",
   propType:"pillar", propType2:"struct", tod:"dia",
   enemies:[["Falcão Tempestuoso","flyer","flyer","fast"],["Manta Celeste","flyer","blob","armor"],["Arqueiro Nimbus","shooter","biped",""]] },
 { name:"Fábrica Autônoma", short:"Fábrica Autônoma", boss:"Núcleo Fabricador", bossArch:"summoner", bossShape:"machine",
   mech:"conveyor", mechName:"Esteiras e prensas",
   mechDesc:"Esteiras arrastam quem pisa e prensas descem em retângulos telegrafados. Máquinas danificadas param de vez.",
   ground:"#5c5c66", ground2:"#4e4e58", accent:"#ffb37a", prop:"#3d3d44", prop2:"#5c5c66", glow:"#ff8a3d",
   propType:"machine", propType2:"struct", tod:"noite",
   enemies:[["Fundidor Autômato","shooter","machine","trail"],["Aranha Rebocadora","chaser","machine",""],["Prensa Móvel","charger","machine","heavy"]] },
 { name:"Dimensão Fragmentada", short:"Dimensão Fragmentada", boss:"Arquiteto do Vazio", bossArch:"blink", bossShape:"ghost",
   mech:"portal", mechName:"Portais que reposicionam",
   mechDesc:"Dois portais ligam lados opostos da arena: pisar num sai no outro — vale para você e para os bichos.",
   ground:"#2c2438", ground2:"#241d30", accent:"#b388ff", prop:"#3d3352", prop2:"#52466b", glow:"#7dd8ff",
   propType:"crystal", propType2:"pillar", tod:"noite",
   enemies:[["Duplicador Espectral","summoner","ghost",""],["Rasgador Temporal","charger","ghost","blink"],["Eco Predador","chaser","ghost","blink"]] },
 { name:"Vale dos Colossos", short:"Vale dos Colossos", boss:"Brontossauro Ancestral", bossArch:"charger", bossShape:"dino",
   mech:"rockroll", mechName:"Rochas rolando",
   mechDesc:"Rochas descem a encosta atravessando a arena: derrubam cobertura e quem estiver no caminho.",
   ground:"#6b7a44", ground2:"#5c6b3a", accent:"#e8c87a", prop:"#4c5c33", prop2:"#617547", glow:"#ffd166",
   propType:"tree", propType2:"rock", tod:"dia",
   enemies:[["Raptor de Espinhos","chaser","dino","fast"],["Triceronte de Guerra","charger","dino","armor"],["Pterossauro Caçador","flyer","dino",""]] },
 { name:"Fortaleza do Fim", short:"Fortaleza do Fim", boss:"Entidade Primordial", bossArch:"blink", bossShape:"ghost",
   mech:"shrink", mechName:"A arena desaparece",
   mechDesc:"O anel seguro encolhe com o tempo e com as fases da Entidade. A arena termina transformada pelo confronto.",
   ground:"#38242c", ground2:"#2e1d24", accent:"#ff3b2f", prop:"#4d3038", prop2:"#613d47", glow:"#ff8a7a",
   propType:"pillar", propType2:"struct", tod:"noite",
   enemies:[["Ceifador Rubro","charger","biped",""],["Arauto do Colapso","summoner","biped","aura"],["Sentinela do Fim","tank","machine","armor"]] }
];
function campaignMap(idx) { return CAMPAIGN_MAPS[idx - 1] || null; }
function campaignMapByBiome(biome) { return biome >= 11 ? campaignMap(biome - 10) : null; }
function campaignEnemyId(mapIdx, slot) { return "camp" + mapIdx + "_e" + slot; }
function campaignBossKind(mapIdx) { return "camp" + mapIdx; }
/* registro orientado a dados: inimigos, chefes e capítulos 3–17 */
CAMPAIGN_MAPS.forEach(function (m, i) {
  var idx = i + 1;
  m.idx = idx;
  m.enemyIds = m.enemies.map(function (en, slot) {
    var id = campaignEnemyId(idx, slot);
    var arch = ARCH_DEFS[en[1]];
    var def = { name: en[0], arch: en[1], shape: en[2], trait: en[3] || "",
      mapIdx: idx, cost: arch.cost, hp: arch.hp, speed: arch.speed,
      dmg: arch.dmg, r: arch.r, atkRange: arch.atkRange,
      windup: arch.windup, cd: arch.cd, coins: arch.coins,
      colors: [m.prop2, m.prop, m.accent, m.glow] };
    if (arch.armor || en[3] === "armor") def.armor = arch.armor || 0.82;
    if (en[3] === "fast") { def.speed = Math.round(def.speed * 1.16); def.hp = Math.round(def.hp * 0.9); }
    if (en[3] === "heavy") { def.hp = Math.round(def.hp * 1.35); def.r += 3; def.speed = Math.round(def.speed * 0.9); }
    ENEMIES[id] = def;
    return id;
  });
  BOSSES[campaignBossKind(idx)] = {
    id: campaignBossKind(idx), name: m.boss,
    role: "chefe do mapa " + idx + " da campanha",
    hp: 700 + idx * 115, speed: m.bossArch === "flyer" ? 175 : m.bossArch === "charger" ? 118 : 96,
    dmg: Math.round(17 + idx * 0.8), chargeDmg: Math.round(21 + idx * 0.8),
    r: m.bossShape === "dino" ? 48 : 38, atkRange: 84, windup: 0.66,
    cd: 1.5, reward: 55 + idx * 6, campaign: idx, arch: m.bossArch,
    shape: m.bossShape, colors: [m.prop2, m.prop, m.accent, m.glow]
  };
  var weights = {};
  weights[m.enemyIds[0]] = 40; weights[m.enemyIds[1]] = 32; weights[m.enemyIds[2]] = 28;
  /* mapas 1–2 ocupam os lugares dos capítulos placeholder antigos
     (Cidadezinha/Supercélula em dados), sem duplicar id de capítulo */
  var chapterEntry = {
    id: idx + 2, name: m.name, short: m.short, playable: true,
    biome: idx + 10, boss: campaignBossKind(idx), miniBoss: "elite",
    campaign: idx,
    budgetMult: 1 + (idx - 1) * 0.09,
    enemyHpMult: 1 + (idx - 1) * 0.13,
    enemyDmgMult: 1 + (idx - 1) * 0.045,
    weights: weights
  };
  if (idx <= 2) CHAPTERS[idx + 1] = chapterEntry;
  else CHAPTERS.push(chapterEntry);
});
/* missão de destruir estruturas (geradores) entra no catálogo de missões */
MISSION_DEFS.destroy = { kind: "destroy", title: "Derrube as estruturas",
  waves: [7, 8], reward: 20, relic: true, structures: 3 };
NODE_TYPES.destroy = { icon: "✸", ico: "explosao", label: "Destruir" };

/* =====================================================================
   ECOSSISTEMA DE INIMIGOS E CHEFES (Etapas 2–10 da spec de 2026-12-14)
   Ficha centralizada, habilidades em dados, IA coordenada, 75 arquétipos
   novos (2 comuns + 2 elites + 1 mini-chefe por mapa = 135 no total),
   supremas exclusivas dos 15 chefes, recompensas e HUD por categoria.
   Preserva: ids, números e comportamentos existentes (Etapa 2 é espelho;
   números novos só nos arquétipos novos e nas supremas). Balanceamento
   centralizado em ECO_BALANCE — nenhum valor novo espalhado fora daqui.
   ===================================================================== */
var ECO_BALANCE = {
  playerHpRef: 130, /* Peão; referência das faixas da spec */
  bands: { /* [hpMinX, hpMaxX, dmgMinPct, dmgMaxPct] relativos ao jogador */
    comum: [0.5, 1.2, 8, 15], especializado: [1, 2, 10, 18],
    elite: [2.5, 4, 15, 25], miniboss: [8, 15, 20, 30],
    chefe: [20, 35, 20, 35], lendario: [35, 60, 25, 40] },
  weakMult: 1.35, resistMult: 0.65, /* fraqueza/resistência elementais */
  frontalBlockMult: 0.25,           /* escudo frontal (shieldbearer) */
  weakPointMult: 1.5,               /* núcleo exposto em recuperação */
  attackTokens: 3,                  /* preparos simultâneos de comuns */
  farAiDist: 950, farAiStep: 0.12,  /* IA por distância (performance) */
  eliteHp: 340, eliteHpPerMap: 0.035, eliteDmg: 20, eliteDmgPerMap: 0.02,
  minibossHp: 1080, minibossHpPerMap: 0.045, minibossDmg: 26,
  minibossDmgPerMap: 0.02,
  supremeDmgCapPct: 0.32, /* suprema nunca passa de 32% da vida máxima */
  rewards: {
    elite:    { coins: 14, dust: 1, heal: 18 },
    miniboss: { coins: 30, dust: 2, heal: 26 },
    comum:    { coins: 0, dust: 0, heal: 0 } }
};
var ECO_ELEMENTS = {
  fisico: "Físico", fogo: "Fogo", vento: "Vento", ferro: "Ferro",
  poeira: "Poeira", benzimento: "Benzimento", gelo: "Gelo",
  veneno: "Veneno", eletrico: "Elétrico", espectral: "Espectral",
  terra: "Terra", agua: "Água"
};
/* ---- Etapa 3: catálogo de habilidades em dados ----
   Cada habilidade declara nome, tipo, animação/VFX/som por chave, dano
   (multiplicador do dano da ficha), alcance, área, carga (preparo
   telegrafado), recarga, duração, condição de uso e se é interrompível.
   Nenhuma é infinita: recarga obrigatória e teto de entidades valem. */
var ECO_ABILITIES = {
  comboDash:  { name: "Combo de avanço", kind: "ofensiva", anim: "dash", vfx: "poeira", sound: 220,
    dmgMult: 0.9, range: 300, area: 46, prep: 0.55, cd: 6.5, dur: 0.7, cond: "dist>110&&dist<340", interruptible: true },
  slamRing:   { name: "Pancada em anel", kind: "ofensiva", anim: "slam", vfx: "anel", sound: 90,
    dmgMult: 1.15, range: 150, area: 128, prep: 0.8, cd: 7.5, dur: 0.4, cond: "dist<190", interruptible: true },
  fanShot:    { name: "Leque de projéteis", kind: "ofensiva", anim: "tiro", vfx: "plasma", sound: 520,
    dmgMult: 0.75, range: 460, area: 0, prep: 0.7, cd: 6.0, dur: 0.3, cond: "dist>140&&dist<480", interruptible: true },
  zoneRain:   { name: "Chuva de zonas", kind: "ofensiva", anim: "invoca", vfx: "circulos", sound: 140,
    dmgMult: 1.0, range: 560, area: 92, prep: 1.0, cd: 9.0, dur: 1.2, cond: "dist<580", interruptible: true },
  breathZone: { name: "Baforada em cone", kind: "ofensiva", anim: "sopro", vfx: "cone", sound: 180,
    dmgMult: 1.0, range: 240, area: 110, prep: 0.85, cd: 8.0, dur: 0.8, cond: "dist<270", interruptible: true },
  leapSlam:   { name: "Salto esmagador", kind: "ofensiva", anim: "salto", vfx: "circulo", sound: 110,
    dmgMult: 1.1, range: 420, area: 104, prep: 0.75, cd: 7.0, dur: 0.6, cond: "dist>150&&dist<460", interruptible: false },
  snipePierce:{ name: "Tiro perfurante", kind: "ofensiva", anim: "mira", vfx: "linha", sound: 760,
    dmgMult: 1.2, range: 640, area: 26, prep: 1.05, cd: 8.5, dur: 0.25, cond: "dist>220&&dist<660", interruptible: true },
  summonPack: { name: "Chamar a matilha", kind: "controle", anim: "invoca", vfx: "anel", sound: 160,
    dmgMult: 0, range: 0, area: 130, prep: 0.9, cd: 14, dur: 0.5, cond: "alive<34", interruptible: true },
  trapField:  { name: "Campo de armadilhas", kind: "controle", anim: "planta", vfx: "zonas", sound: 300,
    dmgMult: 0.55, range: 380, area: 56, prep: 0.8, cd: 10, dur: 6, cond: "dist<420", interruptible: true },
  pullVortex: { name: "Redemoinho puxador", kind: "controle", anim: "giro", vfx: "vortice", sound: 130,
    dmgMult: 0.7, range: 330, area: 190, prep: 0.9, cd: 10, dur: 0.9, cond: "dist>120&&dist<380", interruptible: true },
  novaKnock:  { name: "Nova de repulsão", kind: "controle", anim: "explosao", vfx: "anel", sound: 100,
    dmgMult: 0.8, range: 170, area: 160, prep: 0.7, cd: 8.0, dur: 0.4, cond: "dist<200", interruptible: true },
  cursePull:  { name: "Maldição do arrasto", kind: "controle", anim: "invoca", vfx: "espectral", sound: 240,
    dmgMult: 0.6, range: 420, area: 0, prep: 0.8, cd: 9.5, dur: 0.6, cond: "dist>130&&dist<450", interruptible: true },
  shieldWall: { name: "Muralha viva", kind: "defensiva", anim: "escudo", vfx: "arco", sound: 340,
    dmgMult: 0, range: 0, area: 0, prep: 0.45, cd: 11, dur: 3.2, cond: "hp<0.75", interruptible: false },
  mendAllies: { name: "Cura dos aliados", kind: "defensiva", anim: "cura", vfx: "brilho", sound: 620,
    dmgMult: 0, range: 340, area: 340, prep: 0.8, cd: 9.0, dur: 0.5, cond: "allyHurt", interruptible: true },
  regenPulse: { name: "Pulso regenerador", kind: "defensiva", anim: "cura", vfx: "brilho", sound: 540,
    dmgMult: 0, range: 0, area: 0, prep: 0.7, cd: 13, dur: 0.5, cond: "hp<0.6", interruptible: true },
  enrageRoar: { name: "Rugido de fúria", kind: "defensiva", anim: "rugido", vfx: "anel", sound: 85,
    dmgMult: 0, range: 260, area: 260, prep: 0.7, cd: 15, dur: 4, cond: "hp<0.55", interruptible: false },
  blinkStrike:{ name: "Golpe de fenda", kind: "ofensiva", anim: "teleporte", vfx: "fenda", sound: 880,
    dmgMult: 1.0, range: 520, area: 52, prep: 0.65, cd: 7.5, dur: 0.4, cond: "dist>170&&dist<560", interruptible: true },
  thornSkin:  { name: "Pele de espinhos", kind: "defensiva", anim: "escudo", vfx: "espinhos", sound: 400,
    dmgMult: 0.35, range: 0, area: 0, prep: 0.4, cd: 12, dur: 4, cond: "hp<0.8", interruptible: false },
  phaseVeil:  { name: "Véu de fase", kind: "defensiva", anim: "teleporte", vfx: "fenda", sound: 700,
    dmgMult: 0, range: 0, area: 0, prep: 0.35, cd: 10, dur: 1.6, cond: "hp<0.7", interruptible: false },
  swarmCall:  { name: "Enxame chamado", kind: "controle", anim: "invoca", vfx: "enxame", sound: 980,
    dmgMult: 0, range: 0, area: 120, prep: 0.8, cd: 13, dur: 0.5, cond: "alive<32", interruptible: true }
};
/* ---- Etapa 5 (base): 10 comportamentos novos além dos 8 atuais ----
   Números-base comparáveis aos arquétipos existentes (ritmo de horda). */
var ECO_ARCH_DEFS = {
  stalker:      { hp: 58, speed: 176, dmg: 12, r: 14, atkRange: 44, windup: 0.42, cd: 1.25, cost: 3, coins: 3 },
  spitter:      { hp: 52, speed: 138, dmg: 11, r: 14, atkRange: 330, windup: 0.72, cd: 2.3, cost: 3, coins: 3 },
  shieldbearer: { hp: 118, speed: 92, dmg: 13, r: 18, atkRange: 52, windup: 0.6, cd: 1.7, cost: 4, coins: 4, armor: 0.85 },
  mender:       { hp: 56, speed: 142, dmg: 8, r: 14, atkRange: 300, windup: 0.8, cd: 3.4, cost: 4, coins: 4 },
  trapper:      { hp: 54, speed: 146, dmg: 10, r: 14, atkRange: 300, windup: 0.7, cd: 2.6, cost: 3, coins: 3 },
  duelist:      { hp: 72, speed: 168, dmg: 13, r: 14, atkRange: 50, windup: 0.4, cd: 1.15, cost: 4, coins: 4 },
  sniper:       { hp: 48, speed: 128, dmg: 15, r: 13, atkRange: 560, windup: 1.0, cd: 3.0, cost: 4, coins: 4 },
  swarmer:      { hp: 34, speed: 198, dmg: 8, r: 11, atkRange: 36, windup: 0.3, cd: 0.9, cost: 2, coins: 2 },
  caster:       { hp: 60, speed: 124, dmg: 12, r: 14, atkRange: 360, windup: 0.85, cd: 2.7, cost: 4, coins: 4 },
  leaper:       { hp: 66, speed: 150, dmg: 13, r: 15, atkRange: 300, windup: 0.65, cd: 2.0, cost: 3, coins: 3 }
};
Object.keys(ECO_ARCH_DEFS).forEach(function (k) { ARCH_DEFS[k] = ECO_ARCH_DEFS[k]; });

/* ---- Etapa 5: conteúdo novo por mapa (original, exclusivo do bioma) ----
   [nome, comportamento, forma, traço/habilidade]. Elites e mini-chefe
   carregam 2 habilidades do catálogo; comuns especializados, 1. */
var ECO_MAP_CONTENT = [
 { el: "ferro", weak: "poeira", resist: "ferro",
   commons: [["Sentinela de Trincheira", "shieldbearer", "biped", ""],
             ["Farejador de Minas", "trapper", "quad", "ambush"]],
   elites: [["Capitão Sucata", "duelist", "biped", "comboDash", "shieldWall"],
            ["Artilheiro Cego", "sniper", "machine", "snipePierce", "zoneRain"]],
   mini: ["Sargento Ferrão", "o que nunca desmobilizou", "shieldbearer", "biped", "slamRing", "summonPack"] },
 { el: "espectral", weak: "benzimento", resist: "poeira",
   commons: [["Mergulhador de Areia", "leaper", "serpent", "ambush"],
             ["Cuspidora de Sílica", "spitter", "crab", ""]],
   elites: [["Caçadora de Miragem", "stalker", "ghost", "blinkStrike", "comboDash"],
            ["Tecelão de Dunas", "caster", "serpent", "pullVortex", "trapField"]],
   mini: ["Vigia do Oásis Morto", "guardião da água que não existe", "caster", "ghost", "zoneRain", "summonPack"] },
 { el: "veneno", weak: "fogo", resist: "poeira",
   commons: [["Catador de Febre", "swarmer", "biped", "fast"],
             ["Enfermeira do Breu", "mender", "biped", ""]],
   elites: [["Cobrador de Almas", "duelist", "biped", "comboDash", "novaKnock"],
            ["Porteiro da Peste", "shieldbearer", "biped", "shieldWall", "slamRing"]],
   mini: ["Zelador do Prédio 13", "ele ainda faz a ronda", "charger", "biped", "slamRing", "enrageRoar"] },
 { el: "veneno", weak: "fogo", resist: "vento",
   commons: [["Saltador de Vagalume", "leaper", "crab", ""],
             ["Cantora de Esporos", "caster", "plant", "aura"]],
   elites: [["Caçadora de Orvalho", "stalker", "crab", "comboDash", "phaseVeil"],
            ["Raiz-Mãe Menor", "mender", "plant", "mendAllies", "trapField"]],
   mini: ["Guardião do Círculo Verde", "a floresta emprestou os braços", "tank", "plant", "trapField", "regenPulse"] },
 { el: "terra", weak: "vento", resist: "ferro",
   commons: [["Rastejante de Trilho", "swarmer", "machine", ""],
             ["Dinamitador Surdo", "trapper", "biped", ""]],
   elites: [["Capataz de Cristal", "duelist", "biped", "slamRing", "thornSkin"],
            ["Vigia do Poço", "sniper", "machine", "snipePierce", "fanShot"]],
   mini: ["Engenheiro Soterrado", "ele ouve a montanha respirar", "burrower", "machine", "leapSlam", "zoneRain"] },
 { el: "gelo", weak: "fogo", resist: "vento",
   commons: [["Patinador de Gelo Negro", "stalker", "biped", "fast"],
             ["Cuspidora de Granizo", "spitter", "serpent", ""]],
   elites: [["Duelista da Nevasca", "duelist", "biped", "comboDash", "phaseVeil"],
            ["Muralha de Gelo Vivo", "shieldbearer", "biped", "shieldWall", "novaKnock"]],
   mini: ["Pastor de Avalanches", "ele chama a neve pelo nome", "caster", "biped", "zoneRain", "pullVortex"] },
 { el: "fogo", weak: "vento", resist: "fogo",
   commons: [["Corredor de Brasa", "swarmer", "quad", "trail"],
             ["Arremessador de Escória", "spitter", "biped", ""]],
   elites: [["Forjador de Cinzas", "caster", "biped", "breathZone", "zoneRain"],
            ["Saltador de Lava", "leaper", "crab", "leapSlam", "enrageRoar"]],
   mini: ["Soprador da Caldeira", "o fole que nunca esfria", "tank", "biped", "breathZone", "slamRing"] },
 { el: "agua", weak: "ferro", resist: "fogo",
   commons: [["Ladrão de Pressão", "stalker", "crab", "ambush"],
             ["Semeadora de Ouriços", "trapper", "blob", ""]],
   elites: [["Arpoadora do Abismo", "sniper", "biped", "snipePierce", "fanShot"],
            ["Carapaça Viva", "shieldbearer", "crab", "shieldWall", "thornSkin"]],
   mini: ["Faroleiro Afogado", "a luz dele atrai para o fundo", "caster", "ghost", "pullVortex", "zoneRain"] },
 { el: "terra", weak: "benzimento", resist: "poeira",
   commons: [["Ladrão de Túmulos", "stalker", "biped", "ambush"],
             ["Chorona de Areia", "caster", "ghost", ""]],
   elites: [["Escriba da Morte", "caster", "biped", "cursePull", "zoneRain"],
            ["Guarda do Sarcófago", "shieldbearer", "biped", "shieldWall", "slamRing"]],
   mini: ["Chaveiro dos Mortos", "todas as portas são dele", "duelist", "ghost", "blinkStrike", "summonPack"] },
 { el: "veneno", weak: "fogo", resist: "poeira",
   commons: [["Saltador de Lodo", "leaper", "blob", ""],
             ["Curandeira Podre", "mender", "plant", ""]],
   elites: [["Caçador de Névoa", "stalker", "serpent", "comboDash", "phaseVeil"],
            ["Semeador de Bolhas", "trapper", "blob", "trapField", "zoneRain"]],
   mini: ["Barqueiro do Brejo", "a travessia custa uma vida", "spitter", "biped", "breathZone", "summonPack"] },
 { el: "vento", weak: "poeira", resist: "vento",
   commons: [["Mergulhador de Corrente", "leaper", "flyer", "fast"],
             ["Tecelã de Rajadas", "caster", "flyer", ""]],
   elites: [["Duelista do Penhasco", "duelist", "biped", "comboDash", "novaKnock"],
            ["Olho da Tempestade", "sniper", "flyer", "snipePierce", "fanShot"]],
   mini: ["Âncora Viva", "ele segura as ilhas no lugar", "tank", "machine", "pullVortex", "slamRing"] },
 { el: "eletrico", weak: "poeira", resist: "ferro",
   commons: [["Soldador Ambulante", "spitter", "machine", "trail"],
             ["Catador de Sucata Viva", "swarmer", "machine", "fast"]],
   elites: [["Inspetor de Qualidade", "duelist", "machine", "comboDash", "shieldWall"],
            ["Guindaste Caçador", "leaper", "machine", "leapSlam", "trapField"]],
   mini: ["Gerente da Linha 7", "a produção não pode parar", "summoner", "machine", "summonPack", "zoneRain"] },
 { el: "espectral", weak: "benzimento", resist: "vento",
   commons: [["Eco Faminto", "swarmer", "ghost", "blink"],
             ["Costureira de Fendas", "mender", "ghost", ""]],
   elites: [["Duplo Perfeito", "duelist", "ghost", "blinkStrike", "phaseVeil"],
            ["Cartógrafo do Nada", "caster", "ghost", "cursePull", "trapField"]],
   mini: ["Porteiro da Fenda", "ele decide quem atravessa", "stalker", "ghost", "blinkStrike", "novaKnock"] },
 { el: "terra", weak: "ferro", resist: "poeira",
   commons: [["Escavador de Ossos", "trapper", "dino", "ambush"],
             ["Corredor de Crista", "swarmer", "dino", "fast"]],
   elites: [["Tirano Jovem", "charger", "dino", "comboDash", "enrageRoar"],
            ["Guardião de Ninho", "shieldbearer", "dino", "shieldWall", "slamRing"]],
   mini: ["Matriarca de Pedra", "os filhotes dela são montanhas", "tank", "dino", "slamRing", "summonPack"] },
 { el: "fogo", weak: "benzimento", resist: "fogo",
   commons: [["Arauto Menor", "caster", "biped", "aura"],
             ["Cão do Portão", "stalker", "quad", "ambush"]],
   elites: [["Executor Rubro", "duelist", "biped", "comboDash", "blinkStrike"],
            ["Sentinela da Última Muralha", "shieldbearer", "machine", "shieldWall", "zoneRain"]],
   mini: ["Chanceler do Fim", "ele assina o seu nome no livro", "caster", "biped", "cursePull", "summonPack"] }
];
/* Chefes: título, limiares de fase próprios (não 66/33 igual) e suprema
   exclusiva (preparação → execução → recuperação vulnerável). */
var ECO_BOSS_IDENTITY = [
 { title: "o general que a guerra esqueceu", phases: [0.72, 0.38],
   supreme: { name: "Bombardeio de Saturação", kind: "rain", count: 7, radius: 104, dmgMult: 1.15, prep: 1.15, recover: 1.7 } },
 { title: "a boca sob a areia", phases: [0.68, 0.34],
   supreme: { name: "Boca da Duna", kind: "pullRing", count: 6, radius: 112, dmgMult: 1.1, prep: 1.1, recover: 1.8 } },
 { title: "ele cobra o condomínio em vidas", phases: [0.7, 0.36],
   supreme: { name: "Desabamento Total", kind: "rain", count: 8, radius: 118, dmgMult: 1.15, prep: 1.2, recover: 1.7 } },
 { title: "a floresta inteira é o corpo dela", phases: [0.66, 0.3],
   supreme: { name: "Floresta que Anda", kind: "rootSummon", count: 6, radius: 96, dmgMult: 1.0, prep: 1.15, recover: 1.9 } },
 { title: "o coração que bate na montanha", phases: [0.74, 0.4],
   supreme: { name: "Coração Sísmico", kind: "rings", count: 3, radius: 150, dmgMult: 1.1, prep: 1.1, recover: 1.8 } },
 { title: "o inverno com dentes", phases: [0.69, 0.33],
   supreme: { name: "Avalanche Viva", kind: "chargeChain", count: 3, radius: 110, dmgMult: 1.2, prep: 1.0, recover: 1.7 } },
 { title: "coroado em lava", phases: [0.71, 0.35],
   supreme: { name: "Erupção da Coroa", kind: "rain", count: 8, radius: 108, dmgMult: 1.15, prep: 1.15, recover: 1.7 } },
 { title: "o mar aprendeu a forjar", phases: [0.67, 0.32],
   supreme: { name: "Maré de Ferro", kind: "pullRing", count: 7, radius: 108, dmgMult: 1.1, prep: 1.1, recover: 1.8 } },
 { title: "mil rostos, um julgamento", phases: [0.7, 0.37],
   supreme: { name: "Julgamento das Mil Faces", kind: "spiral", count: 26, radius: 0, dmgMult: 0.8, prep: 1.1, recover: 1.8 } },
 { title: "sete bocas, uma fome", phases: [0.65, 0.31],
   supreme: { name: "Sete Bocas de Lodo", kind: "fanWaves", count: 3, radius: 0, dmgMult: 0.95, prep: 1.05, recover: 1.7 } },
 { title: "o céu tem um dono", phases: [0.68, 0.34],
   supreme: { name: "Queda do Céu", kind: "diveZones", count: 5, radius: 116, dmgMult: 1.15, prep: 1.1, recover: 1.9 } },
 { title: "a fábrica que se fabrica", phases: [0.72, 0.38],
   supreme: { name: "Linha de Montagem Final", kind: "summonElite", count: 3, radius: 120, dmgMult: 1.0, prep: 1.2, recover: 1.8 } },
 { title: "ele desenha e apaga mundos", phases: [0.66, 0.3],
   supreme: { name: "Desenho Apagado", kind: "blinkRing", count: 12, radius: 0, dmgMult: 0.85, prep: 1.05, recover: 1.8 } },
 { title: "o passo que move a terra", phases: [0.73, 0.39],
   supreme: { name: "Passo que Move a Terra", kind: "rings", count: 4, radius: 160, dmgMult: 1.1, prep: 1.1, recover: 1.9 } },
 { title: "o fim tem nome e endereço", phases: [0.7, 0.35],
   supreme: { name: "Fim do Anel", kind: "shrinkRing", count: 10, radius: 104, dmgMult: 1.15, prep: 1.25, recover: 2.0 } }
];

/* ---- Registro dos 75 arquétipos novos (ids aditivos; save intacto) ---- */
CAMPAIGN_MAPS.forEach(function (m, i) {
  var idx = i + 1, c = ECO_MAP_CONTENT[i];
  m.element = c.el; m.weak = c.weak; m.resist = c.resist;
  m.commonIds = m.enemyIds.slice();
  c.commons.forEach(function (en, slot) {
    var id = "camp" + idx + "_e" + (3 + slot), arch = ARCH_DEFS[en[1]];
    var def = { name: en[0], arch: en[1], shape: en[2], trait: en[3] || "",
      mapIdx: idx, category: "comum", cost: arch.cost, hp: arch.hp,
      speed: arch.speed, dmg: arch.dmg, r: arch.r, atkRange: arch.atkRange,
      windup: arch.windup, cd: arch.cd, coins: arch.coins,
      colors: [m.prop2, m.prop, m.accent, m.glow] };
    if (arch.armor || en[3] === "armor") def.armor = arch.armor || 0.82;
    if (en[3] === "fast") { def.speed = Math.round(def.speed * 1.16); def.hp = Math.round(def.hp * 0.9); }
    if (en[3] === "heavy") { def.hp = Math.round(def.hp * 1.35); def.r += 3; def.speed = Math.round(def.speed * 0.9); }
    ENEMIES[id] = def;
    m.commonIds.push(id); m.enemyIds.push(id);
  });
  m.eliteIds = c.elites.map(function (en, slot) {
    var id = "camp" + idx + "_x" + slot, arch = ARCH_DEFS[en[1]];
    ENEMIES[id] = { name: en[0], arch: en[1], shape: en[2], trait: "",
      mapIdx: idx, category: "elite", abilities: [en[3], en[4]],
      cost: 10, hp: Math.round(ECO_BALANCE.eliteHp * (1 + ECO_BALANCE.eliteHpPerMap * (idx - 1))),
      speed: Math.round(arch.speed * 0.96),
      dmg: Math.round(ECO_BALANCE.eliteDmg * (1 + ECO_BALANCE.eliteDmgPerMap * (idx - 1))),
      r: arch.r + 7, atkRange: arch.atkRange, windup: arch.windup,
      cd: arch.cd, coins: 10, colors: [m.prop, m.accent, m.glow, "#ffd166"] };
    if (arch.armor) ENEMIES[id].armor = arch.armor;
    return id;
  });
  var mn = c.mini, march = ARCH_DEFS[mn[2]];
  m.minibossId = "camp" + idx + "_m0";
  ENEMIES[m.minibossId] = { name: mn[0], title: mn[1], arch: mn[2], shape: mn[3],
    trait: "", mapIdx: idx, category: "miniboss", abilities: [mn[4], mn[5]],
    cost: 0, hp: Math.round(ECO_BALANCE.minibossHp * (1 + ECO_BALANCE.minibossHpPerMap * (idx - 1))),
    speed: Math.round(march.speed * 0.94),
    dmg: Math.round(ECO_BALANCE.minibossDmg * (1 + ECO_BALANCE.minibossDmgPerMap * (idx - 1))),
    r: march.r + 13, atkRange: march.atkRange + 14, windup: march.windup,
    cd: march.cd, coins: 16, colors: [m.accent, m.prop, m.glow, "#ff8a7a"] };
  if (march.armor) ENEMIES[m.minibossId].armor = Math.min(march.armor, 0.88);
  /* pesos: 5 comuns no encontro normal; elites entram por nó de elite,
     caça, escolta do mini-chefe e orçamento alto (queueForBudget) */
  var ch = CHAPTERS[idx + 1], w = {};
  var baseW = [26, 22, 20, 17, 15];
  m.commonIds.forEach(function (id, s) { w[id] = baseW[s]; });
  ch.weights = w;
  ch.miniBoss = "minibossEco";
  /* identidade do chefe do mapa */
  var bd = BOSSES[campaignBossKind(idx)], ident = ECO_BOSS_IDENTITY[i];
  bd.title = ident.title; bd.phaseAt = ident.phases; bd.supreme = ident.supreme;
  bd.category = "chefe";
});
/* títulos/fases dos chefes do prólogo (identidade, sem mudar números) */
if (BOSSES.carcRei) { BOSSES.carcRei.title = "o céu da praça tem dono";
  BOSSES.carcRei.phaseAt = [0.66, 0.33]; BOSSES.carcRei.category = "chefe"; }
if (BOSSES.boitata) { BOSSES.boitata.title = "a serpente de fogo da mata";
  BOSSES.boitata.phaseAt = [0.66, 0.33]; BOSSES.boitata.category = "chefe"; }
if (BOSSES.touro) { BOSSES.touro.title = "o dono da estrada de terra";
  BOSSES.touro.category = "miniboss"; }

/* ---- Etapa 2: ficha centralizada de TODOS os arquétipos ----
   Espelha os números vivos (HP/dano/velocidade/alcance/moedas idênticos
   aos das tabelas atuais) e declara os campos novos da spec com valores
   neutros onde o jogo ainda não tinha o sistema. */
var ECO_AI_BY_ARCH = {
  chaser: "perseguir", charger: "investir", shooter: "manter-distancia",
  flyer: "orbitar", exploder: "suicida", tank: "avancar", summoner: "invocar",
  burrower: "emboscar", stalker: "cercar", spitter: "manter-distancia",
  shieldbearer: "proteger", mender: "proteger", trapper: "defender-territorio",
  duelist: "duelar", sniper: "manter-distancia", swarmer: "enxame",
  caster: "controlar-zona", leaper: "saltar"
};
var ECO_SPECIALIZED = { shooter: 1, summoner: 1, exploder: 1, spitter: 1,
  mender: 1, trapper: 1, sniper: 1, caster: 1 };
function ecoCategoryOf(id, def) {
  if (def.category) return def.category;
  if (id.indexOf("boss_") === 0) return "chefe";
  if (id === "alien_commander" || id === "zombie_colossus" || id === "mut_bull")
    return "miniboss";
  if (def.arch && ECO_SPECIALIZED[def.arch]) return "especializado";
  if (id === "slinger" || id === "fire" || id === "horn") return "especializado";
  return "comum";
}
function ecoBuildFicha(id, def, isBoss) {
  var cat = isBoss ? (def.category || "chefe") : ecoCategoryOf(id, def);
  var mapIdx = def.mapIdx || def.campaign || 0;
  var m = mapIdx ? campaignMap(mapIdx) : null;
  var el = m ? m.element : (id.indexOf("alien_") === 0 || id === "boss_imperador"
    ? "eletrico" : id.indexOf("zombie_") === 0 || id === "boss_tita" ? "veneno"
    : id === "fire" || id === "boss_touro_alfa" ? "fogo" : "fisico");
  var weak = m ? m.weak : (el === "veneno" ? "fogo" : el === "eletrico" ? "poeira"
    : el === "fogo" ? "vento" : "benzimento");
  var resist = m ? m.resist : (el === "fogo" ? "fogo" : el === "veneno" ? "poeira" : "ferro");
  var armor = def.armor || 1;
  var abilities = def.abilities ? def.abilities.slice()
    : cat === "chefe" && def.supreme ? ["suprema:" + def.supreme.name]
    : def.arch && ECO_SPECIALIZED[def.arch] ? ["habilidade-do-arquetipo"]
    : [];
  return {
    id: id, name: def.name, title: def.title || null, category: cat,
    biome: m ? m.name : (mapIdx ? "mapa " + mapIdx : "prólogo/evento"),
    mapIdx: mapIdx, level: mapIdx ? mapIdx + (cat === "elite" ? 2 : cat === "miniboss" ? 4 : cat === "chefe" ? 6 : 0) : 1,
    stats: {
      hp: def.hp,
      physicalDamage: Math.round(def.dmg * (el === "fisico" ? 1 : 0.65)),
      specialDamage: Math.round(def.dmg * (el === "fisico" ? 0 : 0.35)),
      element: el,
      physicalDefense: Math.round((1 - armor) * 100),
      specialDefense: Math.round((1 - armor) * 70),
      speed: def.speed, attackSpeed: def.windup ? +(1 / (def.windup + (def.cd || 1))).toFixed(2) : 0,
      range: def.atkRange, radius: def.r,
      statusResist: cat === "chefe" ? 0.65 : cat === "miniboss" ? 0.5
        : cat === "elite" ? 0.35 : 0.1,
      accuracy: def.arch === "sniper" ? 0.92 : def.arch === "shooter" ? 0.8 : 0.9,
      critChance: cat === "chefe" ? 0.08 : cat === "miniboss" ? 0.06
        : cat === "elite" ? 0.05 : 0.02,
      critMult: 1.5,
      recovery: def.cd || 1,
      poise: cat === "chefe" ? 999 : cat === "miniboss" ? 220
        : cat === "elite" ? 120 : def.arch === "tank" || def.arch === "shieldbearer" ? 70 : 30
    },
    ai: ECO_AI_BY_ARCH[def.arch] || (cat === "chefe" ? "chefe" : "perseguir"),
    abilities: abilities,
    resistances: [resist], weaknesses: [weak],
    rewards: cat === "elite" ? ECO_BALANCE.rewards.elite
      : cat === "miniboss" ? ECO_BALANCE.rewards.miniboss
      : { coins: def.coins || def.reward || 0, dust: cat === "chefe" ? 10 : 0, heal: 0 }
  };
}
var ENEMY_DEFS = {};
Object.keys(ENEMIES).forEach(function (id) {
  if (id !== "boss") ENEMY_DEFS[id] = ecoBuildFicha(id, ENEMIES[id], false);
});
Object.keys(BOSSES).forEach(function (kind) {
  ENEMY_DEFS["boss:" + kind] = ecoBuildFicha(kind, BOSSES[kind], true);
});
function ecoFicha(e) {
  if (!e) return null;
  if (e.type === "boss") return ENEMY_DEFS["boss:" + e.bossKind] || null;
  return ENEMY_DEFS[e.type] || null;
}
/* contagem provada por assert de tabela: 5+2+1+1 por mapa × 15 = 135 */
function ecoCountCheck() {
  var per = [], total = { comum: 0, elite: 0, miniboss: 0, chefe: 0 };
  CAMPAIGN_MAPS.forEach(function (m) {
    var row = { mapa: m.idx, comuns: m.commonIds.length,
      elites: m.eliteIds.length, miniboss: m.minibossId ? 1 : 0,
      chefe: BOSSES[campaignBossKind(m.idx)] ? 1 : 0 };
    row.total = row.comuns + row.elites + row.miniboss + row.chefe;
    total.comum += row.comuns; total.elite += row.elites;
    total.miniboss += row.miniboss; total.chefe += row.chefe;
    per.push(row);
  });
  total.geral = total.comum + total.elite + total.miniboss + total.chefe;
  return { perMap: per, total: total,
    ok: total.comum === 75 && total.elite === 30 && total.miniboss === 15 &&
        total.chefe === 15 && total.geral === 135 &&
        per.every(function (r) { return r.total === 9; }) };
}
/* tabela interna de balanceamento (Etapa 10): TTK teórico com Facão do
   Peão (~80 DPS de contato perfeito, premissa da auditoria) e dano/golpe
   como % da vida de referência, por categoria e mapa. */
function ecoBalanceTable() {
  var dps = 80, ref = ECO_BALANCE.playerHpRef, rows = [];
  CAMPAIGN_MAPS.forEach(function (m) {
    [["comum", m.commonIds], ["elite", m.eliteIds],
     ["miniboss", [m.minibossId]], ["chefe", [null]]].forEach(function (pair) {
      var cat = pair[0], hps = [], dmgs = [];
      pair[1].forEach(function (id) {
        var def = id ? ENEMIES[id] : BOSSES[campaignBossKind(m.idx)];
        var scale = cat === "comum" ? 1 + (m.idx - 1) * 0.13 : 1;
        hps.push(Math.round(def.hp * scale)); dmgs.push(def.dmg);
      });
      var hpAvg = hps.reduce(function (a, b) { return a + b; }, 0) / hps.length;
      var dmgAvg = dmgs.reduce(function (a, b) { return a + b; }, 0) / dmgs.length;
      rows.push({ mapa: m.idx, categoria: cat, hpMedio: Math.round(hpAvg),
        hpX: +(hpAvg / ref).toFixed(2), ttkSeg: +(hpAvg / dps).toFixed(1),
        danoMedio: Math.round(dmgAvg), danoPct: Math.round(dmgAvg / ref * 100) });
    });
  });
  return rows;
}

