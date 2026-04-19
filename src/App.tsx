import { useEffect, useState } from 'react'
import { unlockAudio } from './audio/engine'
import { useTrack } from './state/useTrack'
import { RingSequencer } from './components/RingSequencer'
import { AuroraBackground } from './components/AuroraBackground'
import { decodeTrack } from './lib/share'

export default function App() {
  const [started, setStarted] = useState(false)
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
          <div className="text-[10px] text-white/40">
            {api.track.beats.length} · {api.track.bpm}bpm
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          <RingSequencer api={api} />
        </main>
      </div>
    </>
  )
}

function Splash({ onStart }: { onStart: () => void }) {
  return (
    <button
      onClick={onStart}
      className="relative z-10 h-[100dvh] w-full flex flex-col items-center justify-center text-white text-center px-8"
    >
      <div className="text-6xl mb-6">🎵</div>
      <h1 className="text-3xl font-semibold mb-3">Dream Beat</h1>
      <p className="text-white/60 text-sm max-w-xs mb-10">
        Tap the rings to build a loop. Tap a dot to remove it. Hit play.
      </p>
      <div className="px-8 py-4 rounded-full bg-violet-500 font-medium shadow-xl">Tap to start</div>
      <p className="text-white/30 text-[10px] mt-8">Headphones recommended</p>
    </button>
  )
}
