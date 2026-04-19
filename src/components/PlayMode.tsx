import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { startScheduler } from '../audio/engine'
import { SOUND_META } from '../types'
import type { TrackApi } from '../state/useTrack'

type Props = {
  api: TrackApi
}

export function PlayMode({ api }: Props) {
  const { track, setBpm } = api
  const [playing, setPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [flashId, setFlashId] = useState<string | null>(null)
  const flashTimerRef = useRef<number | null>(null)
  const trackRef = useRef(track)

  useEffect(() => {
    trackRef.current = track
  }, [track])

  useEffect(() => {
    if (!playing) return
    const handle = startScheduler(
      () => trackRef.current,
      (beatId) => {
        setFlashId(beatId)
        if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current)
        flashTimerRef.current = window.setTimeout(() => setFlashId(null), 150)
      },
      (pos) => setPlayhead(pos),
    )
    return () => {
      handle.stop()
      setPlayhead(0)
      setFlashId(null)
    }
  }, [playing])

  const barMarkers = Array.from({ length: track.bars + 1 }, (_, i) => i / track.bars)
  const sixteenthMarkers = Array.from({ length: track.bars * 16 + 1 }, (_, i) => i / (track.bars * 16))

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 space-y-4">
        <div>
          <div className="text-white text-xl font-semibold">Play</div>
          <div className="text-white/50 text-xs mt-1">
            {track.beats.length} {track.beats.length === 1 ? 'beat' : 'beats'} · {track.bars} bars · {track.bpm} BPM
          </div>
        </div>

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
      </div>

      <div className="flex-1 px-6 flex flex-col justify-center gap-6">
        <div className="relative w-full h-40 rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
          {sixteenthMarkers.slice(1, -1).map((p, i) => (
            <div
              key={`s-${i}`}
              className="absolute top-0 bottom-0 w-px bg-white/5"
              style={{ left: `${p * 100}%` }}
            />
          ))}
          {barMarkers.slice(1, -1).map((p, i) => (
            <div
              key={`b-${i}`}
              className="absolute top-0 bottom-0 w-px bg-white/20"
              style={{ left: `${p * 100}%` }}
            />
          ))}

          {playing && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]"
              style={{ left: `${playhead * 100}%` }}
            />
          )}

          {track.beats.map((beat) => {
            const isFlash = flashId === beat.id
            return (
              <motion.div
                key={beat.id}
                animate={{ scale: isFlash ? 1.35 : 1, opacity: isFlash ? 1 : 0.85 }}
                transition={{ duration: 0.15 }}
                className="absolute top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center border-2 border-white/90 text-xs font-semibold text-white"
                style={{
                  left: `calc(${beat.position * 100}% - 18px)`,
                  backgroundColor: SOUND_META[beat.sound].color,
                }}
              >
                {SOUND_META[beat.sound].label.slice(0, 1)}
              </motion.div>
            )
          })}

          {track.beats.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-white/40 text-sm">
              No beats to play
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <button
            onClick={() => setPlaying((p) => !p)}
            disabled={track.beats.length === 0}
            className="w-24 h-24 rounded-full bg-violet-500 text-white text-lg font-semibold shadow-xl disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 transition"
          >
            {playing ? 'Stop' : 'Play'}
          </button>
        </div>
      </div>
    </div>
  )
}
