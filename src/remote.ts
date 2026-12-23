import type { DataConnection, Peer } from 'peerjs'
import { parseCommand, type Command, type MatchState } from './match'

/**
 * Controle remoto por WebRTC. O servidor público do PeerJS só apresenta os aparelhos;
 * depois disso a conversa é cifrada entre eles. Quem não tem o código do QR não encontra a TV.
 */
const PREFIX = 'jbingo-'
const PING = 2500, LOST = 9000, RETRY = 2500
export type Link = 'procurando' | 'conectado' | 'perdido'

export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')
export const validToken = (t: string) => /^[0-9a-f]{24}$/.test(t)
export const controlUrl = (token: string) => `${location.origin}${location.pathname}#/controle/${token}`

export function host(token: string, on: { command: (c: Command) => void; connected: (n: number) => void; ready: (ok: boolean) => void }) {
  let closed = false, peer: Peer | undefined, state: MatchState | undefined, retry = 0
  const seen = new Map<DataConnection, number>()
  const count = () => on.connected(seen.size)
  const drop = (c: DataConnection) => { if (seen.delete(c)) { c.close(); count() } }

  const start = async () => {
    clearTimeout(retry)
    try {
      const { Peer } = await import('peerjs')
      if (closed) return
      const p = peer = new Peer(PREFIX + token)
      const again = () => {
        if (closed || p !== peer) return
        peer = undefined
        p.destroy(); on.ready(false)
        clearTimeout(retry); retry = window.setTimeout(start, RETRY)
      }
      p.on('open', () => on.ready(true))
      p.on('connection', c => {
        c.on('open', () => { seen.set(c, Date.now()); count(); if (state) c.send({ state }) })
        c.on('data', raw => {
          if (!seen.has(c)) return
          seen.set(c, Date.now())
          if ((raw as { ping?: number })?.ping) { c.send({ pong: 1 }); return }
          const cmd = parseCommand(raw)
          if (cmd) on.command(cmd)
        })
        c.on('close', () => drop(c)); c.on('error', () => drop(c))
      })
      // Sem o servidor de apresentação, as conexões prontas continuam; só refaz se não houver nenhuma.
      p.on('disconnected', () => { if (closed || p.destroyed) return; if (seen.size) p.reconnect(); else again() })
      p.on('error', () => { if (!seen.size) again() })
    } catch { if (!closed) retry = window.setTimeout(start, RETRY) }
  }
  void start()
  const sweep = setInterval(() => { for (const [c, at] of seen) if (Date.now() - at > LOST) drop(c) }, PING)
  return {
    push(s: MatchState) { state = s; for (const c of seen.keys()) if (c.open) c.send({ state }) },
    close() { closed = true; clearInterval(sweep); clearTimeout(retry); peer?.destroy() },
  }
}

export function join(token: string, on: { state: (s: MatchState) => void; link: (l: Link) => void }) {
  let closed = false, peer: Peer | undefined, conn: DataConnection | undefined, last = Date.now(), retry = 0, once = false
  const again = () => {
    if (closed) return
    on.link(once ? 'perdido' : 'procurando')
    peer?.destroy(); peer = conn = undefined
    clearTimeout(retry); retry = window.setTimeout(start, RETRY)
  }
  const start = async () => {
    clearTimeout(retry)
    last = Date.now()
    try {
      const { Peer } = await import('peerjs')
      if (closed) return
      const p = peer = new Peer()
      const mine = (f: () => void) => () => { if (p === peer) f() }
      p.on('open', mine(() => {
        const c = conn = p.connect(PREFIX + token, { reliable: true })
        c.on('open', mine(() => { last = Date.now() }))
        c.on('data', raw => {
          if (p !== peer) return
          last = Date.now()
          const { state } = (raw ?? {}) as { state?: MatchState }
          if (state) { once = true; on.link('conectado'); on.state(state) }
        })
        c.on('close', mine(again))
      }))
      p.on('error', mine(() => { if (!conn?.open) again() }))
    } catch { again() }
  }
  void start()
  const beat = setInterval(() => {
    if (conn?.open) conn.send({ ping: 1 })
    if (peer && Date.now() - last > LOST) again()
  }, PING)
  return {
    /** Devolve falso se não havia conexão: um comando nunca fica na fila para sair atrasado. */
    send(c: Command) { if (!conn?.open) return false; conn.send(c); return true },
    close() { closed = true; clearInterval(beat); clearTimeout(retry); peer?.destroy() },
  }
}
