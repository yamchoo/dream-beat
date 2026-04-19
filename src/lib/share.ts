import type { DrumId, Track } from '../types'
import { DRUM_SOUNDS } from '../types'

type Wire = {
  v: 1
  bpm: number
  bars: 2 | 4 | 8
  beats: { q: number; s: DrumId }[]
}

const STEPS_PER_BAR = 16

function toBase64Url(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str: string): string {
  const pad = str.length % 4 === 0 ? 0 : 4 - (str.length % 4)
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(pad)
  return atob(padded)
}

export function encodeTrack(track: Track): string {
  const steps = track.bars * STEPS_PER_BAR
  const wire: Wire = {
    v: 1,
    bpm: track.bpm,
    bars: track.bars,
    beats: track.beats.map((b) => ({
      q: Math.round(b.position * steps),
      s: b.sound,
    })),
  }
  return toBase64Url(JSON.stringify(wire))
}

export function decodeTrack(encoded: string): Track | null {
  if (!encoded) return null
  try {
    const json = fromBase64Url(encoded)
    const parsed = JSON.parse(json) as unknown
    if (!isWire(parsed)) return null
    const steps = parsed.bars * STEPS_PER_BAR
    const beats = parsed.beats.map((b, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      position: Math.max(0, Math.min(0.9999, b.q / steps)),
      sound: b.s,
    }))
    return { bpm: parsed.bpm, bars: parsed.bars, beats }
  } catch {
    return null
  }
}

function isWire(x: unknown): x is Wire {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  if (o.v !== 1) return false
  if (typeof o.bpm !== 'number' || o.bpm < 60 || o.bpm > 140) return false
  if (o.bars !== 2 && o.bars !== 4 && o.bars !== 8) return false
  if (!Array.isArray(o.beats)) return false
  for (const b of o.beats) {
    if (typeof b !== 'object' || b === null) return false
    const beat = b as Record<string, unknown>
    if (typeof beat.q !== 'number' || !Number.isFinite(beat.q)) return false
    if (typeof beat.s !== 'string') return false
    if (!(DRUM_SOUNDS as string[]).includes(beat.s)) return false
  }
  return true
}
