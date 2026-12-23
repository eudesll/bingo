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

O **Jingle Bingo dos Milfont** já vem pronto, com as mesmas 30 cartelas em qualquer computador. Ele não precisa ser exportado, a menos que você o edite.

## Celular do apresentador

- **Controle da TV:** no jogo aberto na TV, clique no ícone de celular e leia o código QR. Os dois aparelhos precisam de internet. O servidor público do [PeerJS](https://peerjs.com) apresenta um ao outro; os comandos seguem cifrados por WebRTC.
- **Sem TV:** na lista de jogos, toque em **Só no celular**. Funciona sem internet depois da primeira visita.
- **Se a TV cair:** o celular conectado mostra **Continuar aqui** e assume a partida com as bolas e os ganhadores.

## Desenvolvimento

```bash
npm install
npm run dev      # abre em modo de desenvolvimento
npm test         # regras do jogo
npm run deploy   # testa, gera e publica na branch gh-pages
```

As cartelas são calculadas a partir da semente de cada jogo (`makeCards`, em `src/bingo.ts`). Mudar esse algoritmo invalida cartelas já impressas; um teste avisa se isso acontecer.

As imagens do jogo padrão são geradas em 3D por `arte/arte.ts`. As vozes em `public/voz` foram gravadas com o modelo neural [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (licença Apache 2.0). As fontes Titan One, Lobster e Figtree usam a licença SIL OFL.
