# Redesign da tela inicial — fantasia sombria da fronteira

Spec do Jefferson: `redesign_tela_inicial_estilo_elden_ring_24_4u3s.md`
(inspiração só de atmosfera cinematográfica; identidade original da
fronteira — nenhum logo, arte ou personagem de Elden Ring).

## O que mudou

- **Tela inicial enxuta e cinematográfica**: paisagem 100% por código
  (canvas `#menuBg`) — serra, ruínas (torre e arco quebrados), cerca,
  árvores mortas e estrada de poeira em silhueta com parallax leve,
  névoa animada lenta, partículas douradas, horizonte com luz dourada
  discreta e o **sol vermelho do emblema** como assinatura, vinheta nas
  bordas. Paleta preto/carvão/marrom/dourado envelhecido + vermelho da
  casa. Título em serifada do sistema (sem fonte nova), frase atmosférica
  curta, menu inferior central com brilho dourado na seleção, fade-in do
  título e entrada sequencial dos itens. Movimento reduzido = quadro
  parado; animação pausa com a aba oculta e respeita a qualidade
  adaptativa (teto de partículas/DPR por tier).
- **Menu principal**: CONTINUAR (só habilitado com run salva válida;
  sem run fica visível e indisponível, com o resumo da run salva quando
  existe), NOVA JORNADA, CONFIGURAÇÕES, CRÉDITOS e GUIA DO VIAJANTE
  discreto. Nenhum bloco de texto na entrada.
- **Nova Jornada**: escolha enxuta no mesmo estilo — Campanha · 15 Mapas
  (com progresso e próximo mapa), Run Clássica · Prólogo e Desafio do
  Dia (com modificadores/arma do dia e melhor pontuação). Segue o fluxo
  atual de build; sobrescrever run salva continua pedindo confirmação,
  e o "voltar" da confirmação cai de volta na Nova Jornada.
- **Guia do Viajante**: 5 abas (Controles celular/teclado/Xbox, Jornada,
  Combate, Progressão, Segredos) geradas dos **dados reais do jogo**
  (armas, habilidades, relíquias/famílias, personagens, eventos, missões
  secundárias, mapas e chefes da campanha, valores de Poeira) — nenhuma
  regra inventada. Segredos mostram só a pista, sem entregar a condição
  exata (depois de feitos, o guia confirma o que foi). Poeira/
  desbloqueios e Conquistas/histórico/estatísticas moram no rodapé do
  Guia, com retorno para ele ao voltar.
- **Configurações** no novo estilo, integrando tudo que já existia
  (mudo geral, música, efeitos, tremida/clarões, qualidade, tamanho dos
  botões, sensibilidade do joystick, preferências de build, controle
  Xbox completo com teste ao vivo, export/import/apagar save) mais
  **tela cheia funcional** (com aviso honesto se o navegador recusar) e
  **vibração do celular ao tomar dano** (persistida, migração aditiva
  `settings.phoneVibrate`; save antigo entra ligado).
- **Créditos**: tela própria enxuta (arte/música/código originais,
  pixelfx de patch-gg MIT, método, save local).
- Campanha, progressão, conquistas e confirmação ganharam o mesmo clima
  escuro/dourado. IDs, chaves de save e fluxos preservados
  (`continueBtn`, `playBtn`, `campaignBtn`, `dailyBtn`, `metaBtn`,
  `achBtn`, `settingsBtn` continuam os mesmos elementos).
- **Navegação**: toque; teclado (setas/WASD navega nos menus, Enter/
  Espaço confirma, Esc volta devolvendo à tela de origem); controle Xbox
  (D-pad/analógico, A confirma, B volta, LB/RB troca aba no Guia e
  página/ajuste nas demais). Foco do DOM e foco do controle agora se
  adotam mutuamente (teclar e depois apertar A confirma o item focado).
- Mobile sem rolagem na tela principal, safe areas e alvos ≥44px;
  paisagem de celular vira título à esquerda + menu à direita; PC
  centralizado em resoluções variadas.

## Testes (headless, Chromium)

`~/workspace/fronteira-vermelha-studio/teste-redesign-menu.cjs` — **58/58**:
menu sem blocos de texto; Continuar desabilita sem run e habilita com
run salva real (build → mapa → menu → continuar restaura); Nova Jornada
chega à build nos 3 modos e à tela dos 15 mapas; confirmação de
sobrescrever e retornos (campanha→jornada, poeira/conquistas→guia);
Guia abre as 5 abas com conteúdo real e segredos sem condição exata;
configurações persistem (qualidade, volumes, vibração do celular);
créditos; teclado (setas/WASD/Enter/Esc); controle Xbox simulado
(D-pad/A/B/LB/RB); save antigo sem o campo novo carrega; evento portal
forçado sem erro; zero erros de console/página (fonte do Google sem
rede no sandbox é pré-existente e foi filtrada do teste).
Capturas em `~/workspace/fronteira-vermelha-studio/redesign-capturas/`
(390×844, 844×390, 1280×800: menu, jornada, guia, config, campanha).

## Limites declarados

- Prova só headless: toque, vibração do celular, tela cheia e controle
  físico precisam do aparelho do Jefferson.
- A fonte do Google (Press Start 2P/Sora) continua via CDN nas telas de
  jogo; a tela inicial nova usa serifada do sistema e não depende dela.
- Publicação (commit/merge/Pages) fica para depois da validação dele;
  esta entrega sincroniza só o artefato e `~/workspace/fronteira-vermelha-repo/`.
