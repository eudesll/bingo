import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { BALL_COLORS, cardLabel, colorOf, LETTERS, letterOf, lotCode, range, type Game, type ThemeId } from './bingo'
import type { Pattern } from './patterns'

export function Ball({ n, size, className = '' }: { n: number; size?: string; className?: string }) {
  return (
    <span className={`ball ${className}`} style={{ '--c': colorOf(n), ...(size && { '--size': size }) } as CSSProperties}>
      <span><small>{letterOf(n)}</small>{n}</span>
    </span>
  )
}

/** Clima do tema: neve, vaga-lumes, bolhas, confete ou poeira dourada. */
export function Ambience({ theme }: { theme: ThemeId }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const colors = { natal: ['#ffffff'], arraial: ['#ffc45c', '#ff9d42'], tropical: ['#9ff5ec', '#ffffff'], carnaval: ['#ffd23f', '#ff4f9a', '#3ee0c5', '#8f7bff'], classico: ['#f3cf83'] }[theme]
    const dy = { natal: 0.045, arraial: -0.018, tropical: -0.04, carnaval: 0.06, classico: -0.01 }[theme]
    const ps = range(theme === 'natal' ? 110 : 60).map(() => ({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random(), a: Math.random() * 7, c: colors[Math.floor(Math.random() * colors.length)] }))
    let raf = 0, last = 0
    const fit = () => { canvas.width = innerWidth; canvas.height = innerHeight; if (still) paint(0) }
    const paint = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const { width: w, height: h } = canvas
      g.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y += dy * p.s * dt; p.a += dt * (0.5 + p.s)
        p.x += Math.sin(p.a) * 0.012 * dt
        if (p.y > 1.03) p.y = -0.03
        if (p.y < -0.03) p.y = 1.03
        const x = p.x * w, y = p.y * h, k = (h / 900) * p.s
        g.fillStyle = g.strokeStyle = p.c
        g.globalAlpha = theme === 'natal' ? 0.25 + p.s * 0.35 : 0.3 + 0.35 * Math.abs(Math.sin(p.a))
        g.beginPath()
        if (theme === 'carnaval') {
          g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 2)); g.fillRect(-5 * k, -3 * k, 10 * k, 6 * k); g.restore()
        } else if (theme === 'tropical') { g.lineWidth = 1.2; g.arc(x, y, 7 * k, 0, 7); g.stroke() }
        else { g.arc(x, y, 2.6 * k, 0, 7); g.fill() }
      }
      if (!still) raf = requestAnimationFrame(paint)
    }
    fit()
    addEventListener('resize', fit)
    if (!still) raf = requestAnimationFrame(paint)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit) }
  }, [theme])
  return <canvas ref={ref} className="ambience" aria-hidden />
}

export function BingoCard({ game, card, number, marked, win }: {
  game: Pick<Game, 'name' | 'cardImage' | 'freeCenter' | 'seed'>; card: number[]; number: number; marked?: Set<number>; win?: number[]
}) {
  return (
    <article className={`bcard ${game.cardImage ? 'has-image' : ''}`} aria-label={`Cartela ${number}`}>
      <div className="bcard-in">
        <header>
          {game.cardImage ? <img src={game.cardImage} alt={game.name} />
            : <strong style={{ '--len': Math.max(8, game.name.length || 5) } as CSSProperties}>{game.name || 'Bingo'}</strong>}
        </header>
        <div className="bgrid">
          {LETTERS.map((l, c) => <b key={l} style={{ '--c': BALL_COLORS[c] } as CSSProperties}>{l}</b>)}
          {card.map((n, i) => {
            const free = game.freeCenter && i === 12
            return (
              <span key={i} className={`${free ? 'free' : ''} ${marked && (free || marked.has(n)) ? 'hit' : ''} ${win?.includes(i) ? 'win' : ''}`}
                style={{ '--c': BALL_COLORS[i % 5] } as CSSProperties}>
                {free ? <svg viewBox="0 0 24 24" aria-label="Livre"><path d="m12 1.500 3.200 6.800 7.300.9-5.400 5.100 1.400 7.400L12 18.100l-6.500 3.600 1.400-7.400L1.500 9.200l7.300-.9z" /></svg> : n}
              </span>
            )
          })}
        </div>
        <footer><span>Cartela <b>{cardLabel(number)}</b></span><span>Lote {lotCode(game.seed)}</span></footer>
      </div>
    </article>
  )
}

/** Miniatura de uma forma; com várias possibilidades, mostra uma do meio. */
export function PatternIcon({ of }: { of: Pattern }) {
  const cells = of.patterns[of.patterns.length > 2 ? Math.floor(of.patterns.length / 2) : 0] ?? []
  return <span className="pattern" aria-hidden>{range(25).map(i => <i key={i} className={cells.includes(i) ? 'on' : ''} />)}</span>
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} onCancel={e => { e.preventDefault(); onClose() }}
      onMouseDown={e => { if (e.target === ref.current) onClose() }}>
      <div className="dialog-in"><h2>{title}</h2>{children}</div>
    </dialog>
  )
}

export interface Ask { title: string; text: string; yes: string; run: () => void }
export function Confirm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  return (
    <Dialog title={ask.title} onClose={onClose}>
      <p>{ask.text}</p>
      <div className="row end">
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn danger" onClick={() => { ask.run(); onClose() }}>{ask.yes}</button>
      </div>
    </Dialog>
  )
}

/** Mantém a tela acesa durante a partida. */
export function useWakeLock() {
  useEffect(() => {
    let wake: WakeLockSentinel | undefined, alive = true
    const get = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { if (alive) wake = w; else void w.release() }, () => {})
    }
    get()
    document.addEventListener('visibilitychange', get)
    return () => { alive = false; void wake?.release(); document.removeEventListener('visibilitychange', get) }
  }, [])
}
