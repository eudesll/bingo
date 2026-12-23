import { createStore, del, entries, set } from 'idb-keyval'
import { normalizeGame, type Game } from './bingo'

const db = createStore('bingo-familia', 'jogos')

export async function loadGames(): Promise<Game[]> {
  const all = await entries<string, Game>(db)
  return all.map(([, g]) => g).sort((a, b) => b.updatedAt - a.updatedAt)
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
