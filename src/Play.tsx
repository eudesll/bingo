import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import confetti from 'canvas-confetti'
import { ArrowLeft, Dices, Maximize, Minimize, Pause, Play as PlayIcon, RotateCcw, Search, Volume2, VolumeX, X } from 'lucide-react'
import { BALL_COLORS, cardLabel, checkWin, colorOf, drawNext, letterOf, LETTERS, lotCode, makeCards, range, TOTAL, WINS, type Game, type Winner, type WinStatus } from './bingo'
import { hush, playClack, playRattle, playReveal, playRoll, playWin, prepare, say } from './audio'
import { GlobeScene } from './scene'
import { Ball, BingoCard, Confirm, Dialog, PatternIcon, type Ask } from './ui'
import { Garland } from './Scenery'

const MIX = 1900, FLIGHT = 850, SHOW = 2700, ROLL = 1750

export function Play({ game, onChange }: { game: Game; onChange: (g: Game) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLElement>(null)
  const lastVoice = useRef(game.voice || 'dora' as const)
  const scene = useRef<GlobeScene>(undefined)
  const live = useRef(game)
  live.current = game
  const timers = useRef<number[]>([])
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  // A bola é salva assim que é sorteada, mas só aparece no painel quando sai do globo.
  const [hidden, setHidden] = useState(0)
  const [auto, setAuto] = useState(false)
  const [checking, setChecking] = useState(false)
  const [ask, setAsk] = useState<Ask>()
  const [party, setParty] = useState<Winner>()
  const [full, setFull] = useState(false)
  const [no3d, setNo3d] = useState(false)

  const shown = hidden ? game.drawn.slice(0, -hidden) : game.drawn
  const current = shown.at(-1)
  const called = useMemo(() => new Set(shown), [shown.length, game.drawn])
  const done = game.drawn.length >= TOTAL
  const paused = checking || !!ask || !!party
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))

  useEffect(() => {
    let alive = true
    void document.fonts.load('20px "Titan One"').catch(() => {}).then(() => {
      if (!alive) return
      try {
        const css = getComputedStyle(document.documentElement)
        const g = live.current
        const color = (name: string) => css.getPropertyValue(name).trim()
        scene.current = new GlobeScene(canvas.current!, stage.current!, { metal: color('--metal'), glow: color('--glow'), wood: color('--wood') }, g.drawn,
          () => { if (live.current.sound) playClack() })
        scene.current.restore(g.drawn)
      } catch (e) { console.warn('Sem 3D neste navegador', e); setNo3d(true) }
    })
    return () => {
      alive = false
      timers.current.forEach(clearTimeout)
      scene.current?.dispose()
      scene.current = undefined
      hush()
      confetti.reset()
    }
  }, [])

  // Mantém a tela acesa durante a festa.
  useEffect(() => {
    let wake: WakeLockSentinel | undefined, alive = true
    const get = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { if (alive) wake = w; else void w.release() }, () => {})
    }
    const onFull = () => setFull(!!document.fullscreenElement)
    get()
    document.addEventListener('visibilitychange', get)
    document.addEventListener('fullscreenchange', onFull)
    return () => {
      alive = false
      void wake?.release()
      document.removeEventListener('visibilitychange', get)
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [])

  const toTray = () => {
    if (scene.current?.sendToTray() && live.current.sound) later(500, () => playRoll((ROLL - 500) / 1000))
  }
  const draw = () => {
    const g = live.current
    if (lock.current || paused) return
    const n = drawNext(g.drawn)
    if (!n) return
    lock.current = true
    setBusy(true)
    setHidden(1)
    onChange({ ...g, drawn: [...g.drawn, n], updatedAt: Date.now() })
    hush()
    if (g.sound) playRattle(MIX / 1000)
    prepare(g.voice, n)
    toTray()
    scene.current?.mix()
    later(MIX, () => scene.current?.release(n))
    later(MIX + FLIGHT, () => {
      setHidden(0)
      if (live.current.sound) playReveal()
      later(350, () => void say(live.current.voice, n))
    })
    later(MIX + FLIGHT + 900, () => { lock.current = false; setBusy(false) })
    later(MIX + FLIGHT + SHOW, () => { if (!lock.current) toTray() })
  }

  useEffect(() => { if (done) setAuto(false) }, [done])
  useEffect(() => {
    if (!auto || busy || paused || done) return
    const t = setTimeout(draw, Math.max(0, (game.drawn.length ? game.autoSeconds * 1000 : 0) - 900))
    return () => clearTimeout(t)
  }, [auto, busy, paused, done, game.autoSeconds])

  const toggleFull = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})
  const openCheck = () => { if (!lock.current) setChecking(true) }
  const keys = useRef<(e: KeyboardEvent) => void>(undefined)
  keys.current = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (party) { if (['Escape', 'Enter', ' '].includes(e.key) && !e.repeat) { e.preventDefault(); setParty(undefined) } return }
    if (paused || (e.target as HTMLElement).matches('input')) return
    const k = e.key.toLowerCase()
    if (k === ' ') { e.preventDefault(); if (!e.repeat) draw() }
    else if (k === 'c') { e.preventDefault(); openCheck() }
    else if (k === 'f') toggleFull()
    else if (k === 'a' && !done) setAuto(v => !v)
  }
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current!(e)
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])

  const award = (card: number, s: WinStatus) => {
    const g = live.current
    const winner = { card, kind: s.kind, ball: s.ball }
    onChange({ ...g, winners: [...g.winners, winner], updatedAt: Date.now() })
    setChecking(false)
    setAuto(false)
    setParty(winner)
    if (g.sound) playWin()
    later(1500, () => void say(g.voice, s.kind))
    const colors = [...BALL_COLORS, '#ffd86b', '#ffffff']
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!calm) for (const i of range(9)) later(i * 420, () => {
      void confetti({ particleCount: 90, spread: 75, startVelocity: 62, angle: i % 2 ? 122 : 58, origin: { x: i % 2 ? 1 : 0, y: 0.85 }, colors, scalar: 1.35, zIndex: 60 })
    })
  }

  const restart = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    lock.current = false
    setBusy(false); setHidden(0); setAuto(false)
    hush()
    scene.current?.reset()
    onChange({ ...live.current, drawn: [], winners: [], updatedAt: Date.now() })
  }

  return (
    <main className="play">
      <div className="globe"><canvas ref={canvas} aria-hidden /></div>
      <Garland theme={game.theme} flash={shown.length} color={current ? colorOf(current) : undefined} party={!!party} />

      <section className="side">
        <header className="title">{game.titleImage ? <img src={game.titleImage} alt={game.name} /> : <h1>{game.name}</h1>}</header>
        <ul className="prizes" aria-label="Formas de ganhar">
          {game.wins.map(k => {
            const w = game.winners.filter(x => x.kind === k)
            return <li key={k} className={w.length ? 'taken' : ''}><PatternIcon kind={k} /><span><b>{WINS[k].label}</b>
              <small>{w.length ? `Cartela ${w.map(x => cardLabel(x.card)).join(', ')}` : 'Valendo'}</small></span></li>
          })}
        </ul>
      </section>

      <section className="stage" ref={stage} aria-label="Globo">
        {no3d && <div className="flat"><Ball key={current ?? 0} n={current ?? 75} size="min(30vw, 44vh)" /><div>{shown.slice(-7, -1).reverse().map(n => <Ball key={n} n={n} />)}</div></div>}
      </section>
      {shown.length > 0 && <span className="tray-label">Últimas bolas</span>}

      <section className="numbers">
        <div className="call" aria-live="polite" key={current ?? 0}>
          {current ? <strong style={{ '--c': colorOf(current) } as CSSProperties}><em>{letterOf(current)}</em>{current}</strong>
            : <span>{busy ? 'Girando o globo…' : 'Tudo pronto para a primeira bola'}</span>}
        </div>
        <div className="board" role="img" aria-label={`Números sorteados: ${shown.join(', ') || 'nenhum'}`}>
          {LETTERS.map((l, col) => (
            <div key={l} className="board-col" style={{ '--c': BALL_COLORS[col] } as CSSProperties}>
              <b>{l}</b>
              {range(15).map(i => {
                const n = col * 15 + i + 1
                return <span key={n} className={`${called.has(n) ? 'on' : ''} ${n === current ? 'now' : ''}`}>{n}</span>
              })}
            </div>
          ))}
        </div>
        <p className="counter"><b>{shown.length}</b> de {TOTAL} bolas</p>
      </section>

        <nav className="controls" onClick={e => (e.target as HTMLElement).closest('button')?.blur()}>
          <button className="btn primary draw" onClick={draw} disabled={busy || done}><Dices /> {done ? 'Todas as bolas saíram' : 'Sortear bola'}</button>
          <button className={`btn ghost ${auto ? 'active' : ''}`} onClick={() => setAuto(v => !v)} disabled={done} aria-pressed={auto}>{auto ? <Pause /> : <PlayIcon />} {auto ? 'Pausar' : 'Automático'}</button>
          <button className="btn gold" onClick={openCheck} disabled={busy}><Search /> Conferir cartela</button>
          <span className="icons">
            <button className="icon" title="Voz" aria-label="Voz" aria-pressed={!!game.voice} onClick={() => { if (game.voice) { hush(); lastVoice.current = game.voice } onChange({ ...game, voice: game.voice ? '' : lastVoice.current }) }}>{game.voice ? <Volume2 /> : <VolumeX />}</button>
            <button className="icon" title="Nova rodada" aria-label="Nova rodada" disabled={!game.drawn.length} onClick={() => setAsk({
              title: 'Começar nova rodada?', yes: 'Nova rodada', run: restart,
              text: 'Todas as bolas voltam para o globo e os ganhadores desta rodada são apagados. As cartelas continuam valendo.',
            })}><RotateCcw /></button>
            <button className="icon" title="Tela cheia (F)" aria-label="Tela cheia" onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</button>
            <a className="icon" title="Sair do jogo" aria-label="Sair do jogo" href="#/" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen() }}><ArrowLeft /></a>
          </span>
        </nav>

      {checking && <Check game={game} onAward={award} onClose={() => setChecking(false)} />}
      {ask && <Confirm ask={ask} onClose={() => setAsk(undefined)} />}
      {party && <Party game={game} winner={party} onClose={() => setParty(undefined)} />}
    </main>
  )
}

function Check({ game, onAward, onClose }: { game: Game; onAward: (card: number, s: WinStatus) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const [number, setNumber] = useState<number>()
  const cards = useMemo(() => makeCards(game.seed, game.cardCount), [game.seed, game.cardCount])
  const card = number ? cards[number - 1] : undefined
  const marked = useMemo(() => new Set(game.drawn), [game.drawn])
  const results = card ? game.wins.map(k => checkWin(card, k, game.drawn, game.freeCenter)) : []
  const winning = [...new Set(results.filter(s => !s.missing).flatMap(s => s.cells))]
  const submit = (e: FormEvent) => { e.preventDefault(); setNumber(Number(text) || undefined) }
  return (
    <Dialog title="Conferir cartela" onClose={onClose} wide>
      <form className="row" onSubmit={submit}>
        <input className="card-number" aria-label="Número da cartela" inputMode="numeric" autoFocus placeholder="Número da cartela" value={text}
          onChange={e => { setText(e.target.value.replace(/\D/g, '').slice(0, 3)); setNumber(undefined) }} />
        <button className="btn primary">Conferir</button>
        <button type="button" className="btn ghost" onClick={onClose}><X /> Fechar</button>
      </form>
      {number && !card && <p className="error">Este jogo tem cartelas de 001 a {cardLabel(game.cardCount)}.</p>}
      {!card && !number && <p className="note">O número está no rodapé da cartela. Confira também se o lote impresso é <b>{lotCode(game.seed)}</b>.</p>}
      {card && number && (
        <div className="check">
          <div className="check-card"><BingoCard game={game} card={card} number={number} marked={marked} win={winning} /></div>
          <div className="check-list">
            <h3>{winning.length ? 'Tem bingo nesta cartela!' : 'Ainda não ganhou'}</h3>
            {results.map(s => {
              const mine = game.winners.some(w => w.kind === s.kind && w.card === number)
              const others = game.winners.filter(w => w.kind === s.kind && w.card !== number)
              return (
                <div key={s.kind} className={`check-row ${s.missing ? '' : 'ok'}`}>
                  <PatternIcon kind={s.kind} />
                  <span><b>{WINS[s.kind].label}</b><small>
                    {s.missing ? (s.missing === 1 ? 'Falta 1 número' : `Faltam ${s.missing} números`) : `Fechou na ${s.ball}ª bola`}
                    {others.length > 0 && ` · já saiu para ${others.map(w => cardLabel(w.card)).join(', ')}`}
                  </small></span>
                  {mine ? <em>Premiada</em> : !s.missing && <button className="btn gold" onClick={() => onAward(number, s)}>Bingo!</button>}
                </div>
              )
            })}
            <small className="note">Lote {lotCode(game.seed)}</small>
          </div>
        </div>
      )}
    </Dialog>
  )
}

function Party({ game, winner, onClose }: { game: Game; winner: Winner; onClose: () => void }) {
  const card = useMemo(() => makeCards(game.seed, winner.card)[winner.card - 1], [game.seed, winner.card])
  const s = checkWin(card, winner.kind, game.drawn, game.freeCenter)
  return (
    <div className="party-screen" role="dialog" aria-label="Bingo!" onClick={onClose}>
      <div className="rays" aria-hidden />
      <div className="party-text">
        <h2 aria-label="Bingo!">{'BINGO!'.split('').map((l, i) => <span key={i} aria-hidden style={{ '--i': i, '--c': BALL_COLORS[i % 5] } as CSSProperties}>{l}</span>)}</h2>
        <p>{WINS[winner.kind].label} · Cartela {cardLabel(winner.card)}</p>
        <button className="btn primary big" autoFocus>Continuar o jogo</button>
      </div>
      <div className="party-card"><BingoCard game={game} card={card} number={winner.card} marked={new Set(game.drawn)} win={s.cells} /></div>
    </div>
  )
}
