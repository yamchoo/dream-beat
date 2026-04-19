import type { DrumId } from '../types'
import { getCtx } from './engine'

function noiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
  const length = Math.ceil(ctx.sampleRate * duration)
  const buf = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  return buf
}

function kick(when: number, dest: AudioNode) {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(120, when)
  osc.frequency.exponentialRampToValueAtTime(40, when + 0.15)
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(1, when + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.18)
  osc.connect(gain).connect(dest)
  osc.start(when)
  osc.stop(when + 0.2)
}

function snare(when: number, dest: AudioNode) {
  const ctx = getCtx()
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer(ctx, 0.2)
  const noiseFilter = ctx.createBiquadFilter()
  noiseFilter.type = 'highpass'
  noiseFilter.frequency.value = 1000
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.0001, when)
  noiseGain.gain.exponentialRampToValueAtTime(0.8, when + 0.005)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.12)
  noise.connect(noiseFilter).connect(noiseGain).connect(dest)
  noise.start(when)
  noise.stop(when + 0.2)

  const osc = ctx.createOscillator()
  const oscGain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = 200
  oscGain.gain.setValueAtTime(0.0001, when)
  oscGain.gain.exponentialRampToValueAtTime(0.4, when + 0.005)
  oscGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.08)
  osc.connect(oscGain).connect(dest)
  osc.start(when)
  osc.stop(when + 0.1)
}

function hat(when: number, dest: AudioNode) {
  const ctx = getCtx()
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer(ctx, 0.08)
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 7000
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(0.5, when + 0.002)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05)
  noise.connect(filter).connect(gain).connect(dest)
  noise.start(when)
  noise.stop(when + 0.08)
}

function clap(when: number, dest: AudioNode) {
  const ctx = getCtx()
  const offsets = [0, 0.01, 0.02, 0.035]
  for (const offset of offsets) {
    const t = when + offset
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuffer(ctx, 0.1)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1500
    filter.Q.value = 1
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.6, t + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08)
    noise.connect(filter).connect(gain).connect(dest)
    noise.start(t)
    noise.stop(t + 0.1)
  }
}

export function playDrum(id: DrumId, when: number, dest: AudioNode) {
  switch (id) {
    case 'kick':
      kick(when, dest)
      return
    case 'snare':
      snare(when, dest)
      return
    case 'hat':
      hat(when, dest)
      return
    case 'clap':
      clap(when, dest)
      return
  }
}
