import { cardLabel, checkWin, makeCards, type Game, type WinKind, type Winner } from './bingo'
import { allWins } from './patterns'

/** O que o apresentador vê, venha da TV ou do próprio celular. As imagens não trafegam. */
export interface MatchState {
  game: Omit<Game, 'titleImage' | 'cardImage'>
  /** Bolas já sorteadas que ainda não apareceram para o público (0 ou 1). */
  hidden: number
  busy: boolean
  auto: boolean
  party?: Winner
}
export type Command =
  | { t: 'draw' } | { t: 'repeat' } | { t: 'resume' } | { t: 'undo' }
  | { t: 'restart'; wins: WinKind[] }
  | { t: 'auto'; on: boolean } | { t: 'voice'; on: boolean }
  | { t: 'award'; card: number; kind: WinKind }

const isId = (x: unknown): x is string => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)

/** Mensagens chegam de outro aparelho: só passa o que tem o formato certo. */
export function parseCommand(raw: unknown): Command | undefined {
  if (!raw || typeof raw !== 'object') return
  const { t, on, card, kind, wins } = raw as Record<string, unknown>
  if (t === 'draw' || t === 'repeat' || t === 'resume' || t === 'undo') return { t }
  if ((t === 'auto' || t === 'voice') && typeof on === 'boolean') return { t, on }
  if (t === 'award' && Number.isInteger(card) && isId(kind)) return { t, card: card as number, kind }
  if (t === 'restart' && Array.isArray(wins) && wins.length <= 40 && wins.every(isId)) return { t, wins }
}

/** Confere de novo antes de premiar: devolve o ganhador ou nada, se a cartela não fechou. */
export function validateAward(game: MatchState['game'], card: number, kind: WinKind, drawn: number[]): Winner | undefined {
  if (card < 1 || card > game.cardCount || !game.wins.includes(kind)) return
  if (game.winners.some(w => w.card === card && w.kind === kind)) return
  const s = checkWin(game, makeCards(game.seed, card)[card - 1], kind, drawn)
  return s.missing ? undefined : { card, kind, ball: s.ball }
}

/** Começa outra rodada com as formas escolhidas; se nenhuma for válida, mantém as atuais. */
export function nextRound(game: MatchState['game'], wins: WinKind[]): Pick<Game, 'drawn' | 'winners' | 'wins'> {
  const valid = allWins(game).filter(k => wins.includes(k))
  return { drawn: [], winners: [], wins: valid.length ? valid : game.wins }
}

export function toState(game: Game, rest: Omit<MatchState, 'game'>): MatchState {
  const { titleImage: _t, cardImage: _c, ...light } = game
  return { game: light, ...rest }
}
export const winnersOf = (game: MatchState['game'], kind: WinKind) =>
  game.winners.filter(w => w.kind === kind).map(w => cardLabel(w.card)).join(', ')
