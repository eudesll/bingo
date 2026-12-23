import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/titan-one'
import '@fontsource-variable/figtree'
import './styles.css'
import './print.css'
import { newGame, type Game, type ThemeId } from './bingo'
import { firstVisitGame, loadGames, putGame, removeGame } from './store'
import { Ambience } from './ui'
import { Scenery } from './Scenery'
import { Home } from './Home'
import { Editor } from './Editor'
import { PrintView } from './PrintView'
import { Play } from './Play'
import { LocalPresenter, RemotePresenter } from './Presenter'
import { validToken } from './remote'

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
    loadGames().then(async list => {
      const extra = await firstVisitGame(list).catch(e => { console.warn('Jogo padrão indisponível', e); return undefined })
      setGames(extra ? [extra, ...list] : list)
    }).catch( () => { setGames([]); notify('Este navegador bloqueou o armazenamento. Os jogos não serão salvos.') })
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
  const [draftTheme, setDraftTheme] = useState<ThemeId>()
  const editing = page === 'editar' || page === 'novo' || page === 'controle'
  const theme = (editing && draftTheme) || game?.theme || (page !== 'novo' && page !== 'controle' && games?.[0]?.theme) || 'natal'
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { if (!editing) setDraftTheme(undefined) }, [editing])
  useEffect(() => { document.title = game?.name ? `${game.name} · Bingo` : 'Bingo da Família' }, [game?.name])

  let view
  if (!games) view = null
  else if (page === 'novo') view = <Editor key="novo" initial={newGame()} isNew onTheme={setDraftTheme} onSave={save} notify={notify} />
  else if (game && page === 'editar') view = <Editor key={id} initial={game} onTheme={setDraftTheme} onSave={save} notify={notify} />
  else if (game && page === 'imprimir') view = <PrintView game={game} onChange={save} />
  else if (game && page === 'jogar') view = <Play key={id} game={game} onChange={save} />
  else if (game && page === 'celular') view = <LocalPresenter key={id} game={game} onChange={save} />
  else if (page === 'controle' && validToken(id)) view = <RemotePresenter key={id} token={id} games={games} onTheme={setDraftTheme} onTakeOver={save} />
  else view = <Home games={games} onSave={save} onRemove={remove} notify={notify} />

  return (
    <>
      {page !== 'imprimir' && <><Scenery theme={theme} />{page !== 'celular' && page !== 'controle' && <Ambience theme={theme} />}</>}
      {view}
      <div className={`toast ${message ? 'show' : ''}`} role="status">{message}</div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
