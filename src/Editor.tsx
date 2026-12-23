import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ImagePlus, Pencil, Plus, RefreshCw, Save, Trash2, Volume2 } from 'lucide-react'
import { lotCode, makeCards, MAX_CARDS, randomSeed, THEMES, type Game, type PerPage, type ThemeId, type Voice } from './bingo'
import { allWins, MAX_CUSTOM, winOf, type CustomWin } from './patterns'
import { ShapeDialog } from './WinShapes'
import { hush, say } from './audio'
import { Garland, Scenery } from './Scenery'
import { readImage } from './store'
import { BingoCard, Confirm, PatternIcon, type Ask } from './ui'

function ImageField({ label, hint, value, onChange, notify }: {
  label: string; hint: string; value?: string; onChange: (v?: string) => void; notify: (t: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const pick = async (f?: File) => {
    if (!f) return
    try { onChange(await readImage(f)) } catch (e) { notify((e as Error).message) }
    if (input.current) input.current.value = ''
  }
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className={`drop ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); void pick(e.dataTransfer.files[0]) }}>
        <button type="button" className="drop-main" onClick={() => input.current!.click()} aria-label={`${value ? 'Trocar' : 'Escolher'}: ${label}`}>
          {value ? <img src={value} alt="" /> : <><ImagePlus /><span>Escolher imagem</span></>}
        </button>
        {value && <button type="button" className="tool" onClick={() => onChange(undefined)}><Trash2 /> Remover</button>}
        <input ref={input} type="file" accept="image/*" hidden onChange={e => pick(e.target.files?.[0])} />
      </div>
      <small>{hint}</small>
    </div>
  )
}

export function Editor({ initial, isNew, onTheme, onSave, notify }: { initial: Game; isNew?: boolean; onTheme: (t: ThemeId) => void; onSave: (g: Game) => void; notify: (t: string) => void }) {
  const [g, setG] = useState(initial)
  const [count, setCount] = useState(String(initial.cardCount))
  const [error, setError] = useState('')
  const [ask, setAsk] = useState<Ask>()
  const [shape, setShape] = useState<CustomWin>()
  const name = useRef<HTMLInputElement>(null)
  const start = useRef(initial)
  const dirty = g !== start.current
  const set = (patch: Partial<Game>) => setG(old => ({ ...old, ...patch }))
  const sample = useMemo(() => makeCards(g.seed, 1)[0], [g.seed])

  useEffect(() => { onTheme(g.theme) }, [g.theme])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  const leave = () => { location.hash = '#/' }
  const submit = () => {
    const title = g.name.trim()
    if (!title) { setError('Dê um nome ao jogo para salvar.'); name.current!.focus(); return }
    if (!g.wins.length) { notify('Ative pelo menos uma forma de ganhar.'); return }
    onSave({ ...g, name: title, winners: g.winners.filter(w => w.card <= g.cardCount), updatedAt: Date.now() })
    notify('Jogo salvo.')
    leave()
  }

  return (
    <main className="editor">
      <Garland theme={g.theme} />
      <header className="bar">
        <button className="btn ghost" onClick={() => dirty ? setAsk({ title: 'Sair sem salvar?', text: 'As mudanças feitas nesta tela serão perdidas.', yes: 'Sair sem salvar', run: leave }) : leave()}><ArrowLeft /> Voltar</button>
        <h1>{isNew ? 'Novo jogo' : 'Editar jogo'}</h1>
        <button className="btn primary" onClick={submit}><Save /> Salvar jogo</button>
      </header>
      <div className="editor-grid">
        <form onSubmit={e => { e.preventDefault(); submit() }}>
          <section className="panel">
            <h2>Identidade</h2>
            <div className="field">
              <label className="label" htmlFor="name">Nome do jogo</label>
              <input id="name" ref={name} value={g.name} maxLength={60} placeholder="Ex.: Bingo de Natal da família" autoFocus={isNew}
                aria-invalid={!!error} onChange={e => { set({ name: e.target.value }); setError('') }} />
              {error && <small className="error">{error}</small>}
            </div>
            <div className="field">
              <span className="label" id="theme-label">Tema</span>
              <div className="themes" role="radiogroup" aria-labelledby="theme-label">
                {(Object.keys(THEMES) as ThemeId[]).map(t => (
                  <label key={t} className="theme" data-theme={t}>
                    <input type="radio" name="theme" checked={g.theme === t} onChange={() => set({ theme: t })} />
                    <i><Scenery theme={t} mini /></i><span>{THEMES[t]}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="two">
              <ImageField label="Título do jogo" hint="Aparece na tela do sorteio, no lugar do nome." value={g.titleImage} onChange={v => set({ titleImage: v })} notify={notify} />
              <ImageField label="Título das cartelas" hint="Impresso no alto de cada cartela. Imagens largas aproveitam melhor." value={g.cardImage} onChange={v => set({ cardImage: v })} notify={notify} />
            </div>
          </section>

          <section className="panel">
            <h2>Formas de ganhar</h2>
            <p className="note">Marque as que valem na primeira rodada. As outras ficam disponíveis ao começar uma nova rodada.</p>
            <div className="wins">
              {allWins(g).map(k => {
                const own = g.customWins.find(c => c.id === k), w = winOf(g, k)
                return (
                  <div key={k} className="win-item">
                    <label className="win-option">
                      <input type="checkbox" checked={g.wins.includes(k)} onChange={e => set({ wins: allWins(g).filter(x => x === k ? e.target.checked : g.wins.includes(x)) })} />
                      <PatternIcon of={w} /><span><b>{w.label}</b><small>{w.hint}</small></span>
                    </label>
                    {own && <button type="button" className="tool" aria-label={`Editar a forma ${own.name}`} onClick={() => setShape(own)}><Pencil /></button>}
                  </div>
                )
              })}
            </div>
            <button type="button" className="btn ghost add-win" disabled={g.customWins.length >= MAX_CUSTOM} onClick={() => setShape({ id: `c-${crypto.randomUUID().slice(0, 8)}`, name: '', cells: [] })}><Plus /> Criar forma de ganhar</button>
            {!g.wins.length && <small className="error">Ative pelo menos uma forma de ganhar.</small>}
          </section>

          <section className="panel">
            <h2>Cartelas</h2>
            <div className="two">
              <div className="field">
                <label className="label" htmlFor="count">Quantidade</label>
                <input id="count" type="number" min={1} max={MAX_CARDS} value={count}
                  onChange={e => { setCount(e.target.value); const n = Math.floor(+e.target.value); if (n >= 1) set({ cardCount: Math.min(MAX_CARDS, n) }) }}
                  onBlur={() => setCount(String(g.cardCount))} />
                <small>De 1 a {MAX_CARDS}. Aumentar depois mantém as que já foram impressas.</small>
              </div>
              <div className="field">
                <span className="label">Cartelas por folha A4</span>
                <PerPagePicker value={g.perPage} onChange={perPage => set({ perPage })} />
                <small>{Math.ceil(g.cardCount / g.perPage)} {Math.ceil(g.cardCount / g.perPage) === 1 ? 'folha' : 'folhas'} no total.</small>
              </div>
            </div>
            <label className="switch"><input type="checkbox" checked={g.freeCenter} onChange={e => set({ freeCenter: e.target.checked })} /><span>Casa do centro livre, com uma estrela</span></label>
            {!isNew && (
              <button type="button" className="tool" onClick={() => setAsk({
                title: 'Gerar cartelas novas?', yes: 'Gerar novas',
                text: `As cartelas já impressas (lote ${lotCode(g.seed)}) deixam de valer e a partida em andamento é zerada quando você salvar.`,
                run: () => set({ seed: randomSeed(), drawn: [], winners: [] }),
              })}><RefreshCw /> Gerar cartelas novas</button>
            )}
          </section>

          <section className="panel">
            <h2>Sorteio</h2>
            <div className="field">
              <span className="label">Voz que anuncia os números</span>
              <div className="row voice">
                <div className="segments" role="radiogroup" aria-label="Voz">
                  {([['dora', 'Feminina'], ['alex', 'Masculina'], ['', 'Sem voz']] as [Voice, string][]).map(([v, label]) => (
                    <label key={label}><input type="radio" name="voice" checked={g.voice === v} onChange={() => { set({ voice: v }); hush() }} /><span>{label}</span></label>
                  ))}
                </div>
                {g.voice && <button type="button" className="btn ghost" onClick={() => say(g.voice, 1 + Math.floor(Math.random() * 75))}><Volume2 /> Ouvir</button>}
              </div>
            </div>
            <label className="switch"><input type="checkbox" checked={g.sound} onChange={e => set({ sound: e.target.checked })} /><span>Efeitos sonoros</span></label>
            <div className="field">
              <label className="label" htmlFor="auto">Pausa entre bolas no modo automático: {g.autoSeconds} segundos</label>
              <input id="auto" type="range" min={3} max={30} value={g.autoSeconds} onChange={e => set({ autoSeconds: +e.target.value })} />
            </div>
          </section>
        </form>
        <aside><div className="sample"><BingoCard game={g} card={sample} number={1} /></div><p className="note">Prévia da cartela 001</p></aside>
      </div>
      {shape && (
        <ShapeDialog shape={shape} isNew={!g.customWins.some(c => c.id === shape.id)} onClose={() => setShape(undefined)}
          onSave={c => {
            const known = g.customWins.some(x => x.id === c.id)
            // Mudar o desenho invalida prêmios já dados por ele.
            const moved = known && g.customWins.find(x => x.id === c.id)!.cells.join() !== c.cells.join()
            set({
              customWins: known ? g.customWins.map(x => (x.id === c.id ? c : x)) : [...g.customWins, c],
              wins: known ? g.wins : [...g.wins, c.id], winners: moved ? g.winners.filter(w => w.kind !== c.id) : g.winners,
            })
          }}
          onRemove={() => set({ customWins: g.customWins.filter(c => c.id !== shape.id), wins: g.wins.filter(k => k !== shape.id), winners: g.winners.filter(w => w.kind !== shape.id) })} />
      )}
      {ask && <Confirm ask={ask} onClose={() => setAsk(undefined)} />}
    </main>
  )
}

export function PerPagePicker({ value, onChange }: { value: PerPage; onChange: (v: PerPage) => void }) {
  return (
    <div className="segments" role="radiogroup" aria-label="Cartelas por folha">
      {([1, 2, 4, 6] as PerPage[]).map(n => (
        <label key={n}><input type="radio" name="perPage" checked={value === n} onChange={() => onChange(n)} /><span>{n}</span></label>
      ))}
    </div>
  )
}
