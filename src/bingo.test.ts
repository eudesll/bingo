import { describe, expect, it } from 'vitest'
import { parseCommand, validateAward } from './match'
import { checkWin, DEFAULT_GAME, drawNext, makeCards, newGame, normalizeGame, WIN_KINDS, WINS } from './bingo'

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
  it('reconhece cada padrão e a bola que o completou', () => {
    for (const kind of WIN_KINDS) for (const cells of WINS[kind].patterns) {
      const drawn = cells.filter(i => i !== 12).map(i => card[i])
      expect(checkWin(card, kind, drawn, true)).toMatchObject({ missing: 0, ball: drawn.length })
      expect(checkWin(card, kind, drawn.slice(1), true).missing).toBe(1)
    }
  })
  it('exige o centro quando ele não é livre', () => {
    const row = [10, 11, 13, 14].map(i => card[i])
    expect(checkWin(card, 'linha', row, true).missing).toBe(0)
    expect(checkWin(card, 'linha', row, false).missing).toBe(1)
  })
  it('usa a linha que fechou primeiro', () => {
    const drawn = [5, 6, 7, 8, 9, 0, 1, 2, 3, 4].map(i => card[i])
    expect(checkWin(card, 'linha', drawn, true).ball).toBe(5)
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
    for (const bad of [null, 'draw', { t: 'apagar' }, { t: 'auto', on: 'sim' }, { t: 'award', card: 1.5, kind: 'linha' }, { t: 'award', card: 1, kind: 'toString' }]) expect(parseCommand(bad)).toBeUndefined()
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
