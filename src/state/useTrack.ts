import { useCallback, useMemo, useReducer } from 'react'
import type { Beat, SoundId, Track } from '../types'
import { quantize } from '../audio/engine'

type Action =
  | { type: 'addBeat'; beat: Beat }
  | { type: 'moveBeat'; id: string; position: number }
  | { type: 'assignSound'; id: string; sound: SoundId }
  | { type: 'removeBeat'; id: string }
  | { type: 'setBpm'; bpm: number }
  | { type: 'setBars'; bars: 2 | 4 | 8 }
  | { type: 'clear' }

const INITIAL: Track = {
  bpm: 90,
  bars: 4,
  beats: [],
}

function reducer(state: Track, action: Action): Track {
  switch (action.type) {
    case 'addBeat':
      return { ...state, beats: [...state.beats, action.beat] }
    case 'moveBeat':
      return {
        ...state,
        beats: state.beats.map((b) =>
          b.id === action.id ? { ...b, position: quantize(action.position, state.bars) } : b,
        ),
      }
    case 'assignSound':
      return {
        ...state,
        beats: state.beats.map((b) => (b.id === action.id ? { ...b, sound: action.sound } : b)),
      }
    case 'removeBeat':
      return { ...state, beats: state.beats.filter((b) => b.id !== action.id) }
    case 'setBpm':
      return { ...state, bpm: Math.max(60, Math.min(140, action.bpm)) }
    case 'setBars':
      return { ...state, bars: action.bars }
    case 'clear':
      return { ...state, beats: [] }
  }
}

export function useTrack() {
  const [track, dispatch] = useReducer(reducer, INITIAL)

  const addBeat = useCallback((position: number, sound: SoundId = 'kick') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    dispatch({
      type: 'addBeat',
      beat: { id, position, sound },
    })
  }, [])

  const moveBeat = useCallback((id: string, position: number) => {
    dispatch({ type: 'moveBeat', id, position })
  }, [])

  const assignSound = useCallback((id: string, sound: SoundId) => {
    dispatch({ type: 'assignSound', id, sound })
  }, [])

  const removeBeat = useCallback((id: string) => {
    dispatch({ type: 'removeBeat', id })
  }, [])

  const setBpm = useCallback((bpm: number) => {
    dispatch({ type: 'setBpm', bpm })
  }, [])

  const setBars = useCallback((bars: 2 | 4 | 8) => {
    dispatch({ type: 'setBars', bars })
  }, [])

  const clear = useCallback(() => {
    dispatch({ type: 'clear' })
  }, [])

  const api = useMemo(
    () => ({ track, addBeat, moveBeat, assignSound, removeBeat, setBpm, setBars, clear }),
    [track, addBeat, moveBeat, assignSound, removeBeat, setBpm, setBars, clear],
  )

  return api
}

export type TrackApi = ReturnType<typeof useTrack>
