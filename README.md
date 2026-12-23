# Bingo da Família

Bingo de 75 bolas para abrir na TV: cadastro de jogos, cartelas para imprimir em A4 e sorteio animado com voz.

**Site:** https://eudesll.github.io/bingo/

## No dia da festa

1. Crie o jogo e imprima as cartelas.
2. Se for usar outro computador, **exporte** o jogo e **importe** no computador da festa. Os jogos ficam salvos só no navegador onde foram criados.
3. Abra o jogo e entre em tela cheia. Depois da primeira visita, o site abre sem internet.

| Tecla | Ação | Tecla | Ação |
| --- | --- | --- | --- |
| Espaço | Sortear bola | N | Nova rodada |
| A | Ligar ou pausar o automático | V | Ligar ou desligar a voz |
| C | Conferir cartela | M | Controle pelo celular |
| Z | Desfazer a última bola | F | Tela cheia |
| R | Repetir o número na voz | ? | Ver os atalhos |

O **Jingle Bingo dos Milfont** já vem pronto, com as mesmas 30 cartelas em qualquer computador. Ele não precisa ser exportado, a menos que você o edite.

Clicar na **manivela** do globo faz ele girar rápido e embaralhar as bolas, sem sortear.

## Formas de ganhar

Além de linha, coluna, diagonal, quatro cantos e cartela cheia, dá para desenhar outras no editor: escolha as casas e dê um nome. A posição é fixa, ou seja, vale exatamente o desenho marcado.

Ao começar uma nova rodada, escolha o que vale nela ou toque em **Surpresa**. O jogo padrão começa com **Fazer o L** e traz outras oito formas divertidas.

## Celular do apresentador

- **Controle da TV:** no jogo aberto na TV, clique no ícone de celular e leia o código QR. Os dois aparelhos precisam de internet. O servidor público do [PeerJS](https://peerjs.com) apresenta um ao outro; os comandos seguem cifrados por WebRTC.
- **Botões da TV:** somem enquanto há um celular conectado e voltam se ele desconectar. O teclado continua funcionando.
- **Sem TV:** na lista de jogos, toque em **Só no celular**. Funciona sem internet depois da primeira visita.
- **Se a TV cair:** o celular conectado mostra **Continuar aqui** e assume a partida com as bolas e os ganhadores.

## Desenvolvimento

```bash
npm install
npm run dev      # abre em modo de desenvolvimento
npm test         # regras do jogo
npm run deploy   # testa, gera e publica na branch gh-pages
```

Requer Node 22 ou mais novo. A cada envio para `main`, o GitHub executa os testes e gera o site; a publicação é manual, com `npm run deploy`.

| Onde | O quê |
| --- | --- |
| `src/bingo.ts`, `src/patterns.ts` | Regras, cartelas e formas de ganhar |
| `src/Play.tsx`, `src/scene.ts` | Tela da TV e globo 3D |
| `src/Presenter.tsx`, `src/remote.ts`, `src/match.ts` | Celular, conexão e mensagens trocadas |
| `src/Editor.tsx`, `src/WinShapes.tsx`, `src/PrintView.tsx` | Editor, formas e impressão |
| `arte/` | Gera as imagens do jogo padrão |
| `scripts/vozes.py` | Grava as vozes de `public/voz` |

As cartelas são calculadas a partir da semente de cada jogo (`makeCards`, em `src/bingo.ts`). Mudar esse algoritmo invalida cartelas já impressas; um teste avisa se isso acontecer.

## Licença

Código, imagens e gravações sob a [licença MIT](LICENSE). As vozes foram geradas com o modelo [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). As fontes Titan One, Lobster e Figtree seguem a SIL Open Font License; os textos das duas primeiras estão em `arte/`.
