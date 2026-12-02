# Desafio Truco Paulista

Desafio do Sistema de Truco Paulista da matéria **Análise e Projeto de Sistemas**.

**Feito por:**
* João Pedro Mendes (RA: 138955)
* Anderson Henrique (RA: 144069)


Implementação jogável do Truco Paulista para quatro jogadores (duas duplas) no mesmo dispositivo, conforme a Especificação de Requisitos (RN, RF, RNF, UC e DEC).

## Como executar

Abra `index.html` no navegador (não precisa de build nem de servidor), ou:

```bash
npm start      # http://localhost:8080
npm test       # testes do motor de regras (Node >= 19)
```

## Estrutura

```
truco/
├── index.html              Página única; carrega CSS e scripts
├── package.json            Scripts de execução e teste
├── README.md
├── src/
│   ├── css/style.css       Estilos (claro/escuro, responsivo)
│   ├── engine/engine.js    Motor de regras e máquina de estados (sem DOM)
│   └── ui/ui.js            Interface: telas, cortina de privacidade, eventos
└── test/engine.test.js     Testes automatizados do motor
```

## Arquitetura (RNF06)

- `engine.js` não conhece o DOM. Expõe `TrucoEngine.create(nomes)` e um objeto de jogo com:
  `play(p, idx, coberta)`, `ask(p)`, `respond(p, 'accept'|'raise'|'fold')`, `onzeDecide(p, 'play'|'fold')`, `forfeit()`, `actor()` e `view(p)`.
- Toda ação retorna `{ ok, error? }`; mensagens de erro explicam a regra violada (RNF04).
- `view(p)` entrega só o que o jogador `p` pode ver (RN09/RNF03): as próprias cartas, as do parceiro na Mão de Onze, e cartas ocultas (`'?'`) na Mão de Ferro.
- `ui.js` apenas renderiza `view()` e chama as ações.

## Modo de jogo (DEC07)

Hot-seat: uma única tela. Antes de cada jogador agir, aparece uma tela de cortina pedindo que o dispositivo seja passado a quem deve decidir; as cartas só são exibidas após "estou pronto".

## Regras implementadas

- Baralho de 40 cartas, vira e manilhas (Ouros < Espadas < Copas < Paus).
- Carta coberta na 2ª e 3ª rodadas; empates e resolução de mão (RN14); três empates anulam a mão.
- Escada de apostas 1 → 3 → 6 → 9 → 12 com aceitar, aumentar e fugir; direito de aumentar alternado (DEC08).
- Mão de Onze (cartas do parceiro visíveis, jogar vale 3, fugir dá 1 ponto, sem aumentos).
- Mão de Ferro (cartas às cegas, escolha por posição, sem apostas, vale a partida).
- Placar limitado a 12, fim de partida, desistência com confirmação.

## Limitações conhecidas

- Não há validação de "posições incompletas" nem aviso de partida já ativa (UC01 E1/E2): os quatro apelidos são opcionais e assumem "Jogador N".
- Após aumentos encadeados, a vez volta ao jogador da vez original.
- Sem multiplayer em rede.
