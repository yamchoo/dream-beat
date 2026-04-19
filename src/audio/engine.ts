import type { Beat, Track } from '../types'
import { playDrum } from './drums'
import { playNote } from './synth'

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
  if (beat.sound === 'kick' || beat.sound === 'snare' || beat.sound === 'hat' || beat.sound === 'clap') {
    playDrum(beat.sound, when, out)
  } else {
    playNote(beat.sound, when, out)
  }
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
  let nextLoopStart = startTime
  let rafId: number | null = null
  let intervalId: number | null = null

  function scheduleTick() {
    const track = getTrack()
    const loopDuration = loopDurationOf(track)
    const horizon = c.currentTime + scheduleAheadSec
    while (nextLoopStart < horizon) {
      for (const beat of track.beats) {
        const when = nextLoopStart + beat.position * loopDuration
        if (when >= c.currentTime - 0.001 && when < horizon + loopDuration) {
          triggerSound(beat, when)
          const delayMs = Math.max(0, (when - c.currentTime) * 1000)
          window.setTimeout(() => onBeatHit(beat.id), delayMs)
        }
      }
      nextLoopStart += loopDuration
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
