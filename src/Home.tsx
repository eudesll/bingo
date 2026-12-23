import { useRef, useState } from 'react'
import { Copy, Download, Pencil, Play, Plus, Printer, RotateCcw, Smartphone, Trash2, Upload } from 'lucide-react'
import { DEFAULT_GAME, randomSeed, range, type Game } from './bingo'
import { buildDefaultGame, exportGames, readImport } from './store'
import { Confirm, type Ask } from './ui'
import { Garland, Scenery } from './Scenery'

export function Home({ games, onSave, onRemove, notify }: {
  games: Game[]; onSave: (g: Game) => void; onRemove: (g: Game) => void; notify: (t: string) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const [ask, setAsk] = useState<Ask>()

  const importFile = async (f?: File) => {
    if (!f) return
    try {
      const list = await readImport(f, games)
      list.forEach(onSave)
      notify(list.length === 1 ? `“${list[0].name}” foi importado.` : `${list.length} jogos foram importados.`)
    } catch (e) { notify((e as Error).message) }
    file.current!.value = ''
  }
  const copy = (g: Game) => {
    onSave({ ...g, id: crypto.randomUUID(), name: `${g.name} (cópia)`, seed: randomSeed(), drawn: [], winners: [], updatedAt: Date.now() })
    notify('Jogo duplicado, com cartelas novas.')
  }

  return (
    <main className="home">
      <Garland theme={games[0]?.theme ?? 'natal'} />
      <header className="hero">
        <h1 aria-label="Bingo">{range(5).map(i => (
          <span key={i} className="hero-ball" style={{ animationDelay: `${i * 0.09}s` }} aria-hidden>
            <span className={`ball c${i}`}><span>{'BINGO'[i]}</span></span>
          </span>
        ))}</h1>
        <p>Monte o jogo, imprima as cartelas e gire o globo na TV.</p>
        <div className="row center">
          <a className="btn primary big" href="#/novo"><Plus /> Criar jogo</a>
          <button className="btn ghost big" onClick={() => file.current!.click()}><Upload /> Importar</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => importFile(e.target.files?.[0])} />
        </div>
      </header>

      {games.length > 0 && (
        <section className="tickets" aria-label="Jogos salvos">
          {games.map(g => (
            <article key={g.id} className="ticket" data-theme={g.theme}>
              <a className="ticket-art" href={`#/jogar/${g.id}`} aria-label={`Jogar ${g.name}`}>
                <Scenery theme={g.theme} mini />
                {g.titleImage ? <img src={g.titleImage} alt="" /> : <h2>{g.name}</h2>}
              </a>
              <div className="ticket-info">
                {g.titleImage && <h2>{g.name}</h2>}
                <p>{g.cardCount} {g.cardCount === 1 ? 'cartela' : 'cartelas'}{g.drawn.length > 0 && <> · <b>em andamento, {g.drawn.length} de 75</b></>}</p>
                <div className="row">
                  <a className="btn primary" href={`#/jogar/${g.id}`}><Play /> {g.drawn.length ? 'Continuar na TV' : 'Jogar na TV'}</a>
                  <a className="btn ghost solo" href={`#/celular/${g.id}`}><Smartphone /> Só no celular</a>
                  <a className="btn ghost" href={`#/imprimir/${g.id}`}><Printer /> Imprimir</a>
                </div>
                <div className="row tools">
                  <a className="tool" href={`#/editar/${g.id}`}><Pencil /> Editar</a>
                  <button className="tool" onClick={() => copy(g)}><Copy /> Duplicar</button>
                  <button className="tool" onClick={() => exportGames([g], g.name)}><Download /> Exportar</button>
                  <button className="tool" onClick={() => setAsk({
                    title: `Excluir “${g.name}”?`, yes: 'Excluir jogo', run: () => onRemove(g),
                    text: 'As cartelas já impressas deste jogo não poderão mais ser conferidas. Não dá para desfazer.',
                  })}><Trash2 /> Excluir</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
      {!games.some(g => g.id === DEFAULT_GAME.id) && (
        <div className="row center"><button className="tool" onClick={() => buildDefaultGame().then(onSave, () => notify('Não consegui carregar o jogo. Confira a internet.'))}>
          <RotateCcw /> Restaurar “{DEFAULT_GAME.name}”</button></div>
      )}
      <p className="note">Os jogos ficam salvos só neste navegador. Para usar em outro computador, exporte aqui e importe lá: as cartelas continuam as mesmas.</p>
      {ask && <Confirm ask={ask} onClose={() => setAsk(undefined)} />}
    </main>
  )
}
