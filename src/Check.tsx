import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import confetti from 'canvas-confetti'
import { Search, X } from 'lucide-react'
import { BALL_COLORS, cardLabel, checkWin, lotCode, makeCards, range, type Game, type Winner, type WinStatus } from './bingo'
import { winClip, winOf } from './patterns'
import { playWin, say } from './audio'
import { BingoCard, Dialog, PatternIcon } from './ui'

type View = Omit<Game, 'titleImage' | 'cardImage'> & Pick<Game, 'cardImage'>

/** Fanfarra, voz e confete de uma vitória. */
export function celebrate(game: View, winner: Winner, later: (ms: number, f: () => void) => void) {
  if (game.sound) playWin()
  later(1500, () => void say(game.voice, winClip(game, winner.kind)))
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const colors = [...BALL_COLORS, '#ffd86b', '#ffffff']
  for (const i of range(9)) later(i * 420, () => {
    void confetti({ particleCount: 90, spread: 75, startVelocity: 62, angle: i % 2 ? 122 : 58, origin: { x: i % 2 ? 1 : 0, y: 0.85 }, colors, scalar: 1.35, zIndex: 60 })
  })
}

export function Check({ game, onAward, onClose }: { game: View; onAward: (card: number, s: WinStatus) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const [number, setNumber] = useState<number>()
  const cards = useMemo(() => makeCards(game.seed, game.cardCount), [game.seed, game.cardCount])
  const card = number ? cards[number - 1] : undefined
  const marked = useMemo(() => new Set(game.drawn), [game.drawn])
  const results = card ? game.wins.map(k => checkWin(game, card, k, game.drawn)) : []
  const winning = [...new Set(results.filter(s => !s.missing).flatMap(s => s.cells))]
  const submit = (e: FormEvent) => { e.preventDefault(); setNumber(Number(text) || undefined) }
  return (
    <Dialog title="Conferir cartela" onClose={onClose} wide>
      <form className="row" onSubmit={submit}>
        <input className="card-number" aria-label="Número da cartela" inputMode="numeric" autoFocus placeholder="Número da cartela" value={text}
          onChange={e => { setText(e.target.value.replace(/\D/g, '').slice(0, 3)); setNumber(undefined) }} />
        <button className="btn primary"><Search /> Conferir</button>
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
                  <PatternIcon of={winOf(game, s.kind)} />
                  <span><b>{winOf(game, s.kind).label}</b><small>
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

export function Party({ game, winner, onClose }: { game: View; winner: Winner; onClose: () => void }) {
  const card = useMemo(() => makeCards(game.seed, winner.card)[winner.card - 1], [game.seed, winner.card])
  const s = checkWin(game, card, winner.kind, game.drawn)
  return (
    <div className="party-screen" role="dialog" aria-label="Bingo!" onClick={onClose}>
      <div className="rays" aria-hidden />
      <div className="party-text">
        <h2 aria-label="Bingo!">{'BINGO!'.split('').map((l, i) => <span key={i} aria-hidden style={{ '--i': i, '--c': BALL_COLORS[i % 5] } as CSSProperties}>{l}</span>)}</h2>
        <p>{winOf(game, winner.kind).label} · Cartela {cardLabel(winner.card)}</p>
        <button className="btn primary big" autoFocus>Continuar o jogo</button>
      </div>
      <div className="party-card"><BingoCard game={game} card={card} number={winner.card} marked={new Set(game.drawn)} win={s.cells} /></div>
    </div>
  )
}
