import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/titan-one'
import '@fontsource-variable/figtree'
import './styles.css'
import './print.css'
import { newGame, type Game } from './bingo'
import { loadGames, putGame, removeGame } from './store'
import { Ambience } from './ui'
import { Home } from './Home'
import { Editor } from './Editor'
import { PrintView } from './PrintView'
import { Play } from './Play'

function useRoute() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const on = () => { setHash(location.hash); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  const [, page = '', id = ''] = hash.split('/')
  return { page, id }
}

function App() {
  const { page, id } = useRoute()
  const [games, setGames] = useState<Game[]>()
  const [message, setMessage] = useState('')
  const timer = useRef(0)

  const notify = (text: string) => {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 6000)
  }
  const failed = () => notify('Não consegui salvar neste navegador. Exporte o jogo para não perder nada.')

  useEffect(() => {
    loadGames().then(setGames, () => { setGames([]); notify('Este navegador bloqueou o armazenamento. Os jogos não serão salvos.') })
    void document.fonts.load('20px "Titan One"')
  }, [])

  const save = (g: Game) => {
    setGames(list => [g, ...(list ?? []).filter(x => x.id !== g.id)].sort((a, b) => b.updatedAt - a.updatedAt))
    putGame(g).catch(failed)
    navigator.storage?.persist?.().catch(() => {})
  }
  const remove = (g: Game) => {
    setGames(list => list?.filter(x => x.id !== g.id))
    removeGame(g.id).catch(failed)
  }

  const game = games?.find(g => g.id === id)
  const theme = game?.theme ?? games?.[0]?.theme ?? 'natal'
  useEffect(() => { if (page !== 'editar' && page !== 'novo') document.documentElement.dataset.theme = theme }, [theme, page])
  useEffect(() => { document.title = game?.name ? `${game.name} · Bingo` : 'Bingo da Família' }, [game?.name])

  let view
  if (!games) view = null
  else if (page === 'novo') view = <Editor key="novo" initial={newGame()} isNew onSave={save} notify={notify} />
  else if (game && page === 'editar') view = <Editor key={id} initial={game} onSave={save} notify={notify} />
  else if (game && page === 'imprimir') view = <PrintView game={game} onChange={save} />
  else if (game && page === 'jogar') view = <Play key={id} game={game} onChange={save} />
  else view = <Home games={games} onSave={save} onRemove={remove} notify={notify} />

  return (
    <>
      {page !== 'imprimir' && <Ambience theme={theme} />}
      {view}
      <div className={`toast ${message ? 'show' : ''}`} role="status">{message}</div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
