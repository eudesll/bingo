import { useEffect, useRef, useState, type CSSProperties } from 'react'
import confetti from 'canvas-confetti'
import { ArrowLeft, Dices, Maximize2, Pause, Play as PlayIcon, Repeat, RotateCcw, Search, Smartphone, Tv, Undo2, Volume2, VolumeX } from 'lucide-react'
import { BALL_COLORS, columnOf, drawNext, LETTERS, range, TOTAL, undoLast, type Game, type ThemeId } from './bingo'
import { hush, playRattle, playReveal, prepare, say, unlock } from './audio'
import { celebrate, Check, Party } from './Check'
import { winOf } from './patterns'
import { NewRound } from './WinShapes'
import { nextRound, toState, validateAward, winnersOf, type Command, type MatchState } from './match'
import { join, type Link } from './remote'
import { Ball, Confirm, PatternIcon, useWakeLock, type Ask } from './ui'

/** Tela do apresentador: tudo ao alcance do polegar. Não sabe se comanda a TV ou o próprio celular. */
function Presenter({ state, send, link, cardImage, onTakeOver }: {
  state: MatchState; send: (c: Command) => void; link?: Link; cardImage?: string; onTakeOver?: () => void
}) {
  const { game, hidden, busy, auto, party } = state
  const [checking, setChecking] = useState(false)
  const [ask, setAsk] = useState<Ask>()
  const [big, setBig] = useState(false)
  const [round, setRound] = useState(false)
  useWakeLock()
  const shown = hidden ? game.drawn.slice(0, -hidden) : game.drawn
  const current = shown.at(-1)
  const called = new Set(shown)
  const done = game.drawn.length >= TOTAL
  const off = !!link && link !== 'conectado'
  const view = { ...game, drawn: shown, cardImage }

  return (
    <main className="presenter">
      <header>
        <a className="icon" href="#/" aria-label="Sair"><ArrowLeft /></a>
        <h1>{game.name}</h1>
        <button className="icon" aria-label="Voz" aria-pressed={!!game.voice} disabled={off} onClick={() => send({ t: 'voice', on: !game.voice })}>{game.voice ? <Volume2 /> : <VolumeX />}</button>
        <button className="icon" aria-label="Nova rodada" disabled={off || busy} onClick={() => { if (auto) send({ t: 'auto', on: false }); setRound(true) }}><RotateCcw /></button>
      </header>
      {off ? (
        <div className="link lost" role="status"><span><b>Sem contato com a TV.</b> Tentando de novo…</span>
          {onTakeOver && <button className="btn gold" onClick={() => setAsk({
            title: 'Continuar só neste celular?', yes: 'Continuar aqui', run: onTakeOver,
            text: `A partida segue daqui, com as ${game.drawn.length} bolas já sorteadas e os ganhadores. A TV deixa de acompanhar.`,
          })}><Smartphone /> Continuar aqui</button>}
        </div>
      ) : <div className="link" role="status">{link ? <><Tv /> Controlando a TV</> : <><Smartphone /> Jogando só neste celular</>}<span>{shown.length} de {TOTAL} bolas</span></div>}

      <section className={`p-ball ${busy && hidden ? 'mixing' : ''}`} aria-live="polite">
        {busy && hidden ? <div className="shuffle" aria-label="Sorteando">{range(5).map(i => <span key={i} className={`ball c${i}`}><span>{LETTERS[i]}</span></span>)}</div>
          : current ? <button key={current} onClick={() => setBig(true)} aria-label={`${LETTERS[columnOf(current)]} ${current}. Mostrar em tela cheia`}><Ball n={current} size="min(56vw, 30dvh)" /></button>
            : <p>Tudo pronto para a primeira bola</p>}
      </section>
      {current && !(busy && hidden) ? (
        <div className="p-tools">
          <button className="btn ghost" disabled={off || !game.voice} onClick={() => send({ t: 'repeat' })}><Repeat /> Repetir</button>
          <button className="btn ghost" onClick={() => setBig(true)}><Maximize2 /> Mostrar</button>
          <button className="btn ghost" disabled={off || busy || !!party} onClick={() => {
            if (auto) send({ t: 'auto', on: false })
            setAsk({ title: `Desfazer ${LETTERS[columnOf(current)]} ${current}?`, yes: 'Desfazer bola', run: () => send({ t: 'undo' }),
              text: `A bola volta para o globo e pode sair de novo.${undoLast(game).winners.length < game.winners.length ? ' O prêmio que ela completou também será retirado.' : ''}` })
          }}><Undo2 /> Desfazer</button>
        </div>
      ) : <div className="p-tools" />}

      <div className="p-last" aria-label="Bolas anteriores">{shown.slice(0, -1).reverse().map(n => <Ball key={n} n={n} />)}</div>
      <div className="p-board" role="img" aria-label={`Números sorteados: ${shown.join(', ') || 'nenhum'}`}>
        {LETTERS.map((l, row) => (
          <div key={l} style={{ '--c': BALL_COLORS[row] } as CSSProperties}><b>{l}</b>{range(15).map(i => {
            const n = row * 15 + i + 1
            return <span key={n} className={n === current ? 'on now' : called.has(n) ? 'on' : ''}>{n}</span>
          })}</div>
        ))}
      </div>
      <ul className="p-prizes" aria-label="Formas de ganhar">{game.wins.map(k => {
        const who = winnersOf(game, k)
        return <li key={k} className={who ? 'taken' : ''}><PatternIcon of={winOf(game, k)} /><span>{winOf(game, k).label}{who && <b> {who}</b>}</span></li>
      })}</ul>

      <nav>
        {party && link ? <button className="btn gold draw" disabled={off} onClick={() => send({ t: 'resume' })}>Bingo na TV! Continuar o jogo</button>
          : <button className="btn primary draw" disabled={off || busy || done} onClick={() => send({ t: 'draw' })}><Dices /> {done ? 'Todas as bolas saíram' : 'Sortear bola'}</button>}
        <button className={`btn ghost ${auto ? 'active' : ''}`} aria-pressed={auto} disabled={off || done || !!party} onClick={() => send({ t: 'auto', on: !auto })}>{auto ? <Pause /> : <PlayIcon />} {auto ? 'Pausar' : 'Automático'}</button>
        <button className="btn gold" disabled={busy || !!party} onClick={() => { if (auto) send({ t: 'auto', on: false }); setChecking(true) }}><Search /> Conferir</button>
      </nav>

      {big && current && <button className="p-big" autoFocus aria-label="Fechar" onClick={() => setBig(false)}><Ball key={current} n={current} size="min(94vw, 94dvh)" /></button>}
      {checking && <Check game={view} onClose={() => setChecking(false)} onAward={(card, s) => { if (!off) { send({ t: 'award', card, kind: s.kind }); setChecking(false) } }} />}
      {party && !link && <Party game={{ ...game, cardImage }} winner={party} onClose={() => send({ t: 'resume' })} />}
      {round && <NewRound game={game} onClose={() => setRound(false)} onStart={wins => send({ t: 'restart', wins })} />}
      {ask && <Confirm ask={ask} onClose={() => setAsk(undefined)} />}
    </main>
  )
}

const MIX = 1300

/** Bingo inteiro no celular, para quando não há TV. Dispensa o 3D para poupar bateria. */
export function LocalPresenter({ game, onChange }: { game: Game; onChange: (g: Game) => void }) {
  const live = useRef(game)
  live.current = game
  const [m, setM] = useState<Omit<MatchState, 'game'>>({ hidden: 0, busy: false, auto: false })
  const lock = useRef(false)
  const timers = useRef<number[]>([])
  const lastVoice = useRef(game.voice || 'dora' as const)
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; hush(); confetti.reset() }
  useEffect(() => stop, [])
  const change = (patch: Partial<Game>) => { live.current = { ...live.current, ...patch, updatedAt: Date.now() }; onChange(live.current) }

  const draw = () => {
    const g = live.current, n = drawNext(g.drawn)
    if (lock.current || m.party || !n) return
    lock.current = true
    hush(); prepare(g.voice, n)
    if (g.sound) playRattle(MIX / 1000)
    setM(x => ({ ...x, hidden: 1, busy: true }))
    change({ drawn: [...g.drawn, n] })
    later(MIX, () => {
      if (live.current.sound) playReveal()
      later(350, () => void say(live.current.voice, n))
      setM(x => ({ ...x, hidden: 0, auto: x.auto && live.current.drawn.length < TOTAL }))
    })
    later(MIX + 700, () => { lock.current = false; setM(x => ({ ...x, busy: false })) })
  }
  const send = (c: Command) => {
    unlock()
    const g = live.current
    if (c.t === 'draw') draw()
    else if (c.t === 'auto') setM(x => ({ ...x, auto: c.on }))
    else if (c.t === 'repeat') { const n = g.drawn.at(-1); if (n && !lock.current) void say(g.voice, n) }
    else if (c.t === 'voice') { if (!c.on) { hush(); lastVoice.current = g.voice || lastVoice.current } change({ voice: c.on ? lastVoice.current : '' }) }
    else if (c.t === 'resume') setM(x => ({ ...x, party: undefined }))
    else if (c.t === 'restart') { stop(); lock.current = false; setM({ hidden: 0, busy: false, auto: false }); change(nextRound(g, c.wins)) }
    else if (c.t === 'undo') { if (!lock.current && g.drawn.length) { stop(); setM(x => ({ ...x, auto: false })); change(undoLast(g)) } }
    else {
      const winner = lock.current ? undefined : validateAward(g, c.card, c.kind, g.drawn)
      if (!winner) return
      change({ winners: [...g.winners, winner] })
      setM(x => ({ ...x, auto: false, party: winner }))
      celebrate(g, winner, later)
    }
  }
  useEffect(() => {
    if (!m.auto || m.busy || m.party) return
    const t = setTimeout(draw, live.current.drawn.length ? game.autoSeconds * 1000 : 0)
    return () => clearTimeout(t)
  }, [m.auto, m.busy, m.party, game.autoSeconds])

  return <Presenter state={toState(game, m)} send={send} cardImage={game.cardImage} />
}

/** Celular como controle da TV. Guarda o último estado para poder assumir a partida se a TV cair. */
export function RemotePresenter({ token, games, onTheme, onTakeOver }: { token: string; games: Game[]; onTheme: (t: ThemeId) => void; onTakeOver: (g: Game) => void }) {
  const key = `bingo-tv-${token}`
  const [state, setState] = useState<MatchState | undefined>(() => { try { return JSON.parse(sessionStorage.getItem(key) ?? '') } catch { return undefined } })
  const [link, setLink] = useState<Link>('procurando')
  const tv = useRef<ReturnType<typeof join>>(undefined)
  useEffect(() => {
    const j = tv.current = join(token, { link: setLink, state: s => { setState(s); sessionStorage.setItem(key, JSON.stringify(s)) } })
    return () => j.close()
  }, [token])
  const theme = state?.game.theme
  useEffect(() => { if (theme) onTheme(theme) }, [theme])

  if (!state) return (
    <main className="presenter waiting">
      <Tv /><h1>Procurando a TV…</h1>
      <p>Deixe o jogo aberto na TV. Os dois aparelhos precisam de internet, de preferência no mesmo Wi-Fi.</p>
      <p>Se demorar, abra o código QR na TV e leia de novo.</p>
      <a className="btn ghost" href="#/">Jogar sem a TV</a>
    </main>
  )
  const mine = games.find(g => g.id === state.game.id)
  const takeOver = () => {
    tv.current?.close()
    onTakeOver({ ...state.game, titleImage: mine?.titleImage, cardImage: mine?.cardImage, updatedAt: Date.now() })
    location.hash = `#/celular/${state.game.id}`
  }
  return <Presenter state={state} link={link} cardImage={mine?.cardImage} onTakeOver={takeOver} send={c => { if (!tv.current?.send(c)) setLink('perdido') }} />
}
