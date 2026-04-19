import type { Beat, Track } from '../types'
import { playDrum } from './drums'

let ctx: AudioContext | null = null

export function getCtx(): AudioContext {
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new Ctor()
  }
  return ctx
}

export async function unlockAudio(): Promise<void> {
  const c = getCtx()
  if (c.state === 'suspended') {
    await c.resume()
  }
  const buf = c.createBuffer(1, 1, 22050)
  const src = c.createBufferSource()
  src.buffer = buf
  src.connect(c.destination)
  src.start(0)
}

export function triggerSound(beat: Beat, when: number, destination?: AudioNode): void {
  const out = destination ?? getCtx().destination
  playDrum(beat.sound, when, out)
}

export function loopDurationOf(track: Track): number {
  return (60 / track.bpm) * 4 * track.bars
}

export function quantize(position: number, bars: number): number {
  const steps = bars * 16
  const snapped = Math.round(position * steps) / steps
  return Math.max(0, Math.min(0.9999, snapped))
}

type SchedulerHandle = {
  stop: () => void
}

export function startScheduler(
  getTrack: () => Track,
  onBeatHit: (beatId: string) => void,
  onLoopTick: (position: number) => void,
): SchedulerHandle {
  const c = getCtx()
  const lookaheadMs = 25
  const scheduleAheadSec = 0.12
  const startTime = c.currentTime + 0.05
  let currentLoopStart = startTime
  let currentLoopDuration = loopDurationOf(getTrack())
  const scheduled = new Set<string>()
  let rafId: number | null = null
  let intervalId: number | null = null

  function scheduleTick() {
    const track = getTrack()
    const horizon = c.currentTime + scheduleAheadSec

    // Advance the loop boundary as real time passes it. Snapshot loopDuration
    // at each new cycle so mid-loop bpm/bars changes take effect on the next
    // iteration (same semantics as before).
    while (c.currentTime >= currentLoopStart + currentLoopDuration - 0.001) {
      currentLoopStart += currentLoopDuration
      currentLoopDuration = loopDurationOf(track)
    }

    const tryScheduleBeat = (beat: Beat, loopStart: number, loopDuration: number) => {
      const when = loopStart + beat.position * loopDuration
      if (when < c.currentTime - 0.001) return
      if (when > horizon) return
      const key = `${beat.id}@${loopStart.toFixed(4)}`
      if (scheduled.has(key)) return
      scheduled.add(key)
      triggerSound(beat, when)
      const delayMs = Math.max(0, (when - c.currentTime) * 1000)
      window.setTimeout(() => onBeatHit(beat.id), delayMs)
    }

    // Schedule beats from the current loop still in the lookahead window.
    // Re-evaluating every tick catches beats added (or whose sound changed)
    // mid-loop instead of waiting for the next revolution.
    for (const beat of track.beats) {
      tryScheduleBeat(beat, currentLoopStart, currentLoopDuration)
    }

    // Pre-schedule the next loop's early beats when within the lookahead window.
    const nextLoopStart = currentLoopStart + currentLoopDuration
    if (nextLoopStart <= horizon) {
      const nextLoopDuration = loopDurationOf(track)
      for (const beat of track.beats) {
        tryScheduleBeat(beat, nextLoopStart, nextLoopDuration)
      }
    }

    // Prevent unbounded growth: drop keys referring to past loops.
    if (scheduled.size > 512) {
      for (const key of [...scheduled]) {
        const ts = parseFloat(key.split('@')[1])
        if (ts < currentLoopStart - 0.001) scheduled.delete(key)
      }
    }
  }

  function raf() {
    const track = getTrack()
    const loopDuration = loopDurationOf(track)
    const elapsed = c.currentTime - startTime
    const rawPos = ((elapsed % loopDuration) + loopDuration) % loopDuration
    onLoopTick(rawPos / loopDuration)
    rafId = requestAnimationFrame(raf)
  }

  intervalId = window.setInterval(scheduleTick, lookaheadMs)
  rafId = requestAnimationFrame(raf)

  return {
    stop: () => {
      if (intervalId !== null) window.clearInterval(intervalId)
      if (rafId !== null) cancelAnimationFrame(rafId)
    },
  }
}
