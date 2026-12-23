import { describe, expect, it } from 'vitest'
import { nextRound, parseCommand, validateAward } from './match'
import { allWins, normalizeCustomWins, PARTY_WINS, WIN_KINDS, winClip, winOf } from './patterns'
import { checkWin, DEFAULT_GAME, drawNext, makeCards, newGame, normalizeGame, undoLast } from './bingo'

describe('cartelas', () => {
  const cards = makeCards(12345, 500)
  it('são únicas e respeitam as faixas de cada coluna', () => {
    expect(new Set(cards.map(c => c.join())).size).toBe(500)
    for (const card of cards) {
      expect(new Set(card).size).toBe(25)
      card.forEach((n, i) => {
        expect(n).toBeGreaterThan((i % 5) * 15)
        expect(n).toBeLessThanOrEqual((i % 5) * 15 + 15)
      })
    }
  })
  it('aumentar a quantidade preserva as já impressas', () => {
    expect(makeCards(12345, 40)).toEqual(cards.slice(0, 40))
  })
  it('o algoritmo continua gerando as mesmas cartelas entre versões', () => {
    expect(makeCards(1, 1)[0]).toMatchInlineSnapshot(`
      [
        10,
        20,
        37,
        48,
        65,
        1,
        25,
        38,
        53,
        63,
        8,
        27,
        32,
        46,
        61,
        15,
        22,
        36,
        52,
        69,
        14,
        30,
        34,
        58,
        71,
      ]
    `)
  })
})

describe('vitória', () => {
  const card = makeCards(7, 1)[0]
  const free = { freeCenter: true, customWins: PARTY_WINS }
  it('reconhece cada padrão e a bola que o completou', () => {
    for (const kind of allWins(free)) for (const cells of winOf(free, kind).patterns) {
      const drawn = cells.filter(i => i !== 12).map(i => card[i])
      expect(checkWin(free, card, kind, drawn)).toMatchObject({ missing: 0, ball: drawn.length })
      expect(checkWin(free, card, kind, drawn.slice(1)).missing).toBe(1)
    }
  })
  it('exige o centro quando ele não é livre', () => {
    const row = [10, 11, 13, 14].map(i => card[i])
    expect(checkWin(free, card, 'linha', row).missing).toBe(0)
    expect(checkWin({ ...free, freeCenter: false }, card, 'linha', row).missing).toBe(1)
  })
  it('usa a linha que fechou primeiro', () => {
    const drawn = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4].map(i => card[i])
    expect(checkWin(free, card, 'linha', drawn).ball).toBe(5)
  })
})

it('sorteia as 75 bolas sem repetir', () => {
  const drawn: number[] = []
  for (let n = drawNext(drawn); n; n = drawNext(drawn)) drawn.push(n)
  expect([...drawn].sort((a, b) => a - b)).toEqual(Array.from({ length: 75 }, (_, i) => i + 1))
})

it('jogo padrão mantém as 30 cartelas de sempre', () => {
  expect(DEFAULT_GAME.cardCount).toBe(30)
  expect(makeCards(DEFAULT_GAME.seed, 30).map(c => c[0]).join()).toMatchInlineSnapshot(`"11,8,2,9,15,3,14,13,5,14,8,14,14,10,8,10,9,3,9,5,14,4,5,7,2,9,11,5,3,4"`)
})

describe('importação', () => {
  it('converte a voz das versões antigas', () => {
    expect(normalizeGame({ name: 'x', seed: 1, voice: true })!.voice).toBe('dora')
    expect(normalizeGame({ name: 'x', seed: 1, voice: false })!.voice).toBe('')
  })
  it('preserva um jogo exportado', () => {
    const g = { ...newGame(), name: 'Natal', drawn: [3, 70], winners: [{ card: 2, kind: 'linha' as const, ball: 9 }] }
    expect({ ...normalizeGame(JSON.parse(JSON.stringify(g))), updatedAt: 0 }).toEqual({ ...g, updatedAt: 0 })
  })
  it('recusa lixo e corrige valores inválidos', () => {
    expect(normalizeGame(null)).toBeUndefined()
    expect(normalizeGame({ name: 'x' })).toBeUndefined()
    const g = normalizeGame({ name: 'x', seed: 1, cardCount: 1e9, perPage: 3, theme: 'toString', wins: ['nada'], drawn: [0, 5, 5, 99, 'a'], titleImage: 'http://x' })!
    expect(g).toMatchObject({ cardCount: 500, perPage: 4, theme: 'natal', drawn: [5], wins: WIN_KINDS })
    expect(g.titleImage).toBeUndefined()
  })
})

describe('controle remoto', () => {
  it('aceita só comandos bem formados', () => {
    expect(parseCommand({ t: 'draw', extra: 1 })).toEqual({ t: 'draw' })
    for (const bad of [null, 'draw', { t: 'apagar' }, { t: 'auto', on: 'sim' }, { t: 'award', card: 1.5, kind: 'linha' }, { t: 'award', card: 1, kind: 'a b' }, { t: 'restart' }, { t: 'restart', wins: [1] }]) expect(parseCommand(bad)).toBeUndefined()
  })
  it('só premia cartela que fechou, uma vez por padrão', () => {
    const g = { ...newGame(), seed: 7, cardCount: 3 }, row = makeCards(7, 2)[1].slice(0, 5)
    expect(validateAward(g, 2, 'linha', row)).toEqual({ card: 2, kind: 'linha', ball: 5 })
    expect(validateAward(g, 2, 'linha', row.slice(1))).toBeUndefined()
    expect(validateAward(g, 4, 'linha', row)).toBeUndefined()
    expect(validateAward({ ...g, wins: ['cheia'] }, 2, 'linha', row)).toBeUndefined()
    expect(validateAward({ ...g, winners: [{ card: 2, kind: 'linha', ball: 5 }] }, 2, 'linha', row)).toBeUndefined()
  })
})

describe('formas personalizadas', () => {
  it('Fazer o L é a primeira coluna com a última linha, e abre o jogo padrão', () => {
    expect(PARTY_WINS[0]).toEqual({ id: 'fazer-o-l', name: 'Fazer o L', cells: [0, 5, 10, 15, 20, 21, 22, 23, 24] })
    expect(DEFAULT_GAME.wins).toEqual(['fazer-o-l'])
    expect(normalizeCustomWins(PARTY_WINS)).toEqual(PARTY_WINS)
  })
  it('descarta formas inválidas, repetidas ou só com o centro', () => {
    const ok = { id: 'c-1', name: ' Teste ', cells: [3, 3, 99, -1, 'x', 1] }
    expect(normalizeCustomWins([ok, ok, { id: 'linha', name: 'x', cells: [1] }, { id: 'c-2', name: 'x', cells: [12] }, { id: 'c-3', name: ' ', cells: [1] }, null]))
      .toEqual([{ id: 'c-1', name: 'Teste', cells: [1, 3] }])
  })
  it('usa a gravação própria só enquanto o nome é o original', () => {
    expect(winClip({ customWins: PARTY_WINS }, 'x-tudo')).toBe('x-tudo')
    expect(winClip({ customWins: [{ ...PARTY_WINS[0], name: 'Outro' }] }, 'fazer-o-l')).toBe('bingo')
  })
  it('nova rodada zera a partida e só aceita formas do jogo', () => {
    const g = { ...DEFAULT_GAME, drawn: [1], winners: [{ card: 1, kind: 'linha', ball: 1 }] }
    expect(nextRound(g, ['x-tudo', 'inventada'])).toEqual({ drawn: [], winners: [], wins: ['x-tudo'] })
    expect(nextRound(g, ['inventada']).wins).toEqual(['fazer-o-l'])
  })
  it('desfazer tira a última bola e só os prêmios que ela completou', () => {
    const a = { card: 1, kind: 'linha', ball: 2 }, b = { card: 2, kind: 'linha', ball: 3 }
    expect(undoLast({ drawn: [5, 6, 7], winners: [a, b] })).toEqual({ drawn: [5, 6], winners: [a] })
  })
})
