# Bingo da Família

Bingo de 75 bolas para abrir na TV: cadastro de jogos, cartelas para imprimir em A4 e sorteio animado com voz.

**Site:** https://eudesll.github.io/bingo/

## No dia da festa

1. Crie o jogo e imprima as cartelas.
2. Se for usar outro computador, **exporte** o jogo e **importe** no computador da festa. Os jogos ficam salvos só no navegador onde foram criados.
3. Abra o jogo e entre em tela cheia. Depois da primeira visita, o site abre sem internet.

| Tecla | Ação |
| --- | --- |
| Espaço | Sortear bola |
| A | Ligar ou pausar o automático |
| C | Conferir cartela |
| F | Tela cheia |

## Desenvolvimento

```bash
npm install
npm run dev      # abre em modo de desenvolvimento
npm test         # regras do jogo
npm run deploy   # testa, gera e publica na branch gh-pages
```

As cartelas são calculadas a partir da semente de cada jogo (`makeCards`, em `src/bingo.ts`). Mudar esse algoritmo invalida cartelas já impressas; um teste avisa se isso acontecer.
