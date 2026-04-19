import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getCtx, loopDurationOf, quantize, triggerSound } from '../audio/engine'
import { playDrum } from '../audio/drums'
import { SOUND_META } from '../types'
import type { TrackApi } from '../state/useTrack'

type Props = {
  api: TrackApi
}

export function RecordMode({ api }: Props) {
  const { track, addBeat, clear, setBpm, setBars } = api
  const [position, setPosition] = useState(0)
  const [metronome, setMetronome] = useState(true)
  const [pulse, setPulse] = useState(0)

  const startTimeRef = useRef(0)
  const lastQuarterRef = useRef(-1)
  const metronomeRef = useRef(metronome)
  const trackRef = useRef(track)

  useEffect(() => {
    metronomeRef.current = metronome
  }, [metronome])

  useEffect(() => {
    trackRef.current = track
  }, [track])

  useEffect(() => {
    const ctx = getCtx()
    startTimeRef.current = ctx.currentTime
    lastQuarterRef.current = -1
    let rafId = 0

    const loop = () => {
      const t = trackRef.current
      const loopDur = loopDurationOf(t)
      const elapsed = ctx.currentTime - startTimeRef.current
      const modT = ((elapsed % loopDur) + loopDur) % loopDur
      setPosition(modT / loopDur)

      const quartersPerLoop = t.bars * 4
      const quarterIndex = Math.floor((modT / loopDur) * quartersPerLoop)
      if (quarterIndex !== lastQuarterRef.current) {
        if (metronomeRef.current && lastQuarterRef.current !== -1) {
          playDrum(quarterIndex % 4 === 0 ? 'clap' : 'hat', ctx.currentTime, ctx.destination)
        }
        lastQuarterRef.current = quarterIndex
      }

      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const handleTap = () => {
    const snapped = quantize(position, track.bars)
    addBeat(snapped, 'kick')
    triggerSound({ id: 'tap', position: snapped, sound: 'kick' }, getCtx().currentTime)
    setPulse((p) => p + 1)
  }

  const size = 300
  const cx = size / 2
  const cy = size / 2
  const radius = 120

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 space-y-4">
        <div className="flex items-center justify-between text-white/80 text-sm">
          <span>BPM</span>
          <span className="font-mono text-white text-lg">{track.bpm}</span>
        </div>
        <input
          type="range"
          min={60}
          max={140}
          value={track.bpm}
          onChange={(e) => setBpm(Number(e.target.value))}
          className="w-full accent-violet-500"
        />

        <div className="flex gap-2">
          {([2, 4, 8] as const).map((b) => (
            <button
              key={b}
              onClick={() => setBars(b)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                track.bars === b
                  ? 'bg-violet-500 text-white'
                  : 'bg-white/10 text-white/70'
              }`}
            >
              {b} bars
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <label className="text-sm text-white/80 flex items-center gap-2">
            <input
              type="checkbox"
              checked={metronome}
              onChange={(e) => setMetronome(e.target.checked)}
              className="accent-violet-500 w-4 h-4"
            />
            Metronome
          </label>
          <button
            onClick={clear}
            className="text-xs text-white/60 underline"
          >
            Clear ({track.beats.length})
          </button>
        </div>
      </div>

      <div
        className="flex-1 flex items-center justify-center select-none"
        onPointerDown={handleTap}
        style={{ touchAction: 'manipulation' }}
      >
        <div className="relative" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="absolute inset-0">
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth={2}
            />
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke="#8b5cf6"
              strokeWidth={3}
              strokeDasharray={`${position * 2 * Math.PI * radius} ${2 * Math.PI * radius}`}
              transform={`rotate(-90 ${cx} ${cy})`}
              strokeLinecap="round"
            />
            {track.beats.map((b) => {
              const angle = b.position * 2 * Math.PI - Math.PI / 2
              const x = cx + Math.cos(angle) * radius
              const y = cy + Math.sin(angle) * radius
              return (
                <circle
                  key={b.id}
                  cx={x}
                  cy={y}
                  r={7}
                  fill={SOUND_META[b.sound].color}
                  stroke="white"
                  strokeWidth={2}
                />
              )
            })}
          </svg>

          <AnimatePresence>
            <motion.div
              key={pulse}
              initial={{ scale: 0.4, opacity: 0.7 }}
              animate={{ scale: 1.6, opacity: 0 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-32 h-32 rounded-full bg-violet-500/40" />
            </motion.div>
          </AnimatePresence>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <div className="text-white/90 text-2xl font-semibold">Tap</div>
            <div className="text-white/50 text-xs mt-1">anywhere to record</div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-white/40 pb-6 px-6">
        Every tap drops a kick. Head to Arrange to move beats and change sounds.
      </p>
    </div>
  )
}
