# Pixel art nova dos inimigos (todos) — 2026-12-14

## Inventário (167 criaturas, nenhum inimigo jogável fora)

- **Campanha: 135** = 15 mapas × (5 comuns + 2 elites + 1 mini-chefe +
  1 chefe), ids `campN_e0..e4`, `campN_x0..x1`, `campN_m0`, `campN`.
- **Prólogo: 11** = 8 comuns (cão, marimbondos, queixada, capanga,
  carcará, brutamontes, fogo-corredor, tocador de berrante) + Touro
  Bravo (mini-chefe), Carcará-Rei e Boitatá (chefes).
- **Eventos: 21** = 7 alienígenas/robô (batedor, soldado, guerreiro,
  atirador de plasma, robô de combate, tanque, comandante) + 6 zumbis
  robóticos (básico, rastejante, veloz, explosivo, blindado, Colosso
  Mecânico) + touro mutante e as 4 variantes (fogo, elétrico, blindado,
  gigante) + 3 chefes de evento (Titã Infectado, Touro Alfa, Imperador
  Galáctico).
- Fora do inventário, de propósito: Guardião Dimensional, Colosso
  (chefe) e Entidade do Vazio — registrados em `EXPANSION_BOSSES` como
  não jogáveis (`playable: false`); ganham sprite quando entrarem.

## O que entrou

- **Folhas por criatura**: célula 56×56, footY 50; idle 2f + walk 4f +
  atk 2f (preparo/golpe) × direções S/E/N, W espelhado de E em runtime
  (regra do `assemble_sheet` do nb3) = **24 frames armazenados por
  criatura (32 com o espelho), 4.008 frames no total**, nenhum vazio
  (conferido por script).
- **19 atlas** WebP lossless em data-URI (arquivo único): 1 por mapa
  (9 criaturas, 672×1512) + prólogo (896×1512), alienígenas, zumbis e
  touro. Decode preguiçoso por mapa/grupo; silhueta branca pré-renderizada
  por atlas para o flash de dano.
- **Tamanho**: atlas somam 520.772 bytes WebP (~745 KB em base64 no
  HTML); `index.html` foi de 1.375.065 para 2.128.966 bytes (+753.901).
- **Escala por categoria** (visual, hitbox intacta): comum ×1,12,
  elite ×1,30, mini-chefe ×1,55, chefe de campanha ×2,15; prólogo/
  eventos com escala própria por ficha (brutamontes ×1,35, Titã ×1,95,
  Touro Alfa ×2,0 etc.). Modificador de elite do prólogo
  (`ELITES.*.scale`) e geração do touro mutante continuam escalando.
- **Integração**: o corpo troca dentro de cada draw clássico
  (`drawDog`, `drawAlien`, `drawCampaignCreature`, `drawBoss`, … — 18
  pontos), então vale em run de nós, EXPLORAR, EXPLORAR 2.5D e eventos
  sem sistema novo. Direção pelo movimento (parado, pelo `facing`);
  atk-preparo no windup/telegrafia/casting, atk-golpe no strike/charge/
  dive/breath; marimbondos continuam enxame de 3; Boitatá troca a
  cadeia de segmentos pelo corpo enrolado inteiro; enterrado
  (`burrowed`) e emboscada escondida mantêm o desenho clássico.
- **Preservado**: sombra, telegrafia (faixas/círculos/anel), barra de
  vida, rótulos de chefe/elite/mini-chefe, marcadores, animação
  procedural (`animApply`), flash de dano, alfa de spawn, cadáver,
  hitbox/valores/save. **Toggle** em Configurações renomeado para
  "Sprites (personagens e inimigos): Novos (pixel art) / Clássicos" —
  o mesmo `spritesNew` dos personagens; se o atlas falhar, cai sozinho
  para o desenho clássico.

## Método (honesto)

Arte **autoral, desenhada por código/PIL**
(`tools/gen_sprites_inimigos.py`, que lê o inventário do próprio
`index.html`), poses topdown4 seguindo os manequins **CC0** do
nb3-pixel-character-craft (ferramentas MIT). **Não** foi geração Nano
Banana 3 e nenhum starter foi copiado.

É **molde paramétrico por forma**, não desenho único por criatura:
10 formas (biped, quad, dino, serpent, flyer, blob, crab, machine,
plant, ghost) × variação derivada da ficha — paleta do mapa com
deslocamento de matiz/contraste por criatura, acessórios por nome e
comportamento (arma do arquétipo, coroa/cristais/chamas/folhas/
antena/chifres/orelhas por palavra-chave, escudo/cajado/lâmina/
lanterna/chave/pergaminho…), padrão (listras/manchas/anéis), traço
(blindagem, aura, capuz de emboscada, volume) e acabamento dourado de
elite/mini-chefe/chefe. Irmãos de mesma forma e mapa compartilham a
base e diferem por esses elementos — é o compromisso para cobrir 167
criaturas sem explodir tamanho; chefes têm coroa/capa e escala de
presença, mas não são ilustrações únicas.

Regenerar: `python3 tools/gen_sprites_inimigos.py index.html /tmp/out`
gera atlas, `enemy_sprites.js` (colar no lugar do bloco `ENEMY_ATLAS`)
e as folhas de contato.

## QC realizado

- Folhas de contato dos 15 mapas + prólogo/alienígenas/zumbis/touro
  conferidas visualmente (`docs/img-inimigos/contato_*.png`): S/E/N
  legíveis, acessórios e paleta por mapa distintos.
- Cobertura por script: 167/167 chaves no `ENEMY_SPRITE_META`, 15×9 na
  campanha, 19 atlas decodificando, 4.008/4.008 frames não vazios.
- No jogo (prévia, navegador de auditoria): combate do mapa 1 com
  comuns+elites novos (flash de dano, números e telegrafia visíveis),
  EXPLORAR 2.5D do mapa 1 com sprites novos, toggle Novos/Clássicos
  ida e volta, derrota/save da campanha persistindo, zero erros de
  console. Mapas 4/7/15 e eventos portal/zumbis não foram capturados
  em jogo nesta rodada (mapas bloqueados no save novo e portal não
  elegível no nó testado) — a evidência deles é a folha de contato +
  cobertura por script; o caminho de desenho é o mesmo do mapa 1.
- Performance (navegador de auditoria, stress de 40 inimigos pelo
  painel de debug): novos 51 fps / trabalho 16,3 ms com 43 inimigos;
  clássicos 53 fps no mesmo stress (contagem final diferiu, 20 vivos —
  comparação ruidosa, sem conclusão fina). Por construção, o corpo novo
  é 1 `drawImage` contra dezenas de retângulos do procedural.
- Não publicado no site/link nesta rodada: prévia + repo sincronizado,
  aguardando validação do Jefferson no aparelho (sensação, escala dos
  chefes e leitura em tela pequena são o veredito dele).

## Limites conhecidos

- Molde paramétrico: criaturas de mesma forma/mapa são parentes
  visuais; um passe de desenho único nos 15 chefes é o próximo passo
  natural se o estilo for aprovado.
- WebP lossless exige navegador com suporte a WebP (Chrome/Android e
  Safari 14+ ok); sem suporte, o fallback clássico assume sozinho.
- Primeiro spawn de um mapa pode mostrar 1–2 frames clássicos enquanto
  o atlas decodifica (data-URI local, milissegundos).
