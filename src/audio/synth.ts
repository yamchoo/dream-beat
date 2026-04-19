import type { NoteId } from '../types'
import { getCtx } from './engine'

const FREQS: Record<NoteId, number> = {
  C: 261.63,
  D: 293.66,
  E: 329.63,
  G: 392.0,
  A: 440.0,
}

export function playNote(id: NoteId, when: number, dest: AudioNode) {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = FREQS[id]
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(0.35, when + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.2, when + 0.1)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.5)
  osc.connect(gain).connect(dest)
  osc.start(when)
  osc.stop(when + 0.55)
}
