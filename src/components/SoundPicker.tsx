import { AnimatePresence, motion } from 'framer-motion'
import { getCtx, triggerSound } from '../audio/engine'
import { ALL_SOUNDS, DRUM_SOUNDS, NOTE_SOUNDS, SOUND_META } from '../types'
import type { SoundId } from '../types'

type Props = {
  open: boolean
  currentSound?: SoundId
  onSelect: (sound: SoundId) => void
  onDelete: () => void
  onClose: () => void
}

export function SoundPicker({ open, currentSound, onSelect, onDelete, onClose }: Props) {
  const previewSound = (sound: SoundId) => {
    triggerSound({ id: 'preview', position: 0, sound }, getCtx().currentTime)
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed inset-x-0 bottom-0 bg-[#1a1033] border-t border-white/10 rounded-t-3xl p-6 z-50"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)' }}
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-6" />

            <h3 className="text-white/80 text-xs uppercase tracking-widest mb-3">Drums</h3>
            <div className="grid grid-cols-4 gap-2 mb-6">
              {DRUM_SOUNDS.map((s) => (
                <SoundButton
                  key={s}
                  sound={s}
                  selected={currentSound === s}
                  onTap={() => {
                    previewSound(s)
                    onSelect(s)
                  }}
                />
              ))}
            </div>

            <h3 className="text-white/80 text-xs uppercase tracking-widest mb-3">Notes</h3>
            <div className="grid grid-cols-5 gap-2 mb-6">
              {NOTE_SOUNDS.map((s) => (
                <SoundButton
                  key={s}
                  sound={s}
                  selected={currentSound === s}
                  onTap={() => {
                    previewSound(s)
                    onSelect(s)
                  }}
                />
              ))}
            </div>

            <div className="flex gap-3">
              <button
                onClick={onDelete}
                className="flex-1 py-3 rounded-xl bg-red-500/20 text-red-300 font-medium"
              >
                Delete beat
              </button>
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-xl bg-violet-500 text-white font-medium"
              >
                Done
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function SoundButton({
  sound,
  selected,
  onTap,
}: {
  sound: SoundId
  selected: boolean
  onTap: () => void
}) {
  const meta = SOUND_META[sound]
  return (
    <button
      onClick={onTap}
      className={`py-4 rounded-xl font-medium text-sm transition ${
        selected ? 'ring-2 ring-white' : ''
      }`}
      style={{ backgroundColor: `${meta.color}33`, color: meta.color }}
    >
      <div className="text-lg leading-none">{meta.emoji}</div>
      <div className="mt-1 text-white/90 text-xs">{meta.label}</div>
    </button>
  )
}

export { ALL_SOUNDS }
