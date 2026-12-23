import { createStore, del, entries, set } from 'idb-keyval'
import { DEFAULT_GAME, normalizeGame, type Game } from './bingo'
import { WIN_KINDS } from './patterns'

const db = createStore('bingo-familia', 'jogos')

export async function loadGames(): Promise<Game[]> {
  const all = await entries<string, Game>(db)
  return all.map(([, g]) => {
    // Quem abriu o site antes das formas personalizadas recebe as do jogo padrão.
    const old = g.id === DEFAULT_GAME.id && !('customWins' in g)
    return normalizeGame(old ? { ...(g as Game), customWins: DEFAULT_GAME.customWins, wins: !(g as Game).drawn.length && WIN_KINDS.every(k => (g as Game).wins.includes(k)) ? DEFAULT_GAME.wins : (g as Game).wins } : g)
  }).filter(g => g !== undefined).sort((a, b) => b.updatedAt - a.updatedAt)
}
const asDataUrl = (blob: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader()
  r.onload = () => ok(r.result as string); r.onerror = () => no(r.error)
  r.readAsDataURL(blob)
})
export async function buildDefaultGame(): Promise<Game> {
  const [titleImage, cardImage] = await Promise.all(['jogo', 'cartela'].map(async name => {
    const res = await fetch(`${import.meta.env.BASE_URL}padrao/${name}.webp`)
    if (!res.ok) throw new Error(`imagem ${name}: ${res.status}`)
    return asDataUrl(await res.blob())
  }))
  return { ...DEFAULT_GAME, titleImage, cardImage, updatedAt: Date.now() }
}
/** Acrescenta o jogo padrão uma única vez; se for excluído, não volta sozinho. */
export async function firstVisitGame(existing: Game[]): Promise<Game | undefined> {
  const flag = 'bingo-jogo-padrao'
  if (localStorage.getItem(flag) || existing.some(g => g.id === DEFAULT_GAME.id)) return
  const game = await buildDefaultGame()
  await putGame(game)
  localStorage.setItem(flag, '1')
  return game
}

export const putGame = (g: Game) => set(g.id, g, db)
export const removeGame = (id: string) => del(id, db)

export function exportGames(games: Game[], name: string) {
  const blob = new Blob([JSON.stringify({ app: 'bingo-familia', version: 1, games })], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${name.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'bingo'}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}

/** Nunca sobrescreve: um jogo que já existe aqui entra como cópia, com as mesmas cartelas. */
export async function readImport(file: File, existing: Game[]): Promise<Game[]> {
  let data: unknown
  try { data = JSON.parse(await file.text()) } catch { throw new Error('Este arquivo não é uma cópia de jogos do bingo.') }
  const list = (data as { games?: unknown })?.games
  const games = (Array.isArray(list) ? list : []).map(normalizeGame).filter(g => g !== undefined)
  if (!games.length) throw new Error('Nenhum jogo de bingo foi encontrado neste arquivo.')
  const ids = new Set(existing.map(g => g.id))
  return games.map(g => {
    const copy = ids.has(g.id) ? { ...g, id: crypto.randomUUID(), name: `${g.name} (importado)` } : g
    ids.add(copy.id)
    return copy
  })
}

/** Reduz a imagem e preserva transparência. */
export async function readImage(file: File, maxSide = 1400): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const w = img.naturalWidth || 1000, h = img.naturalHeight || 600
    const k = Math.min(1, maxSide / Math.max(w, h))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * k)); canvas.height = Math.max(1, Math.round(h * k))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.92)
  } catch {
    throw new Error('Não consegui abrir essa imagem. Tente um arquivo PNG ou JPG.')
  } finally { URL.revokeObjectURL(url) }
}
