# Animação procedural + mira assistida (método t3ssel8r)

Entrega a partir dos 4 vídeos enviados pelo Jefferson em 13/12/2026.
**Método apenas** — nenhuma arte, código ou texto dos vídeos foi copiado;
os sprites continuam os originais do Fronteira Vermelha, desenhados por
código. **Nenhum número de gameplay mudou**: dano, vida, velocidade,
cooldown, alcance, preços e save são os mesmos de antes (conferido no
diff). O que muda é movimento visual e a escolha de alvo da mira
assistida (sem mudar dano/alcance).

## O que veio de cada vídeo

1. **Crafting a Better Shader for Pixel Art Upscaling** (`d6tp43wZqps`) —
   ampliar pixel art sem borrar nem distorcer. **Adaptação ao Canvas 2D,
   não é shader**: `imageSmoothingEnabled=false` nos sprites/chão,
   `image-rendering: pixelated` no canvas, escala de backing store
   arredondada para inteiro quando couber sem cortar o HUD (dpr perto de
   inteiro ou acima do teto de qualidade) e posições de sprite
   arredondadas no desenho para reduzir shimmer/tremulação ao mover.
2. **Giving Personality to Procedural Animations using Math**
   (`KPoeNZZ6H4s`) — sistemas de 2ª ordem parametrizados por **f**
   (frequência em Hz), **ζ** (amortecimento: `<1` passa do ponto e
   oscila, `≈1` assenta sem passar) e **r** (resposta inicial: `>1`
   avança demais, `<0` recua antes = antecipação). Integração
   semi-implícita com subpassos e clamp de dt (frame lento nunca
   explode nem gera NaN). Personalidade = parâmetros por entidade/canal.
3. **Designing a Better Aim Assist for 2D Games** (`yGci-Lb87zs`) —
   assistência transparente que ajuda sem tirar o controle (detalhes
   abaixo).
4. **Convincing animations for 3D pixel art** (`1FrIBkuq0ZI`) —
   princípios: antecipação, squash & stretch com volume preservado
   (achatou → alargou), follow-through/overlap de apêndices e exagero
   legível em pixel pequeno.

## Implementação

- `SecondOrder(f, ζ, r)` reutilizável, estado na entidade (pool de
  inimigos reaproveita; zero alocação por quadro nos canais), clamp de
  dt em 0,25s + subpassos por frequência + rede anti-NaN.
- Canais por entidade: **inclinação** seguindo velocidade/aceleração,
  **bob** de caminhada proporcional à velocidade (flutuantes balançam
  suave), **squash & stretch** com volume preservado ao redor dos pés,
  **atraso de apêndice** (chapéu/lenço do peão, coque/lenço da
  benzedeira, lenço longo do caçador, cauda/orelhas do cão, da queixada
  e do vira-lata aliado, asas do carcará e do marimbondo, bandana do
  brutamontes, chapéus do capanga/tocador, rabo dos touros, coque da
  Dona Cida, arma na mão com canal próprio r<0), **respiração idle**
  sutil e **pop** de surgimento.
- Antecipação + follow-through: ataque do jogador (arma recua antes,
  passa do ponto e assenta), esquiva (stretch na direção), levar dano
  (achata + recuo elástico), morte (corpo visual tomba e encolhe com
  overshoot por ~0,45s, sem colisão/dano, teto de 24/10 por qualidade),
  spawn (pop elástico), preparo de ataque inimigo mais legível (achata
  e recua durante o windup/telegraph, **sem mudar o timing**), coleta
  de moeda/cura (pop no jogador e no drop ao surgir) e projéteis com
  stretch na direção do voo.
- Telegrafias e sombras são desenhadas fora da deformação: o círculo/
  faixa de perigo nunca entorta junto com o corpo.
- NPCs: Dona Cida com idle vivo no mundo; retrato do Seu Firmino na
  banca com respiração/balanço em CSS.
- Acessibilidade/performance: `prefers-reduced-motion` e o toggle
  "Tremida e clarões" reduzem overshoot/squash a ~32%; qualidade
  reduzida (tier 2) ou horda acima de 40 desliga primeiro os canais
  caros (apêndice/respiração) dos inimigos comuns.

## Personalidades (tabela `ANIM_PERSONALITIES`)

| Quem | f (Hz) | ζ | r | Leitura |
|---|---|---|---|---|
| Peão da Fronteira | 3,2 | 0,55 | 1,25 | elástico, passa do ponto |
| Benzedeira | 2,4 | 0,70 | 0,8 | suave, lenço/coque com atraso |
| Caçador de Vento | 4,0 | 0,45 | 1,5 | o mais saltitante |
| Dona Cida | 1,8 | 0,80 | 0,5 | idle calmo, respiração |
| Vira-lata aliado / cão do mato | 3,8 | ~0,5 | ~1,3 | saltitante, rabo atrasado |
| Marimbondos | 7,5 | 0,38 | 1,6 | nervoso, f alto |
| Queixada | 2,6 | 0,62 | −0,4 | cisca e recua antes de investir |
| Capanga / tocador / fogo-corredor | 2,7–3,6 | 0,5–0,65 | 0,8–1,3 | humanos vivos, chapéu atrasado |
| Carcará | 3,4 | 0,55 | 1,1 | asas com overlap, flutua |
| Brutamontes | 1,5 | 0,85 | 0,4 | pesado, f baixo, pouco overshoot |
| Alienígenas | 2,2 (batedor 3,6; tanque 1,4) | 0,55–0,9 | 0,3–1,2 | suaves/flutuantes |
| Robô de combate | 2,0 | 1,0 | 1,0 | mecânico de propósito |
| Zumbis robóticos | 1,2–3,0 | ~1,0 | ~1,0 | duros, sem overshoot (nem no spawn) |
| Touro mutante / Touro Alfa / Touro Bravo | 1,6–2,0 | 0,7–0,8 | −0,7/−0,8 | antecipação forte no preparo |
| Carcará-Rei / Boitatá | 2,4 / 1,9 | 0,6–0,65 | 0,8–1,0 | chefes com peso próprio |
| Titã Infectado | 1,25 | 1,0 | 0,9 | colosso mecânico |
| Imperador / Comandante | 2,0–2,1 | 0,7 | 0,6–0,7 | flutuante, manto/coroa acompanham |
| Elites | f × 0,92 do tipo | — | — | um pouco mais pesados |

Vale para todos os inimigos existentes, incluindo eventos (portal,
invasão, zumbis, touro) e elites — a personalidade é resolvida por tipo
em `animKeyForEnemy`, então inimigo novo de evento já nasce animado.

## Mira assistida (transparente, declarada)

Antes: o golpe encarava o inimigo **mais próximo em qualquer direção**
(inclusive atrás). Agora (`AIM_ASSIST`):

- Direção pedida = joystick se estiver empurrando, senão para onde o
  personagem encara. Só entra alvo dentro do cone nessa direção
  (corpo a corpo ±1,15 rad; estilingue ±0,78 rad) — **nunca atrás**.
- Score = 0,55·(distância/alcance) + 0,75·(ângulo/cone); menor vence.
- **Stickiness**: o alvo atual ganha bônus de 0,12 no score e é lembrado
  por 0,9s entre golpes — outro só rouba se for claramente melhor.
- **Correção de ângulo limitada**: no máximo 0,9 rad (corpo a corpo) /
  0,78 rad (estilingue) a partir da direção pedida. Não é aimbot.
- Sem alvo válido, o golpe/tiro vai reto na direção pedida. Núcleo do
  portal entra como candidato no mesmo cone. Indicador do alvo só no
  painel de debug (losango verde-água).
- Consequência declarada: atacar recuando não vira mais o personagem
  para o bicho atrás — a direção do joystick manda. A descrição do
  estilingue foi atualizada para prometer exatamente isso.

## Testes (headless, declarado — não é o celular do Jefferson)

- Unidade do `SecondOrder`: ζ=0,4 passa do ponto (máx. 1,28) e assenta
  em 1,0000; ζ=1 assenta sem passar (máx. 1,000); r=−1,2 recua antes
  (mín. −0,18); r=2 avança demais (1,23); dt=5s não explode (y finito)
  e assenta depois; alvo/dt NaN não propagam.
- Mira: escolhe o da frente, ignora atrás e fora do cone, stickiness
  segura o alvo atual contra um pouco melhor e um claramente melhor
  rouba; em jogo, cão atrás não é mirado (facing fica na direção
  pedida) e cão na frente é mirado com correção dentro do limite.
- Combate com os 26 tipos + Carcará-Rei/Boitatá + elite + aliado:
  todos com personalidade resolvida, zero erro de console; eventos
  portal/invasão/zumbis/touro forçados sem erro; ataque/esquiva
  (squash máx. 0,33)/dano/morte (19 cadáveres visuais) exercitados.
- Capturas 390×844, 844×390 e 1280×800 em combate com vários tipos:
  sprites íntegros, telegrafias retas, HUD sem corte.
- Stress de 40 inimigos (headless, renderização por software): FPS
  variou muito entre rodadas idênticas (41–54 fps; trabalho
  4,5–9,9 ms/quadro) também na versão anterior (56,9 fps / 5,3 ms numa
  rodada) — sem regressão grosseira atribuível à animação, mas o
  número que vale é o do aparelho do Jefferson.
- Save íntegro (leitura + exportação) depois de tudo.

## Limitações honestas

- O exagero (amplitudes) é hipótese até o Jefferson jogar: se o peão
  parecer gelatina ou o zumbi parecer vivo demais, é um número na
  tabela por tipo.
- Cadáver visual não tem sombra própria nova nem sangue novo — reusa o
  sprite e os efeitos de morte que já existiam.
- Pixel nítido é adaptação: sem shader, em dpr fracionário (ex.: 1,5)
  a escala não é inteira para não perder resolução.
