import { allWins, normalizeCustomWins, PARTY_WINS, WIN_KINDS, winOf, type CustomWin } from './patterns'

export const LETTERS = ['B', 'I', 'N', 'G', 'O'] as const
export const BALL_COLORS = ['#2b6df0', '#dc2f42', '#8a45d6', '#138a52', '#e57a12']
export const TOTAL = 75
export const MAX_CARDS = 500

/** Id de uma forma de ganhar: uma das prontas ou uma criada no jogo. */
export type WinKind = string
export type PerPage = 1 | 2 | 4 | 6
export type Voice = 'dora' | 'alex' | ''
export type ThemeId = 'natal' | 'arraial' | 'tropical' | 'carnaval' | 'classico'

export interface Winner { card: number; kind: WinKind; ball: number }
export interface Game {
  id: string
  name: string
  theme: ThemeId
  titleImage?: string
  cardImage?: string
  /** As cartelas são derivadas deste número: mesma semente, mesmas cartelas. */
  seed: number
  cardCount: number
  perPage: PerPage
  freeCenter: boolean
  /** Formas que valem na rodada atual. */
  wins: WinKind[]
  /** Formas criadas para este jogo, disponíveis em qualquer rodada. */
  customWins: CustomWin[]
  voice: Voice
  sound: boolean
  autoSeconds: number
  drawn: number[]
  winners: Winner[]
  updatedAt: number
}

export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const columnOf = (n: number) => Math.floor((n - 1) / 15)
export const letterOf = (n: number) => LETTERS[columnOf(n)]
export const colorOf = (n: number) => BALL_COLORS[columnOf(n)]
export const cardLabel = (n: number) => String(n).padStart(3, '0')
/** Código curto impresso na cartela, para notar cartelas de outro lote. */
export const lotCode = (seed: number) => seed.toString(36).toUpperCase().padStart(7, '0').slice(-4)

export function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0]
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Gera cartelas únicas, linha a linha (índice = linha * 5 + coluna).
 * ATENÇÃO: mudar este algoritmo invalida cartelas já impressas.
 */
export function makeCards(seed: number, count: number): number[][] {
  const rand = mulberry32(seed)
  const seen = new Set<string>()
  const cards: number[][] = []
  while (cards.length < count) {
    const card = new Array<number>(25)
    for (let c = 0; c < 5; c++) {
      const pool = range(15).map(i => c * 15 + i + 1)
      for (let r = 0; r < 5; r++) card[r * 5 + c] = pool.splice(Math.floor(rand() * pool.length), 1)[0]
    }
    // A comparação ignora o centro, que pode ser livre.
    const key = card.filter((_, i) => i !== 12).join()
    if (!seen.has(key)) { seen.add(key); cards.push(card) }
  }
  return cards
}

export interface WinStatus { kind: WinKind; missing: number; ball: number; cells: number[] }

/** Melhor situação da cartela para uma forma de ganhar. `ball` é a ordem da bola que completou. */
export function checkWin(game: Pick<Game, 'customWins' | 'freeCenter'>, card: number[], kind: WinKind, drawn: number[]): WinStatus {
  const order = new Map(drawn.map((n, i) => [n, i + 1]))
  let best: WinStatus | undefined
  for (const cells of winOf(game, kind).patterns) {
    let missing = 0, ball = 0
    for (const i of cells) {
      if (game.freeCenter && i === 12) continue
      const at = order.get(card[i])
      if (at) ball = Math.max(ball, at)
      else missing++
    }
    if (!best || missing < best.missing || (missing === best.missing && ball < best.ball)) best = { kind, missing, ball, cells }
  }
  return best ?? { kind, missing: 25, ball: 0, cells: [] }
}

/** Devolve a última bola ao globo e retira os prêmios que dependiam dela. */
export function undoLast(game: Pick<Game, 'drawn' | 'winners'>): Pick<Game, 'drawn' | 'winners'> {
  const drawn = game.drawn.slice(0, -1)
  return { drawn, winners: game.winners.filter(w => w.ball <= drawn.length) }
}

/** Sorteio justo: usa o gerador criptográfico e descarta valores que criariam viés. */
export function drawNext(drawn: number[]): number | undefined {
  const left = range(TOTAL).map(i => i + 1).filter(n => !drawn.includes(n))
  if (!left.length) return
  const limit = Math.floor(2 ** 32 / left.length) * left.length
  let r: number
  do r = randomSeed(); while (r >= limit)
  return left[r % left.length]
}

export function newGame(): Game {
  return {
    id: crypto.randomUUID(), name: '', theme: 'natal', seed: randomSeed(), cardCount: 40, perPage: 4,
    freeCenter: true, wins: [...WIN_KINDS], customWins: [], voice: 'dora', sound: true, autoSeconds: 6,
    drawn: [], winners: [], updatedAt: Date.now(),
  }
}

/** Jogo que já vem no site. Id e semente fixos: as cartelas são iguais em qualquer computador. */
export const DEFAULT_GAME: Game = {
  ...newGame(), id: 'jingle-bingo-milfont', name: 'Jingle Bingo dos Milfont', theme: 'natal', seed: 20261225, cardCount: 30,
  wins: ['fazer-o-l'], customWins: PARTY_WINS,
}

export const THEMES: Record<ThemeId, string> = {
  natal: 'Natal', arraial: 'Arraial', tropical: 'Tropical', carnaval: 'Carnaval', classico: 'Salão clássico',
}

const clamp = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback
const image = (v: unknown) => (typeof v === 'string' && v.startsWith('data:image/') ? v : undefined)

/** Aceita dados de um arquivo importado e devolve um jogo sempre válido. */
export function normalizeGame(raw: unknown): Game | undefined {
  if (!raw || typeof raw !== 'object') return
  const g = raw as Record<string, unknown>
  if (typeof g.name !== 'string' || typeof g.seed !== 'number') return
  const base = newGame()
  const customWins = normalizeCustomWins(g.customWins), kinds = allWins({ customWins })
  const wins = Array.isArray(g.wins) ? kinds.filter(k => (g.wins as unknown[]).includes(k)) : []
  const cardCount = clamp(g.cardCount, 1, MAX_CARDS, base.cardCount)
  const drawn = Array.isArray(g.drawn)
    ? [...new Set(g.drawn as unknown[])].filter((n): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= TOTAL)
    : []
  const winners = Array.isArray(g.winners)
    ? (g.winners as Winner[]).filter(w => w && Number.isInteger(w.card) && w.card >= 1 && w.card <= cardCount && kinds.includes(w.kind) && Number.isInteger(w.ball))
        .map(({ card, kind, ball }) => ({ card, kind, ball }))
    : []
  return {
    id: typeof g.id === 'string' && g.id ? g.id : base.id,
    name: g.name.slice(0, 60),
    theme: typeof g.theme === 'string' && Object.hasOwn(THEMES, g.theme) ? (g.theme as ThemeId) : 'natal',
    titleImage: image(g.titleImage), cardImage: image(g.cardImage),
    seed: g.seed >>> 0, cardCount,
    perPage: ([1, 2, 4, 6] as unknown[]).includes(g.perPage) ? (g.perPage as PerPage) : 4,
    freeCenter: g.freeCenter !== false, wins: wins.length ? wins : base.wins, customWins,
    // Versões antigas guardavam apenas ligado/desligado.
    voice: g.voice === 'alex' ? 'alex' : g.voice === '' || g.voice === false ? '' : 'dora', sound: g.sound !== false,
    autoSeconds: clamp(g.autoSeconds, 3, 30, 6), drawn, winners, updatedAt: typeof g.updatedAt === 'number' ? g.updatedAt : Date.now(),
  }
}
