import { Dialog } from './ui'

export const Key = ({ k }: { k: string }) => <kbd aria-hidden>{k}</kbd>

const TABLE: [string, string][] = [
  ['Espaço', 'Sortear bola'], ['A', 'Ligar ou pausar o automático'], ['C', 'Conferir cartela'], ['Z', 'Desfazer a última bola'],
  ['R', 'Repetir o número na voz'], ['N', 'Nova rodada'], ['V', 'Ligar ou desligar a voz'], ['M', 'Controle pelo celular'],
  ['F', 'Tela cheia'], ['?', 'Mostrar esta tabela'], ['Enter', 'Continuar depois de um bingo'], ['Esc', 'Fechar a janela aberta'],
]
export function Hotkeys({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Atalhos do teclado" onClose={onClose}>
      <table className="hotkeys"><tbody>{TABLE.map(([k, what]) => <tr key={k}><th scope="row"><kbd>{k}</kbd></th><td>{what}</td></tr>)}</tbody></table>
      <p className="note">Com um celular conectado, os botões somem da tela, mas os atalhos continuam valendo. Use M para desligar o controle.</p>
      <div className="row end"><button className="btn primary" autoFocus onClick={onClose}>Fechar</button></div>
    </Dialog>
  )
}
