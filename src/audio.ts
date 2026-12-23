import type { Voice, WinKind } from './bingo'

let ctx: AudioContext | undefined
let noise: AudioBuffer | undefined

function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    // No iPhone, toca mesmo com a chave lateral no silencioso.
    const session = (navigator as { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
  }
  if (ctx.state === 'suspended') void ctx.resume()
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return ctx
}

/** Chame dentro de um toque: celulares só liberam o som depois dele. */
export const unlock = () => { audio() }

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


/** Bola correndo pela canaleta. */
export function playRoll(seconds: number) {
  const c = audio(), t = c.currentTime
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noise!; s.loop = true
  f.type = 'bandpass'; f.Q.value = 2.5
  f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(280, t + seconds)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  s.connect(f).connect(g).connect(c.destination)
  s.start(t); s.stop(t + seconds)
}
export function playClack() { tone(1900, 0, 0.07, 0.16, 'triangle'); tone(1240, 0.015, 0.09, 0.12, 'triangle') }

// Voz: gravações neurais em public/voz, iguais em qualquer computador e disponíveis sem internet.
const clips = new Map<string, Promise<AudioBuffer>>()
let speaking: AudioBufferSourceNode | undefined
let turn = 0

function clip(voice: Voice, name: number | WinKind) {
  const url = `${import.meta.env.BASE_URL}voz/${voice}/${name}.mp3`
  let p = clips.get(url)
  if (!p) {
    p = fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer() }).then(b => audio().decodeAudioData(b))
    p.catch(() => clips.delete(url))
    clips.set(url, p)
  }
  return p
}
export const prepare = (voice: Voice, name: number | WinKind) => { if (voice) clip(voice, name).catch(() => {}) }
export async function say(voice: Voice, name: number | WinKind) {
  if (!voice) return
  hush()
  const mine = turn
  try {
    const buffer = await clip(voice, name)
    if (mine !== turn) return
    speaking = audio().createBufferSource()
    speaking.buffer = buffer
    speaking.connect(audio().destination)
    speaking.start()
  } catch (e) { console.warn('Voz indisponível', e) }
}
export function hush() {
  turn++
  try { speaking?.stop() } catch { /* ainda não tinha começado */ }
  speaking = undefined
}
