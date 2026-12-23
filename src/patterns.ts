import type { Game } from './bingo'

export interface CustomWin { id: string; name: string; cells: number[] }
export interface Pattern { label: string; hint: string; patterns: number[][] }
type Holder = Pick<Game, 'customWins'>

export const MAX_CUSTOM = 30
export const NAME_LIMIT = 30
const five = [0, 1, 2, 3, 4]

export const WINS: Record<string, Pattern> = {
  linha: { label: 'Linha', hint: 'Cinco números na horizontal', patterns: five.map(r => five.map(c => r * 5 + c)) },
  coluna: { label: 'Coluna', hint: 'Cinco números na vertical', patterns: five.map(c => five.map(r => r * 5 + c)) },
  diagonal: { label: 'Diagonal', hint: 'De um canto ao outro', patterns: [five.map(i => i * 6), five.map(i => i * 4 + 4)] },
  cantos: { label: 'Quatro cantos', hint: 'Os quatro cantos da cartela', patterns: [[0, 4, 20, 24]] },
  cheia: { label: 'Cartela cheia', hint: 'Todos os números da cartela', patterns: [five.flatMap(r => five.map(c => r * 5 + c))] },
}
export const WIN_KINDS = Object.keys(WINS)

/** Todas as formas do jogo, ativas ou não: as prontas e as criadas por alguém. */
export const allWins = (game: Holder) => [...WIN_KINDS, ...game.customWins.map(c => c.id)]

export function winOf(game: Holder, kind: string): Pattern {
  if (Object.hasOwn(WINS, kind)) return WINS[kind]
  const c = game.customWins.find(x => x.id === kind)
  if (!c) return { label: 'Forma removida', hint: '', patterns: [] }
  return { label: c.name, hint: `${c.cells.length} ${c.cells.length === 1 ? 'casa' : 'casas'}`, patterns: [c.cells] }
}

/** Uma forma feita só do centro livre já nasceria ganha. */
export const playable = (cells: number[]) => cells.some(i => i !== 12)

export function normalizeCustomWins(raw: unknown): CustomWin[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>(WIN_KINDS), list: CustomWin[] = []
  for (const x of raw as Partial<CustomWin>[]) {
    if (!x || typeof x.id !== 'string' || !/^[\w-]{1,40}$/.test(x.id) || seen.has(x.id) || typeof x.name !== 'string' || !x.name.trim() || !Array.isArray(x.cells)) continue
    const cells = [...new Set(x.cells)].filter(i => Number.isInteger(i) && i >= 0 && i < 25).sort((a, b) => a - b)
    if (!playable(cells)) continue
    seen.add(x.id)
    list.push({ id: x.id, name: x.name.trim().slice(0, NAME_LIMIT), cells })
    if (list.length === MAX_CUSTOM) break
  }
  return list
}

const draw = (id: string, name: string, ...rows: string[]): CustomWin =>
  ({ id, name, cells: [...rows.join('')].flatMap((c, i) => (c === 'X' ? [i] : [])) })

/** Formas do jogo padrão. Cada id tem uma gravação própria em public/voz. */
export const PARTY_WINS: CustomWin[] = [
  draw('fazer-o-l', 'Fazer o L', 'X....', 'X....', 'X....', 'X....', 'XXXXX'),
  draw('pinheirinho', 'Pinheirinho', '..X..', '.XXX.', 'XXXXX', '..X..', '..X..'),
  draw('x-tudo', 'X-Tudo', 'X...X', '.X.X.', '..X..', '.X.X.', 'X...X'),
  draw('panetone', 'Panetone sem passas', '.....', '.XXX.', '.X.X.', '.XXX.', '.....'),
  draw('sorriso', 'Sorriso banguela', '.....', '.X.X.', '.....', 'X...X', '.X.X.'),
  draw('brinde', 'Taça do brinde', 'X...X', '.X.X.', '..X..', '..X..', '.XXX.'),
  draw('seta', 'Seta pro banheiro', '..X..', '...X.', 'XXXXX', '...X.', '..X..'),
  draw('coracao', 'Coração de mãe', '.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'),
  draw('foto-da-familia', 'Moldura da foto da família', 'XXXXX', 'X...X', 'X...X', 'X...X', 'XXXXX'),
]

/** Nome da gravação que anuncia a vitória; formas sem gravação usam o anúncio geral. */
export function winClip(game: Holder, kind: string) {
  if (Object.hasOwn(WINS, kind)) return kind
  const mine = game.customWins.find(c => c.id === kind)
  return PARTY_WINS.some(p => p.id === kind && p.name === mine?.name) ? kind : 'bingo'
}
