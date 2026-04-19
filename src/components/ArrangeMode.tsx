import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { quantize } from '../audio/engine'
import { SOUND_META } from '../types'
import type { Beat } from '../types'
import type { TrackApi } from '../state/useTrack'
import { SoundPicker } from './SoundPicker'

type Props = {
  api: TrackApi
}

export function ArrangeMode({ api }: Props) {
  const { track, moveBeat, assignSound, removeBeat, clear } = api
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  const selectedBeat = track.beats.find((b) => b.id === selectedBeatId)

  const steps = track.bars * 16
  const barMarkers = Array.from({ length: track.bars + 1 }, (_, i) => i / track.bars)
  const sixteenthMarkers = Array.from({ length: steps + 1 }, (_, i) => i / steps)

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-white text-xl font-semibold">Arrange</div>
            <div className="text-white/50 text-xs mt-1">
              Drag beats to move. Tap a beat to change its sound.
            </div>
          </div>
          <button
            onClick={clear}
            className="text-xs text-white/60 underline"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="flex-1 px-6 flex flex-col justify-center">
        {track.beats.length === 0 ? (
          <div className="text-center text-white/50 text-sm py-12">
            No beats yet — head to Record and tap out a rhythm.
          </div>
        ) : (
          <div
            ref={trackRef}
            className="relative w-full h-40 rounded-2xl bg-white/5 border border-white/10 overflow-hidden"
            style={{ touchAction: 'pan-y' }}
          >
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

            {track.beats.map((beat) => (
              <DraggableBeat
                key={beat.id}
                beat={beat}
                containerRef={trackRef}
                bars={track.bars}
                onMove={(pos) => moveBeat(beat.id, pos)}
                onTap={() => setSelectedBeatId(beat.id)}
              />
            ))}
          </div>
        )}

        <div className="mt-4 text-[10px] text-white/40 flex justify-between font-mono">
          {Array.from({ length: track.bars }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="flex flex-wrap gap-2 justify-center">
          {track.beats.map((b) => (
            <span
              key={b.id}
              className="text-[10px] px-2 py-1 rounded-full"
              style={{ backgroundColor: `${SOUND_META[b.sound].color}33`, color: SOUND_META[b.sound].color }}
            >
              {SOUND_META[b.sound].label}
            </span>
          ))}
        </div>
      </div>

      <SoundPicker
        open={!!selectedBeatId}
        currentSound={selectedBeat?.sound}
        onSelect={(s) => {
          if (selectedBeatId) assignSound(selectedBeatId, s)
        }}
        onDelete={() => {
          if (selectedBeatId) removeBeat(selectedBeatId)
          setSelectedBeatId(null)
        }}
        onClose={() => setSelectedBeatId(null)}
      />
    </div>
  )
}

type DraggableBeatProps = {
  beat: Beat
  containerRef: React.RefObject<HTMLDivElement>
  bars: number
  onMove: (position: number) => void
  onTap: () => void
}

function DraggableBeat({ beat, containerRef, bars, onMove, onTap }: DraggableBeatProps) {
  return (
    <motion.button
      drag="x"
      dragMomentum={false}
      dragConstraints={containerRef}
      dragElastic={0}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        const container = containerRef.current
        if (!container) return
        const width = container.clientWidth
        const posDelta = info.offset.x / width
        const newPos = quantize(beat.position + posDelta, bars)
        onMove(newPos)
      }}
      onTap={onTap}
      className="absolute top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center shadow-lg border-2 border-white/90 text-xs font-semibold"
      style={{
        left: `calc(${beat.position * 100}% - 20px)`,
        backgroundColor: SOUND_META[beat.sound].color,
        color: 'white',
        touchAction: 'none',
      }}
      whileTap={{ scale: 0.92 }}
    >
      {SOUND_META[beat.sound].label.slice(0, 1)}
    </motion.button>
  )
}
