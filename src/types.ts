export type DrumId = 'kick' | 'snare' | 'hat' | 'clap'
export type NoteId = 'C' | 'D' | 'E' | 'G' | 'A'
export type SoundId = DrumId | NoteId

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

export const ALL_SOUNDS: SoundId[] = ['kick', 'snare', 'hat', 'clap', 'C', 'D', 'E', 'G', 'A']
export const DRUM_SOUNDS: DrumId[] = ['kick', 'snare', 'hat', 'clap']
export const NOTE_SOUNDS: NoteId[] = ['C', 'D', 'E', 'G', 'A']

export const SOUND_META: Record<SoundId, { label: string; color: string; emoji: string }> = {
  kick: { label: 'Kick', color: '#f43f5e', emoji: '🥁' },
  snare: { label: 'Snare', color: '#f97316', emoji: '🪘' },
  hat: { label: 'Hi-Hat', color: '#eab308', emoji: '✨' },
  clap: { label: 'Clap', color: '#ec4899', emoji: '👏' },
  C: { label: 'C', color: '#22d3ee', emoji: '🎵' },
  D: { label: 'D', color: '#38bdf8', emoji: '🎵' },
  E: { label: 'E', color: '#818cf8', emoji: '🎵' },
  G: { label: 'G', color: '#a78bfa', emoji: '🎵' },
  A: { label: 'A', color: '#c084fc', emoji: '🎵' },
}
