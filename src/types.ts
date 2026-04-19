export type DrumId = 'kick' | 'snare' | 'hat' | 'clap'
export type SoundId = DrumId

export type Beat = {
  id: string
  position: number
  sound: SoundId
}

export type Track = {
  bpm: number
  bars: 2 | 4 | 8
  beats: Beat[]
}

export const DRUM_SOUNDS: DrumId[] = ['kick', 'snare', 'hat', 'clap']

export const SOUND_META: Record<DrumId, { label: string; color: string; emoji: string }> = {
  kick: { label: 'Kick', color: '#f43f5e', emoji: '🥁' },
  snare: { label: 'Snare', color: '#f97316', emoji: '🪘' },
  hat: { label: 'Hi-Hat', color: '#eab308', emoji: '✨' },
  clap: { label: 'Clap', color: '#ec4899', emoji: '👏' },
}
