import { useMemo, useState } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { makeCards, range, type Game } from './bingo'
import { BingoCard } from './ui'
import { PerPagePicker } from './Editor'

export function PrintView({ game, onChange }: { game: Game; onChange: (g: Game) => void }) {
  const [from, setFrom] = useState('1')
  const [to, setTo] = useState(String(game.cardCount))
  const [economy, setEconomy] = useState(false)
  const cards = useMemo(() => makeCards(game.seed, game.cardCount), [game.seed, game.cardCount])
  const fit = (v: string, d: number) => Math.min(game.cardCount, Math.max(1, Math.floor(+v) || d))
  const a = fit(from, 1), b = Math.max(a, fit(to, game.cardCount))
  const n = game.perPage, landscape = n === 2
  const pages = range(Math.ceil((b - a + 1) / n)).map(p => range(n).map(i => a + p * n + i).filter(x => x <= b))

  return (
    <main className="print-view">
      <style>{`@page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 0 }`}</style>
      <header className="bar print-bar">
        <a className="btn ghost" href="#/"><ArrowLeft /> Voltar</a>
        <div className="print-options">
          <div><span className="label">Por folha</span><PerPagePicker value={n} onChange={perPage => onChange({ ...game, perPage })} /></div>
          <div><span className="label">Cartelas</span><div className="row">
            <input type="number" aria-label="Da cartela" min={1} max={game.cardCount} value={from} onChange={e => setFrom(e.target.value)} onBlur={() => setFrom(String(a))} />
            <span>até</span>
            <input type="number" aria-label="Até a cartela" min={1} max={game.cardCount} value={to} onChange={e => setTo(e.target.value)} onBlur={() => setTo(String(b))} />
          </div></div>
          <label className="switch"><input type="checkbox" checked={economy} onChange={e => setEconomy(e.target.checked)} /><span>Economizar tinta</span></label>
        </div>
        <button className="btn primary big" onClick={() => print()}><Printer /> Imprimir {pages.length} {pages.length === 1 ? 'folha' : 'folhas'}</button>
      </header>
      <p className="note print-note">Na janela de impressão, use papel A4, escala 100% e margens “Padrão” ou “Nenhuma”. Para sair colorido, ative “Gráficos de segundo plano” se a opção aparecer.</p>
      <div className={`sheets per${n} ${landscape ? 'landscape' : ''} ${economy ? 'economy' : ''}`}>
        {pages.map(list => (
          <section className="sheet" key={list[0]}>
            {list.map(i => <div className="slot" key={i}><BingoCard game={game} card={cards[i - 1]} number={i} /></div>)}
          </section>
        ))}
      </div>
    </main>
  )
}
