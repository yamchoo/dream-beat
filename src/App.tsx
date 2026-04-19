import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { unlockAudio } from './audio/engine'
import { useTrack } from './state/useTrack'
import { RingSequencer } from './components/RingSequencer'
import { LinearSequencer } from './components/LinearSequencer'
import { AuroraBackground } from './components/AuroraBackground'
import { decodeTrack } from './lib/share'
import { SOUND_META } from './types'

type ViewMode = 'circle' | 'linear'

export default function App() {
  const [started, setStarted] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('circle')
  const api = useTrack()

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '')
    if (!hash) return
    const loaded = decodeTrack(hash)
    if (loaded) {
      api.loadTrack(loaded)
    }
    // Intentionally run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!started) {
    return (
      <>
        <AuroraBackground />
        <Splash onStart={() => { void unlockAudio(); setStarted(true) }} />
      </>
    )
  }

  return (
    <>
      <AuroraBackground />
      <div className="relative z-10 h-[100dvh] flex flex-col text-white overflow-hidden">
        <header className="px-6 pt-6 pb-2 flex items-center justify-between">
          <div className="text-sm font-semibold tracking-widest uppercase text-white/70">Dream Beat</div>

          <ViewToggle viewMode={viewMode} onChange={setViewMode} />

          <div className="text-[10px] text-white/40">
            {api.track.beats.length} · {api.track.bpm}bpm
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          {viewMode === 'circle' ? (
            <RingSequencer api={api} />
          ) : (
            <LinearSequencer api={api} />
          )}
        </main>
      </div>
    </>
  )
}

function ViewToggle({
  viewMode,
  onChange,
}: {
  viewMode: ViewMode
  onChange: (next: ViewMode) => void
}) {
  return (
    <div className="flex items-center gap-1 rounded-full bg-white/5 border border-white/10 p-0.5">
      <button
        onClick={() => onChange('circle')}
        aria-label="Circle view"
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
          viewMode === 'circle' ? 'bg-white/15 text-white' : 'text-white/50'
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
      <button
        onClick={() => onChange('linear')}
        aria-label="Linear view"
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
          viewMode === 'linear' ? 'bg-white/15 text-white' : 'text-white/50'
        }`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="4" height="4" rx="1" fill="currentColor" />
          <rect x="10" y="5" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
          <rect x="17" y="5" width="4" height="4" rx="1" fill="currentColor" />
          <rect x="3" y="11" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
          <rect x="10" y="11" width="4" height="4" rx="1" fill="currentColor" />
          <rect x="17" y="11" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
          <rect x="3" y="17" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
          <rect x="10" y="17" width="4" height="4" rx="1" fill="currentColor" />
          <rect x="17" y="17" width="4" height="4" rx="1" fill="currentColor" opacity="0.5" />
        </svg>
      </button>
    </div>
  )
}

function Splash({ onStart }: { onStart: () => void }) {
  const title = 'DREAM BEAT'
  return (
    <button
      onClick={onStart}
      className="relative z-10 h-[100dvh] w-full flex flex-col items-center justify-center text-white text-center px-8"
    >
      <MiniRingLogo />

      <h1
        aria-label={title}
        className="mt-10 text-[28px] sm:text-[32px] font-semibold uppercase text-white/90"
        style={{ letterSpacing: '0.4em', paddingLeft: '0.4em' }}
      >
        {title.split('').map((ch, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0, y: 6, filter: 'blur(6px)' }}
            animate={{ opacity: ch === ' ' ? 0 : 1, y: 0, filter: 'blur(0px)' }}
            transition={{ delay: 0.35 + i * 0.04, duration: 0.5, ease: 'easeOut' }}
            style={{ display: 'inline-block' }}
          >
            {ch === ' ' ? '\u00A0\u00A0' : ch}
          </motion.span>
        ))}
      </h1>

      <motion.p
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.6 }}
        className="mt-4 text-white/55 text-sm max-w-[18rem] leading-relaxed"
      >
        Tap the rings to build a loop. Tap a dot to remove it. Hit play.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{
          opacity: 1,
          scale: [1, 1.035, 1],
        }}
        transition={{
          opacity: { delay: 1.35, duration: 0.5 },
          scale: {
            delay: 1.35,
            duration: 2.2,
            repeat: Infinity,
            ease: 'easeInOut',
          },
        }}
        className="mt-10 px-8 py-4 rounded-full bg-violet-500 font-medium shadow-[0_10px_30px_-8px_rgba(139,92,246,0.7)] uppercase"
        style={{ letterSpacing: '0.18em' }}
      >
        Tap to start
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.32 }}
        transition={{ delay: 1.7, duration: 0.8 }}
        className="mt-8 text-white text-[10px] uppercase"
        style={{ letterSpacing: '0.28em' }}
      >
        Headphones recommended
      </motion.p>
    </button>
  )
}

/**
 * Mini ring preview for the splash — four concentric rings with a few dots,
 * each ring rotating at its own independent speed (foreshadowing polyrhythm).
 */
function MiniRingLogo() {
  const rings = [
    { radius: 50, color: SOUND_META.kick.color, duration: 14, clockwise: true, dots: [0, 0.5] },
    { radius: 38, color: SOUND_META.snare.color, duration: 18, clockwise: false, dots: [0.25, 0.75] },
    { radius: 26, color: SOUND_META.hat.color, duration: 11, clockwise: true, dots: [0, 0.25, 0.5, 0.75] },
    { radius: 14, color: SOUND_META.clap.color, duration: 16, clockwise: false, dots: [0] },
  ]
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
    >
      <svg width="140" height="140" viewBox="-70 -70 140 140" aria-hidden="true">
        {rings.map((ring) => (
          <circle
            key={`outline-${ring.radius}`}
            cx={0}
            cy={0}
            r={ring.radius}
            fill="none"
            stroke={ring.color}
            strokeOpacity={0.25}
            strokeWidth={3}
          />
        ))}
        {rings.map((ring) => (
          <motion.g
            key={`dots-${ring.radius}`}
            animate={{ rotate: ring.clockwise ? 360 : -360 }}
            transition={{ duration: ring.duration, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '0 0' }}
          >
            {ring.dots.map((pos, i) => {
              const angle = pos * Math.PI * 2 - Math.PI / 2
              const x = ring.radius * Math.cos(angle)
              const y = ring.radius * Math.sin(angle)
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={3.8}
                  fill={ring.color}
                  style={{
                    filter: `drop-shadow(0 0 4px ${ring.color})`,
                  }}
                />
              )
            })}
          </motion.g>
        ))}
      </svg>
    </motion.div>
  )
}
