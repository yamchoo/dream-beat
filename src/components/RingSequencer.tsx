import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { DrumId } from '../types'
import { DRUM_SOUNDS, SOUND_META } from '../types'
import { quantize, startScheduler, unlockAudio } from '../audio/engine'
import { encodeTrack } from '../lib/share'
import type { TrackApi } from '../state/useTrack'

type RingSpec = {
  sound: DrumId
  color: string
  label: string
  centerR: number
  innerR: number
  outerR: number
}

const RINGS_OUTER_TO_INNER: DrumId[] = ['kick', 'snare', 'hat', 'clap']

export function RingSequencer({ api }: { api: TrackApi }) {
  const { track, addBeat, removeBeat, setBpm, setBars, clear } = api
  const apiRef = useRef(api)
  apiRef.current = api

  const [size, setSize] = useState(360)
  const stageRef = useRef<HTMLDivElement | null>(null)

  useLayoutEffect(() => {
    if (!stageRef.current) return
    const el = stageRef.current
    const measure = () => {
      const rect = el.getBoundingClientRect()
      const s = Math.max(280, Math.min(rect.width, rect.height))
      setSize(s)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const geometry = useMemo(() => {
    const outer = size * 0.46
    const bandWidth = outer * 0.16
    const gap = outer * 0.015
    const rings: RingSpec[] = RINGS_OUTER_TO_INNER.map((sound, i) => {
      const centerR = outer - i * (bandWidth + gap) - bandWidth / 2
      return {
        sound,
        color: SOUND_META[sound].color,
        label: SOUND_META[sound].label,
        centerR,
        innerR: centerR - bandWidth / 2,
        outerR: centerR + bandWidth / 2,
      }
    })
    const innermost = rings[rings.length - 1]
    const playRadius = Math.max(36, innermost.innerR - gap * 2)
    return { outer, bandWidth, gap, rings, playRadius, dotRadius: Math.max(7, bandWidth * 0.32) }
  }, [size])

  const cx = size / 2
  const cy = size / 2

  const [isPlaying, setIsPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [flashing, setFlashing] = useState<Set<string>>(new Set())
  const [pulses, setPulses] = useState<{ id: string; cx: number; cy: number; color: string }[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const schedulerRef = useRef<{ stop: () => void } | null>(null)

  const onBeatHit = useCallback(
    (beatId: string) => {
      const beat = apiRef.current.track.beats.find((b) => b.id === beatId)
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
      if (beat) {
        const ring = geometry.rings.find((r) => r.sound === beat.sound)
        if (ring) {
          const angle = beat.position * Math.PI * 2 - Math.PI / 2
          const pcx = cx + ring.centerR * Math.cos(angle)
          const pcy = cy + ring.centerR * Math.sin(angle)
          const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          setPulses((prev) => [...prev, { id, cx: pcx, cy: pcy, color: SOUND_META[beat.sound].color }])
        }
      }
    },
    [cx, cy, geometry.rings],
  )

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

  const handleStagePointer = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = e.currentTarget
    const rect = svg.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * size
    const py = ((e.clientY - rect.top) / rect.height) * size
    const dx = px - cx
    const dy = py - cy
    const r = Math.hypot(dx, dy)

    // Center play button zone — ignore SVG hit.
    if (r < geometry.playRadius) return

    // Outside outermost ring — ignore.
    if (r > geometry.outer + geometry.bandWidth * 0.5) return

    // Dot hit test first (remove).
    const dotHitR = geometry.dotRadius * 1.8
    for (const beat of track.beats) {
      const ring = geometry.rings.find((rr) => rr.sound === beat.sound)
      if (!ring) continue
      const angle = beat.position * Math.PI * 2 - Math.PI / 2
      const bx = cx + ring.centerR * Math.cos(angle)
      const by = cy + ring.centerR * Math.sin(angle)
      if (Math.hypot(px - bx, py - by) < dotHitR) {
        removeBeat(beat.id)
        return
      }
    }

    // Find closest ring and add beat.
    let closest: RingSpec | null = null
    let closestDelta = Infinity
    for (const ring of geometry.rings) {
      const delta = Math.abs(r - ring.centerR)
      if (delta < closestDelta) {
        closest = ring
        closestDelta = delta
      }
    }
    if (!closest) return
    if (closestDelta > geometry.bandWidth) return // outside any band

    const rawAngle = Math.atan2(dy, dx) + Math.PI / 2
    const normalized = ((rawAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
    const pos = normalized / (Math.PI * 2)
    const snapped = quantize(pos, track.bars)
    addBeat(snapped, closest.sound)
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

  const playheadAngle = playhead * Math.PI * 2 - Math.PI / 2
  const playheadX = cx + geometry.outer * 1.02 * Math.cos(playheadAngle)
  const playheadY = cy + geometry.outer * 1.02 * Math.sin(playheadAngle)

  return (
    <div className="h-full flex flex-col select-none">
      <div ref={stageRef} className="flex-1 flex items-center justify-center relative">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          onPointerDown={handleStagePointer}
          style={{ touchAction: 'none' }}
        >
          {/* Dim ring outlines */}
          {geometry.rings.map((ring) => (
            <circle
              key={`ring-${ring.sound}`}
              cx={cx}
              cy={cy}
              r={ring.centerR}
              fill="none"
              stroke={ring.color}
              strokeOpacity={0.14}
              strokeWidth={geometry.bandWidth}
            />
          ))}

          {/* Bar dividers — full radial lines through all rings. The strongest
              visual "section" markers, giving the pizza-slice feel. */}
          {Array.from({ length: track.bars }).map((_, i) => {
            const a = (i / track.bars) * Math.PI * 2 - Math.PI / 2
            const innermost = geometry.rings[geometry.rings.length - 1]
            const fromR = innermost.innerR - geometry.gap * 0.5
            const toR = geometry.outer + geometry.bandWidth * 0.45
            return (
              <line
                key={`bar-${i}`}
                x1={cx + fromR * Math.cos(a)}
                y1={cy + fromR * Math.sin(a)}
                x2={cx + toR * Math.cos(a)}
                y2={cy + toR * Math.sin(a)}
                stroke="#ffffff"
                strokeOpacity={0.2}
                strokeWidth={1.3}
              />
            )
          })}

          {/* 16th-note ticks outside the outer ring, with beat + bar emphasis.
              Every tick corresponds to a quantize snap position, so musicians
              can aim for a grid line and know exactly where the beat will land. */}
          {Array.from({ length: track.bars * 16 }).map((_, i) => {
            const a = (i / (track.bars * 16)) * Math.PI * 2 - Math.PI / 2
            const isBar = i % 16 === 0
            const isBeat = i % 4 === 0
            const innerTickR = geometry.outer + geometry.bandWidth * 0.55
            const tickLen = isBar ? 14 : isBeat ? 9 : 4
            const outerTickR = innerTickR + tickLen
            const opacity = isBar ? 0.75 : isBeat ? 0.5 : 0.22
            const strokeW = isBar ? 1.6 : isBeat ? 1.4 : 0.9
            return (
              <line
                key={`tick-${i}`}
                x1={cx + innerTickR * Math.cos(a)}
                y1={cy + innerTickR * Math.sin(a)}
                x2={cx + outerTickR * Math.cos(a)}
                y2={cy + outerTickR * Math.sin(a)}
                stroke="#ffffff"
                strokeOpacity={opacity}
                strokeWidth={strokeW}
              />
            )
          })}

          {/* Ring pulses (expanding hit rings) */}
          {pulses.map((p) => (
            <motion.circle
              key={p.id}
              cx={p.cx}
              cy={p.cy}
              r={geometry.dotRadius}
              fill="none"
              stroke={p.color}
              strokeWidth={2.5}
              initial={{ scale: 1, opacity: 0.9 }}
              animate={{ scale: 3.2, opacity: 0 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              style={{ transformOrigin: `${p.cx}px ${p.cy}px` }}
              onAnimationComplete={() =>
                setPulses((prev) => prev.filter((x) => x.id !== p.id))
              }
            />
          ))}

          {/* Beat dots */}
          {track.beats.map((beat) => {
            const ring = geometry.rings.find((r) => r.sound === beat.sound)
            if (!ring) return null
            const angle = beat.position * Math.PI * 2 - Math.PI / 2
            const bx = cx + ring.centerR * Math.cos(angle)
            const by = cy + ring.centerR * Math.sin(angle)
            const isFlash = flashing.has(beat.id)
            return (
              <motion.circle
                key={beat.id}
                cx={bx}
                cy={by}
                r={geometry.dotRadius}
                fill={ring.color}
                stroke="#ffffff"
                strokeOpacity={0.7}
                strokeWidth={1}
                initial={{ scale: 0.2, opacity: 0 }}
                animate={{
                  scale: isFlash ? 1.55 : 1,
                  opacity: 1,
                  filter: isFlash
                    ? `drop-shadow(0 0 10px ${ring.color})`
                    : `drop-shadow(0 0 0px ${ring.color})`,
                }}
                transition={{
                  scale: { duration: 0.22, ease: [0.34, 1.56, 0.64, 1] },
                  default: { duration: 0.16, ease: 'easeOut' },
                }}
                style={{ transformOrigin: `${bx}px ${by}px` }}
              />
            )
          })}

          {/* Playhead */}
          {isPlaying && (
            <line
              x1={cx}
              y1={cy}
              x2={playheadX}
              y2={playheadY}
              stroke="#ffffff"
              strokeOpacity={0.55}
              strokeWidth={2}
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Center play/pause button */}
        <button
          onClick={togglePlay}
          className="absolute rounded-full bg-white/10 backdrop-blur flex items-center justify-center active:scale-95 transition-transform shadow-lg border border-white/10"
          style={{
            width: geometry.playRadius * 2,
            height: geometry.playRadius * 2,
          }}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg width="40%" height="40%" viewBox="0 0 24 24" fill="white">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="40%" height="40%" viewBox="0 0 24 24" fill="white">
              <path d="M7 5.5v13a1 1 0 0 0 1.5.87l11-6.5a1 1 0 0 0 0-1.74l-11-6.5A1 1 0 0 0 7 5.5z" />
            </svg>
          )}
        </button>

        {/* Toast */}
        {toast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/15 backdrop-blur px-3 py-1.5 rounded-full text-xs text-white/90 border border-white/10">
            {toast}
          </div>
        )}
      </div>

      {/* Controls */}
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

        {/* Ring legend */}
        <div className="flex items-center justify-between text-[10px] text-white/40 pt-1">
          {DRUM_SOUNDS.map((s) => (
            <div key={s} className="flex items-center gap-1">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: SOUND_META[s].color }}
              />
              <span>{SOUND_META[s].label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
