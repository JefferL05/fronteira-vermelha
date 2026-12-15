# Sound design em camadas — o método do reel aplicado ao Fronteira Vermelha

Referência estudada: reel de sound design/foley do @blooodyuki (robô com lança
de energia). Nada foi copiado ou sampleado — só o **método**, recriado 100% por
código WebAudio (osciladores + ruído filtrado), como todo o áudio do jogo.

## O que o reel ensina

1. **Som em camadas por movimento**, não um som único por ação:
   - servo/whoosh mecânico acompanha o corpo/arma se movendo;
   - metal pesado marca cada **contato**;
   - crackle elétrico + hum de energia vestem a arma brilhante;
   - faíscas, destroços e glitch entram por cima como textura.
2. **Timing é metade do efeito**: o hit cai exatamente no frame em que a arma
   toca. Som atrasado ou adiantado quebra a leitura do golpe.

## Como virou motor no jogo (`AudioSys`, index.html)

Cada efeito é uma receita de camadas com papel declarado:

- **transiente** — o estalo do contato (curto, brilhante);
- **corpo** — peso e material (o que foi atingido);
- **cauda/textura** — faísca, destroço, brilho, eco curto.

Tipos de camada reutilizáveis: `osc`, `noise` (whoosh = ruído com filtro
varrendo), `metal` (parciais inarmônicos 1 / 2.76 / 5.4 / 8.9), `crackle`
(grãos de faísca/destroço), `servo` (glide quadrado + chiado de engrenagem +
clique), `hum` (fundamental + harmônicos de energia) e `sub` (peso grave).

Regras do motor:

- **Variação leve de pitch** (±3,5%) por camada — o mesmo golpe nunca repete
  idêntico. Melodias (relíquia, vitória) são `exact`, sem variação.
- **Teto de vozes simultâneas** por qualidade (24 / 16 / 10) com prioridade:
  3 = chefe/contato grande, 2 = combate, 1 = ambiente/UI. Voz importante
  rouba a mais fraca; o teto nunca é passado — horda não vira chiado.
- **Ducking leve da música** no impacto grande (explosão, suprema, morte de
  chefe) e compressor master segurando os picos das camadas somadas.
- **Qualidade baixa corta camadas** (sem caudas, crackle reduzido, teto menor).
- **"Tremida e clarões" reduzidos** também suaviza os transientes.
- Nada toca antes do primeiro toque; volumes de música/efeitos e mudo geral
  seguem os mesmos, persistentes no save.

## Onde cada camada entrou

- **Combate**: whoosh por arma no frame do golpe (facão corta o ar, laço gira
  com rangido, estilingue estala a borracha, enxada é madeira pesada; 3º combo
  ganha corpo grave). Contato pelo **material do alvo**: robô/alien/zumbi
  robótico = metal + faísca; berrante/estilingue inimigo = madeira; bicho =
  impacto surdo de carne; fantasma = hum espectral. Crítico ganha camada extra
  por cima. Cenário atingido também soa pelo material (caixa, máquina, pedra).
  Esquiva = tecido/vento; dano recebido = transiente claro e contido; escudo =
  metal + hum.
- **Armas temporárias**: laser com hum + crackle contínuos enquanto atira;
  choque com um estalo de arco por salto, no tempo de cada salto; granada com
  thump + assobio de voo e explosão em camadas (sub + corpo + destroços +
  fragmentos de metal); Explosão Total é a mesma receita ampliada e contida.
  Cair no mapa, equipar e expirar têm carga/descarga de energia (servo/hum).
- **Inimigos e chefes**: servo para máquinas, hum para fantasmas; **preparo
  (windup) com riser de tensão** subindo até o golpe, volume por distância e
  sem coro de horda; suprema com carga (riser + hum + faísca) e descarga
  (rugido + arco + sub); morte pelo material (mecânico desliga com servo
  caindo e faísca; chefe com sub e destroços). Portal/invasão com hum + glitch.
- **Ambiente/UI**: coleta com brilho, relíquia cerimonial (sino + harmônicos),
  baú/caixa rangendo com fecho de metal, descanso com fogueira estalando,
  menu com clique discreto de madeira/metal.

Valores, save, controles e balanceamento não mudaram — só o som.

## Testes (headless, grafo de áudio mockado)

44 verificações contando nós/vozes criados: camadas por arma e por material,
arco do choque crescendo com os saltos, teto de vozes respeitado com 300 sons
de horda no mesmo instante, chefe roubando voz fraca sem passar do teto,
qualidade baixa cortando caudas, transiente suavizado com clarões reduzidos,
pitch variando entre golpes, mudo criando zero nós, volumes separados,
ducking ativo e sincronia conferida no fonte (contato dentro de
`damageEnemy`, whoosh dentro de `tryAttack`, riser no frame em que o preparo
arma). Sintaxe de todos os scripts validada.

**O ouvido final é do Jefferson**: teste no aparelho, de fone se puder —
principalmente se o contato de metal não está brilhante demais, se o riser do
preparo ajuda a ler o golpe e se a Explosão Total está grande sem estourar.
