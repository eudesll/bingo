import { letterOf } from './bingo'

let ctx: AudioContext | undefined
let noise: AudioBuffer | undefined

function audio() {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return ctx
}

function tone(freq: number, at: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const c = audio(), t = c.currentTime + at
  const o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t); o.stop(t + dur + 0.05)
}

/** Bolinhas batendo dentro do globo. */
export function playRattle(seconds: number) {
  const c = audio()
  for (let t = 0; t < seconds; t += 0.018 + Math.random() * 0.04) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), at = c.currentTime + t
    s.buffer = noise!
    f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 2600; f.Q.value = 9
    g.gain.setValueAtTime(0.1 + Math.random() * 0.25, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05)
    s.connect(f).connect(g).connect(c.destination)
    s.start(at, Math.random() * 0.1, 0.06)
  }
}
export function playReveal() {
  [659, 988, 1319].forEach((f, i) => { tone(f, i * 0.08, 0.9, 0.16); tone(f * 2.01, i * 0.08, 0.5, 0.04) })
}
export function playWin() {
  [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
    tone(f, i * 0.14, 0.45, 0.14, 'triangle'); tone(f / 2, i * 0.14, 0.4, 0.09, 'sawtooth')
  });
  [523, 659, 784, 1047].forEach(f => tone(f, 1.05, 1.8, 0.1, 'triangle'))
}

const SPOKEN = { B: 'Bê', I: 'Í', N: 'Êne', G: 'Gê', O: 'Ó' }

function portuguese() {
  const all = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang))
  const br = all.filter(v => /^pt[-_]br/i.test(v.lang))
  // Vozes instaladas no computador funcionam mesmo sem internet.
  return br.find(v => v.localService) ?? br[0] ?? all[0]
}
export function say(text: string) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voice = portuguese()
  if (voice) u.voice = voice
  u.lang = voice?.lang ?? 'pt-BR'
  u.rate = 0.92
  speechSynthesis.speak(u)
}
export const sayBall = (n: number) =>
  say(`${SPOKEN[letterOf(n)]}, ${n}.${n > 10 ? ` ${String(n).split('').join(', ')}.` : ''}`)
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel() }
if ('speechSynthesis' in window) speechSynthesis.getVoices() // inicia o carregamento das vozes
