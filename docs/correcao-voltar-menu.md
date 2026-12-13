# Correção — botão de voltar ao menu

Relato do Jefferson no aparelho (print de 13/12/2026): a tela **MONTE SUA
BUILD** não tinha botão para voltar ao menu.

## O que mudou

- **Build** (run normal e Desafio do Dia): botão **← VOLTAR AO MENU** no
  topo do painel, alvo de 48px, fixo enquanto a lista rola. Tecla **Esc**
  também volta no desktop. Voltar não inicia run e não apaga save nem run
  salva (`goToMenu()` nunca toca em `SAVE.run`).
- Auditoria das outras telas:
  - **Mapa** (antes de entrar no nó): ganhou **← MENU · RUN SALVA** no topo
    (+ Esc). Seguro porque `openMap()` já grava o snapshot da run; o menu
    mostra **CONTINUAR** e volta ao mesmo mapa.
  - **Pausa**: tinha Continuar/Recomeçar, mas nenhuma saída para o menu;
    ganhou **Voltar ao menu (run salva no mapa)**. Não grava snapshot novo:
    vale o último mapa, igual a fechar o app no meio do nó.
  - **Fim de partida**: tinha só JOGAR DE NOVO; ganhou **← Voltar ao menu**
    (+ Esc).
  - **Poeira/desbloqueios, Conquistas/histórico, Configurações/save**: já
    tinham **◂ VOLTAR** fixo no rodapé (+ Esc) — sem mudança.
  - **Confirmar nova run**: já tinha **Voltar** (+ Esc) — sem mudança.
  - **Relíquia, comerciante, descanso e evento** (durante a run): sem
    voltar ao menu, de propósito — cada uma já tem saída própria que
    continua a run (pular/sair/escolher), e uma saída para o menu ali
    abandonaria o nó sem confirmação.

Nenhuma mecânica, valor ou formato de save foi alterado. Painel rolável,
**ABRIR O MAPA** fixo no rodapé e descrições completas preservados.

## Testes (headless, simulação — não é o aparelho)

33/34 verificações passaram; a única falha é a fonte do Google Fonts sem
rede no ambiente de teste (pré-existente). Cobertura:

- 390×844 com toque: build abre, voltar visível no topo (48px), continua
  visível após rolar até o fim junto do ABRIR O MAPA; toque em voltar →
  menu, estado `menu`, nenhuma run salva criada; menu → build de novo.
- Build → mapa: voltar do mapa → menu com **CONTINUAR** visível (run salva
  intacta) → continuar volta ao mapa.
- Nó de combate → pausa → voltar ao menu → run salva segue lá.
- Desktop 1280×800: Esc na build e no desafio volta ao menu; Esc fecha
  poeira/conquistas/configurações; fim de partida (derrota forçada) tem
  voltar e retorna ao menu.
- Zero erros de página (exceto a fonte acima).

Capturas em `~/workspace/fronteira-vermelha-studio/correcao-voltar-capturas/`
(build, build rolada, mapa, pausa, fim).

Commit só na branch `evolucao-visual`; `main` publicada intacta até a
validação no aparelho.
