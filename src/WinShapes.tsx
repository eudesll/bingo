import { useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Shuffle, Star, Trash2 } from 'lucide-react'
import { BALL_COLORS, LETTERS, range, type WinKind } from './bingo'
import type { MatchState } from './match'
import { allWins, NAME_LIMIT, playable, winOf, type CustomWin } from './patterns'
import { Dialog, PatternIcon } from './ui'

/** Desenha uma forma de ganhar: toque ou arraste sobre as casas. */
export function ShapeDialog({ shape, isNew, onSave, onRemove, onClose }: {
  shape: CustomWin; isNew: boolean; onSave: (c: CustomWin) => void; onRemove: () => void; onClose: () => void
}) {
  const [name, setName] = useState(shape.name)
  const [cells, setCells] = useState(() => new Set(shape.cells))
  const [error, setError] = useState('')
  const paint = useRef<boolean>(undefined)
  const put = (i: number, on: boolean) => { setError(''); setCells(old => { const next = new Set(old); if (on) next.add(i); else next.delete(i); return next }) }
  const cellAt = (e: PointerEvent) => {
    const i = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-cell]')?.dataset.cell
    return i === undefined ? undefined : +i
  }
  const save = () => {
    const list = [...cells].sort((a, b) => a - b)
    if (!name.trim()) return setError('Dê um nome à forma.')
    if (!playable(list)) return setError(list.length ? 'Escolha outra casa além do centro, que pode ser livre.' : 'Escolha pelo menos uma casa.')
    onSave({ id: shape.id, name: name.trim(), cells: list })
    onClose()
  }
  return (
    <Dialog title={isNew ? 'Criar forma de ganhar' : 'Editar forma de ganhar'} onClose={onClose}>
      <div className="field">
        <label className="label" htmlFor="shape-name">Nome</label>
        <input id="shape-name" value={name} maxLength={NAME_LIMIT} autoFocus={isNew} placeholder="Ex.: Fazer o L" onChange={e => { setName(e.target.value); setError('') }} />
      </div>
      <p className="note">Toque nas casas que precisam ser preenchidas, ou arraste para marcar várias.</p>
      <div className="shape-grid"
        onPointerDown={e => { const i = cellAt(e); if (i === undefined) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); paint.current = !cells.has(i); put(i, paint.current) }}
        onPointerMove={e => { if (paint.current === undefined) return; const i = cellAt(e); if (i !== undefined && cells.has(i) !== paint.current) put(i, paint.current) }}
        onPointerUp={() => { paint.current = undefined }} onPointerCancel={() => { paint.current = undefined }}>
        {LETTERS.map((l, c) => <b key={l} style={{ '--c': BALL_COLORS[c] } as CSSProperties}>{l}</b>)}
        {range(25).map(i => (
          <button key={i} type="button" data-cell={i} aria-pressed={cells.has(i)} aria-label={`Coluna ${LETTERS[i % 5]}, linha ${Math.floor(i / 5) + 1}`}
            style={{ '--c': BALL_COLORS[i % 5] } as CSSProperties} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); put(i, !cells.has(i)) } }}>{i === 12 && <Star />}</button>
        ))}
      </div>
      <p className={error ? 'error' : 'note'} role="status">{error || `${cells.size} ${cells.size === 1 ? 'casa marcada' : 'casas marcadas'}`}</p>
      <div className="row end">
        {!isNew && <button className="tool" onClick={() => { onRemove(); onClose() }}><Trash2 /> Excluir</button>}
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" onClick={save}>{isNew ? 'Criar forma' : 'Salvar forma'}</button>
      </div>
    </Dialog>
  )
}

/** Escolha das formas de ganhar da próxima rodada. */
export function NewRound({ game, onStart, onClose }: { game: MatchState['game']; onStart: (wins: WinKind[]) => void; onClose: () => void }) {
  const [wins, setWins] = useState(game.wins)
  const all = allWins(game), fresh = !game.drawn.length
  const surprise = () => {
    const other = all.filter(k => !wins.includes(k))
    if (other.length) setWins([other[Math.floor(Math.random() * other.length)]])
  }
  return (
    <Dialog title={fresh ? 'O que vale nesta rodada?' : 'Nova rodada'} onClose={onClose} wide>
      {!fresh && <p>As bolas voltam para o globo e os ganhadores desta rodada são apagados. As cartelas continuam valendo.</p>}
      <div className="row round-head"><b>Formas de ganhar</b><button className="btn ghost" onClick={surprise}><Shuffle /> Surpresa</button><button className="tool" onClick={() => setWins([])}>Limpar</button></div>
      <div className="wins round">
        {all.map(k => {
          const w = winOf(game, k)
          return (
            <label key={k} className="win-option">
              <input type="checkbox" checked={wins.includes(k)} onChange={e => setWins(all.filter(x => x === k ? e.target.checked : wins.includes(x)))} />
              <PatternIcon of={w} /><span><b>{w.label}</b></span>
            </label>
          )
        })}
      </div>
      <div className="row end">
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={!wins.length} onClick={() => { onStart(wins); onClose() }}>{!wins.length ? 'Escolha uma forma' : fresh ? 'Usar nesta rodada' : 'Começar rodada'}</button>
      </div>
    </Dialog>
  )
}
