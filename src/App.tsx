import { useState } from 'react'
import { unlockAudio } from './audio/engine'
import { useTrack } from './state/useTrack'
import { RecordMode } from './components/RecordMode'
import { ArrangeMode } from './components/ArrangeMode'
import { PlayMode } from './components/PlayMode'
import { ModeTabs, type Mode } from './components/ModeTabs'

export default function App() {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState<Mode>('record')
  const api = useTrack()

  if (!started) {
    return <Splash onStart={() => { void unlockAudio(); setStarted(true) }} />
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-gradient-to-b from-[#1a1033] via-[#120822] to-[#0a0618] text-white overflow-hidden">
      <header className="px-6 pt-6 pb-2 flex items-center justify-between">
        <div className="text-sm font-semibold tracking-widest uppercase text-white/70">Beat Pocket</div>
        <div className="text-[10px] text-white/40">
          {api.track.beats.length} · {api.track.bpm}bpm
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        {mode === 'record' && <RecordMode api={api} />}
        {mode === 'arrange' && <ArrangeMode api={api} />}
        {mode === 'play' && <PlayMode api={api} />}
      </main>

      <ModeTabs mode={mode} onChange={setMode} />
    </div>
  )
}

function Splash({ onStart }: { onStart: () => void }) {
  return (
    <button
      onClick={onStart}
      className="h-[100dvh] w-full flex flex-col items-center justify-center bg-gradient-to-b from-[#1a1033] via-[#120822] to-[#0a0618] text-white text-center px-8"
    >
      <div className="text-6xl mb-6">🎵</div>
      <h1 className="text-3xl font-semibold mb-3">Beat Pocket</h1>
      <p className="text-white/60 text-sm max-w-xs mb-10">
        Tap a rhythm, arrange your beats, and assign sounds. Make something and hit play.
      </p>
      <div className="px-8 py-4 rounded-full bg-violet-500 font-medium shadow-xl">Tap to start</div>
      <p className="text-white/30 text-[10px] mt-8">Headphones recommended</p>
    </button>
  )
}
