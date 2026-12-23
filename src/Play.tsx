import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { renderSVG } from 'uqr'
import { ArrowLeft, CircleHelp, Dices, Maximize, Minimize, Pause, Play as PlayIcon, RotateCcw, Search, Smartphone, Undo2, Volume2, VolumeX } from 'lucide-react'
import { BALL_COLORS, cardLabel, colorOf, drawNext, letterOf, LETTERS, range, TOTAL, undoLast, type Game, type WinKind, type Winner } from './bingo'
import { hush, playClack, playRattle, playReveal, playRoll, prepare, say, unlock } from './audio'
import { GlobeScene } from './scene'
import { Ball, Confirm, Dialog, PatternIcon, useWakeLock, type Ask } from './ui'
import { celebrate, Check, Party } from './Check'
import { winOf } from './patterns'
import { NewRound } from './WinShapes'
import { Hotkeys, Key } from './Hotkeys'
import { nextRound, toState, validateAward, type Command } from './match'
import { controlUrl, host, newToken } from './remote'
import { Garland } from './Scenery'

const MIX = 1900, FLIGHT = 850, SHOW = 2700, ROLL = 1750
const CRANK = 2.2 // segundos de giro a cada clique na manivela
const TOKEN_KEY = 'bingo-controle' // por aba: recarregar a página da TV mantém o celular conectado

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
  const [round, setRound] = useState(false)
  const [help, setHelp] = useState(false)
  const [party, setParty] = useState<Winner>()
  const [full, setFull] = useState(false)
  const [no3d, setNo3d] = useState(false)

  const shown = hidden ? game.drawn.slice(0, -hidden) : game.drawn
  const current = shown.at(-1)
  const called = useMemo(() => new Set(shown), [shown.length, game.drawn])
  const done = game.drawn.length >= TOTAL
  const paused = checking || !!ask || !!party || round || help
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

  useWakeLock()
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => document.removeEventListener('fullscreenchange', onFull)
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
    if (paused || pairing || (e.target as HTMLElement).matches('input')) return
    const k = e.key.toLowerCase()
    if (k === ' ') { e.preventDefault(); if (!e.repeat) draw() }
    else if (k === 'c') { e.preventDefault(); openCheck() }
    else if (k === 'f') toggleFull()
    else if (k === 'a' && !done) setAuto(v => !v)
    else if (k === 'z') askUndo()
    else if (k === 'n') { if (!lock.current) setRound(true) }
    else if (k === 'r') repeat()
    else if (k === 'v') toggleVoice(!game.voice)
    else if (k === 'm') openPair()
    else if (k === '?' || k === 'h') setHelp(true)
  }
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current!(e)
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])

  const award = (card: number, kind: WinKind) => {
    const g = live.current
    const winner = validateAward(g, card, kind, g.drawn)
    if (!winner || lock.current) return
    onChange({ ...g, winners: [...g.winners, winner], updatedAt: Date.now() })
    setChecking(false)
    setAuto(false)
    setParty(winner)
    celebrate(g, winner, later)
  }

  const restart = (wins: WinKind[]) => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    lock.current = false
    setBusy(false); setHidden(0); setAuto(false); setParty(undefined)
    hush()
    scene.current?.reset()
    onChange({ ...live.current, ...nextRound(live.current, wins), updatedAt: Date.now() })
  }

  const undo = () => {
    const g = live.current
    if (lock.current || !g.drawn.length) return
    timers.current.forEach(clearTimeout)
    timers.current = []
    hush()
    setAuto(false); setParty(undefined)
    const next = undoLast(g)
    onChange({ ...g, ...next, updatedAt: Date.now() })
    scene.current?.undo(g.drawn.at(-1)!, next.drawn)
  }
  const askUndo = () => {
    const n = live.current.drawn.at(-1)
    if (!n || lock.current) return
    const lost = live.current.winners.length - undoLast(live.current).winners.length
    setAsk({ title: `Desfazer ${letterOf(n)} ${n}?`, yes: 'Desfazer bola', run: undo,
      text: `A bola volta para o globo e pode sair de novo.${lost ? ' O prêmio que ela completou também será retirado.' : ''}` })
  }
  /** Só diversão: embaralha as bolas à vista de todos, sem sortear. */
  const crank = () => {
    if (lock.current || !scene.current?.crank(CRANK)) return
    if (live.current.sound) playRattle(CRANK)
  }
  const repeat = () => { const n = live.current.drawn.at(-1); if (n && !lock.current) void say(live.current.voice, n) }
  const openPair = () => { unlock(); if (!token) setToken(newToken()); setPairing(true) }

  const toggleVoice = (on: boolean) => {
    const g = live.current
    if (!on) { hush(); lastVoice.current = g.voice || lastVoice.current }
    if (!!g.voice !== on) onChange({ ...g, voice: on ? lastVoice.current : '' })
  }

  // Controle pelo celular
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? '')
  const [pairing, setPairing] = useState(false)
  const [phones, setPhones] = useState(0)
  const [touched, setTouched] = useState(() => navigator.userActivation?.hasBeenActive ?? true)
  useEffect(() => {
    const on = () => { unlock(); setTouched(true) }
    addEventListener('pointerdown', on, { once: true }); addEventListener('keydown', on, { once: true })
    return () => { removeEventListener('pointerdown', on); removeEventListener('keydown', on) }
  }, [])
  const [ready, setReady] = useState(false)
  const remote = useRef<ReturnType<typeof host>>(undefined)
  const onCommand = useRef<(c: Command) => void>(undefined)
  onCommand.current = c => {
    if (c.t === 'draw') draw()
    else if (c.t === 'auto') setAuto(c.on && !done)
    else if (c.t === 'award') award(c.card, c.kind)
    else if (c.t === 'resume') setParty(undefined)
    else if (c.t === 'voice') toggleVoice(c.on)
    else if (c.t === 'repeat') repeat()
    else if (c.t === 'undo') undo()
    else restart(c.wins)
  }
  useEffect(() => {
    if (!token) return
    sessionStorage.setItem(TOKEN_KEY, token)
    const h = remote.current = host(token, { command: c => onCommand.current!(c), connected: setPhones, ready: setReady })
    return () => { h.close(); remote.current = undefined; setPhones(0); setReady(false) }
  }, [token])
  useEffect(() => { remote.current?.push(toState(game, { hidden, busy, auto, party })) }, [token, game, hidden, busy, auto, party])
  useEffect(() => { if (phones) setPairing(false) }, [phones])
  const unpair = () => { sessionStorage.removeItem(TOKEN_KEY); setToken(''); setPairing(false) }

  return (
    <main className={`play ${phones ? 'remote' : ''}`}>
      <div className="globe"><canvas ref={canvas} aria-hidden
        onPointerMove={e => { e.currentTarget.style.cursor = scene.current?.overCrank(e.clientX, e.clientY) ? 'pointer' : '' }}
        onClick={e => { if (scene.current?.overCrank(e.clientX, e.clientY)) crank() }} /></div>
      <Garland theme={game.theme} flash={shown.length} color={current ? colorOf(current) : undefined} party={!!party} />

      <section className="side">
        <header className="title">{game.titleImage ? <img src={game.titleImage} alt={game.name} /> : <h1>{game.name}</h1>}</header>
        <ul className={`prizes ${game.wins.length > 5 ? 'many' : ''}`} aria-label="Formas de ganhar">
          {game.wins.map(k => {
            const w = game.winners.filter(x => x.kind === k)
            return <li key={k} className={w.length ? 'taken' : ''}><PatternIcon of={winOf(game, k)} /><span><b>{winOf(game, k).label}</b>
              {w.length > 0 && <small>Cartela {w.map(x => cardLabel(x.card)).join(', ')}</small>}</span></li>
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

      {!phones && (
        <nav className="controls" onClick={e => (e.target as HTMLElement).closest('button')?.blur()}>
          <button className="btn primary draw" onClick={draw} disabled={busy || done}><Dices /> {done ? 'Todas as bolas saíram' : 'Sortear bola'}<Key k="Espaço" /></button>
          <button className={`btn ghost ${auto ? 'active' : ''}`} onClick={() => setAuto(v => !v)} disabled={done} aria-pressed={auto}>{auto ? <Pause /> : <PlayIcon />} {auto ? 'Pausar' : 'Automático'}<Key k="A" /></button>
          <button className="btn gold" onClick={openCheck} disabled={busy}><Search /> Conferir cartela<Key k="C" /></button>
          <span className="icons">
            <button className="icon" title="Desfazer última bola (Z)" aria-label="Desfazer última bola" disabled={busy || !game.drawn.length} onClick={askUndo}><Undo2 /></button>
            <button className="icon" title="Nova rodada (N)" aria-label="Nova rodada" disabled={busy} onClick={() => setRound(true)}><RotateCcw /></button>
            <button className="icon" title="Voz (V)" aria-label="Voz" aria-pressed={!!game.voice} onClick={() => toggleVoice(!game.voice)}>{game.voice ? <Volume2 /> : <VolumeX />}</button>
            <button className="icon" title="Controle pelo celular (M)" aria-label="Controle pelo celular" onClick={openPair}><Smartphone /></button>
            <button className="icon" title="Tela cheia (F)" aria-label="Tela cheia" onClick={toggleFull}>{full ? <Minimize /> : <Maximize />}</button>
            <button className="icon" title="Atalhos do teclado (?)" aria-label="Atalhos do teclado" onClick={() => setHelp(true)}><CircleHelp /></button>
            <a className="icon" title="Sair do jogo" aria-label="Sair do jogo" href="#/" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen() }}><ArrowLeft /></a>
          </span>
        </nav>
      )}

      {checking && <Check game={game} onAward={(card, s) => award(card, s.kind)} onClose={() => setChecking(false)} />}
      {pairing && <Pair token={token} ready={ready} phones={phones} onUnpair={unpair} onClose={() => setPairing(false)} />}
      {phones > 0 && !touched && <button className="wake"><Volume2 /> Clique aqui uma vez para liberar o som</button>}
      {round && <NewRound game={game} onClose={() => setRound(false)} onStart={restart} />}
      {help && <Hotkeys onClose={() => setHelp(false)} />}
      {ask && <Confirm ask={ask} onClose={() => setAsk(undefined)} />}
      {party && <Party game={game} winner={party} onClose={() => setParty(undefined)} />}
    </main>
  )
}

function Pair({ token, ready, phones, onUnpair, onClose }: { token: string; ready: boolean; phones: number; onUnpair: () => void; onClose: () => void }) {
  const svg = useMemo(() => renderSVG(controlUrl(token), { border: 2, ecc: 'M' }), [token])
  return (
    <Dialog title="Controle pelo celular" onClose={onClose}>
      {phones ? <p>{phones === 1 ? 'Um celular está conectado.' : `${phones} celulares estão conectados.`} Leia o código para conectar outro.</p>
        : <p>Aponte a câmera do celular do apresentador para o código e abra o link.</p>}
      <div className="qr" role="img" aria-label="Código QR do controle" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="note" role="status">{ready ? (phones ? 'Conectado.' : 'Pronto, esperando o celular…') : 'Preparando a conexão. É preciso ter internet nos dois aparelhos.'}</p>
      <div className="row end">
        <button className="btn ghost" onClick={onUnpair}>Desligar controle</button>
        <button className="btn primary" onClick={onClose}>Fechar</button>
      </div>
    </Dialog>
  )
}
