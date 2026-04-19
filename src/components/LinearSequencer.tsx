import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { DrumId } from '../types'
import { DRUM_SOUNDS, SOUND_META } from '../types'
import { startScheduler, unlockAudio } from '../audio/engine'
import { encodeTrack } from '../lib/share'
import type { TrackApi } from '../state/useTrack'

const CELL_WIDTH = 26
const CELL_HEIGHT = 34
const CELL_GAP = 3
const ROW_GAP = 8
const LEGEND_WIDTH = 64

export function LinearSequencer({ api }: { api: TrackApi }) {
  const { track, addBeat, removeBeat, setBpm, setBars, clear } = api
  const apiRef = useRef(api)
  apiRef.current = api

  const steps = track.bars * 16
  const totalGridWidth = steps * (CELL_WIDTH + CELL_GAP)

  const [isPlaying, setIsPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [flashing, setFlashing] = useState<Set<string>>(new Set())
  const [toast, setToast] = useState<string | null>(null)
  const schedulerRef = useRef<{ stop: () => void } | null>(null)

  const onBeatHit = useCallback((beatId: string) => {
    setFlashing((prev) => {
      const next = new Set(prev)
      next.add(beatId)
      return next
    })
    window.setTimeout(() => {
      setFlashing((prev) => {
        if (!prev.has(beatId)) return prev
        const next = new Set(prev)
        next.delete(beatId)
        return next
      })
    }, 160)
  }, [])

  const onLoopTick = useCallback((pos: number) => {
    setPlayhead(pos)
  }, [])

  const startPlayback = useCallback(() => {
    if (schedulerRef.current) return
    void unlockAudio()
    schedulerRef.current = startScheduler(() => apiRef.current.track, onBeatHit, onLoopTick)
    setIsPlaying(true)
  }, [onBeatHit, onLoopTick])

  const stopPlayback = useCallback(() => {
    if (schedulerRef.current) {
      schedulerRef.current.stop()
      schedulerRef.current = null
    }
    setIsPlaying(false)
    setPlayhead(0)
  }, [])

  useEffect(() => {
    return () => {
      if (schedulerRef.current) {
        schedulerRef.current.stop()
        schedulerRef.current = null
      }
    }
  }, [])

  const togglePlay = () => {
    if (isPlaying) stopPlayback()
    else startPlayback()
  }

  const beatAtCell = useCallback(
    (sound: DrumId, step: number) => {
      return track.beats.find((b) => {
        if (b.sound !== sound) return false
        const beatStep = Math.round(b.position * steps)
        return beatStep === step
      })
    },
    [track.beats, steps],
  )

  const toggleCell = (sound: DrumId, step: number) => {
    const existing = beatAtCell(sound, step)
    if (existing) {
      removeBeat(existing.id)
    } else {
      addBeat(step / steps, sound)
    }
  }

  const handleShare = async () => {
    const encoded = encodeTrack(track)
    const url = `${window.location.origin}${window.location.pathname}#${encoded}`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Dream Beat', url })
        showToast('Shared')
        return
      }
    } catch {
      /* fall through to clipboard */
    }
    try {
      await navigator.clipboard.writeText(url)
      showToast('Link copied')
    } catch {
      showToast('Copy failed — check URL bar')
      window.history.replaceState(null, '', `#${encoded}`)
    }
  }

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 1800)
  }

  const cellOffset = useMemo(() => {
    return (step: number) => step * (CELL_WIDTH + CELL_GAP)
  }, [])

  return (
    <div className="h-full flex flex-col select-none">
      {/* Scrollable grid */}
      <div className="flex-1 overflow-hidden relative flex items-center">
        <div className="w-full overflow-x-auto overflow-y-hidden" style={{ touchAction: 'pan-x' }}>
          <div
            className="relative"
            style={{
              width: LEGEND_WIDTH + totalGridWidth,
              paddingTop: 18,
              paddingBottom: 24,
            }}
          >
            {/* Bar/beat divider backgrounds */}
            <div
              className="absolute"
              style={{
                left: LEGEND_WIDTH,
                top: 14,
                width: totalGridWidth,
                height: DRUM_SOUNDS.length * (CELL_HEIGHT + ROW_GAP) - ROW_GAP,
                pointerEvents: 'none',
              }}
            >
              {Array.from({ length: steps }).map((_, i) => {
                if (i === 0) return null
                const isBar = i % 16 === 0
                const isBeat = i % 4 === 0
                if (!isBeat) return null
                const x = cellOffset(i) - CELL_GAP / 2
                return (
                  <div
                    key={`divider-${i}`}
                    className="absolute top-0 bottom-0"
                    style={{
                      left: x,
                      width: isBar ? 1.5 : 1,
                      background: isBar ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)',
                    }}
                  />
                )
              })}
            </div>

            {/* Instrument rows */}
            {DRUM_SOUNDS.map((sound, rowIndex) => {
              return (
                <div
                  key={sound}
                  className="relative flex items-center"
                  style={{ marginBottom: rowIndex === DRUM_SOUNDS.length - 1 ? 0 : ROW_GAP }}
                >
                  {/* Legend chip */}
                  <div
                    className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest"
                    style={{
                      width: LEGEND_WIDTH,
                      height: CELL_HEIGHT,
                      paddingLeft: 4,
                    }}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full"
                      style={{ backgroundColor: SOUND_META[sound].color }}
                    />
                    <span className="text-white/70">{SOUND_META[sound].label}</span>
                  </div>

                  {/* Cells */}
                  <div className="flex" style={{ gap: CELL_GAP }}>
                    {Array.from({ length: steps }).map((_, step) => {
                      const beat = beatAtCell(sound, step)
                      const isBeatStart = step % 4 === 0
                      const isFilled = !!beat
                      const isFlash = beat && flashing.has(beat.id)
                      return (
                        <button
                          key={step}
                          onClick={() => toggleCell(sound, step)}
                          className="rounded-md relative"
                          style={{
                            width: CELL_WIDTH,
                            height: CELL_HEIGHT,
                            background: isFilled
                              ? SOUND_META[sound].color
                              : isBeatStart
                                ? 'rgba(255,255,255,0.09)'
                                : 'rgba(255,255,255,0.04)',
                            border: isFilled
                              ? `1px solid rgba(255,255,255,0.5)`
                              : `1px solid rgba(255,255,255,0.08)`,
                            transition: 'background-color 120ms ease, transform 120ms ease',
                            boxShadow: isFlash
                              ? `0 0 14px ${SOUND_META[sound].color}`
                              : 'none',
                          }}
                        >
                          {isFilled && (
                            <motion.div
                              key={beat.id}
                              initial={{ scale: 0.3, opacity: 0 }}
                              animate={{
                                scale: isFlash ? 1.12 : 1,
                                opacity: 1,
                              }}
                              transition={{
                                scale: { duration: 0.22, ease: [0.34, 1.56, 0.64, 1] },
                                default: { duration: 0.16, ease: 'easeOut' },
                              }}
                              className="absolute inset-0 rounded-md"
                              style={{ background: SOUND_META[sound].color, transformOrigin: 'center' }}
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {/* Bar labels */}
            <div
              className="absolute left-0 flex"
              style={{
                top:
                  14 +
                  DRUM_SOUNDS.length * (CELL_HEIGHT + ROW_GAP) -
                  ROW_GAP +
                  4,
                left: LEGEND_WIDTH,
              }}
            >
              {Array.from({ length: track.bars }).map((_, barIdx) => (
                <div
                  key={`barlabel-${barIdx}`}
                  className="text-[10px] uppercase tracking-widest text-white/40"
                  style={{
                    width: 16 * (CELL_WIDTH + CELL_GAP),
                  }}
                >
                  {barIdx + 1}
                </div>
              ))}
            </div>

            {/* Playhead */}
            {isPlaying && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: LEGEND_WIDTH + playhead * totalGridWidth,
                  top: 14,
                  width: 2,
                  height: DRUM_SOUNDS.length * (CELL_HEIGHT + ROW_GAP) - ROW_GAP,
                  background: 'rgba(255,255,255,0.7)',
                  boxShadow: '0 0 8px rgba(255,255,255,0.5)',
                }}
              />
            )}
          </div>
        </div>

        {/* Center play/pause button (floating, like the circle view) */}
        <button
          onClick={togglePlay}
          className="absolute left-1/2 -translate-x-1/2 bottom-4 rounded-full bg-white/10 backdrop-blur flex items-center justify-center active:scale-95 transition-transform shadow-lg border border-white/10 z-10"
          style={{ width: 64, height: 64 }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M7 5.5v13a1 1 0 0 0 1.5.87l11-6.5a1 1 0 0 0 0-1.74l-11-6.5A1 1 0 0 0 7 5.5z" />
            </svg>
          )}
        </button>

        {toast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/15 backdrop-blur px-3 py-1.5 rounded-full text-xs text-white/90 border border-white/10">
            {toast}
          </div>
        )}
      </div>

      {/* Controls — same as circle view */}
      <div className="px-5 pt-2 pb-5 space-y-3">
        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase tracking-widest text-white/50 w-10">BPM</span>
          <input
            type="range"
            min={60}
            max={140}
            value={track.bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="flex-1 accent-violet-400"
          />
          <span className="text-xs tabular-nums w-8 text-right text-white/80">{track.bpm}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] uppercase tracking-widest text-white/50 w-10">Bars</span>
          <div className="flex gap-1.5">
            {([2, 4, 8] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBars(b)}
                className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                  track.bars === b
                    ? 'bg-violet-500/80 border-violet-400 text-white'
                    : 'bg-white/5 border-white/10 text-white/60'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <button
            onClick={clear}
            className="px-3 py-1 rounded-full text-xs bg-white/5 border border-white/10 text-white/60 hover:text-white/90"
            disabled={track.beats.length === 0}
          >
            Clear
          </button>
          <button
            onClick={handleShare}
            className="px-3 py-1 rounded-full text-xs bg-white/10 border border-white/20 text-white/90"
            disabled={track.beats.length === 0}
          >
            Share
          </button>
        </div>
      </div>
    </div>
  )
}
