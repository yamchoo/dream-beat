import { useCallback, useMemo, useReducer } from 'react'
import type { Beat, SoundId, Track } from '../types'

type Action =
  | { type: 'addBeat'; beat: Beat }
  | { type: 'removeBeat'; id: string }
  | { type: 'setBpm'; bpm: number }
  | { type: 'setBars'; bars: 2 | 4 | 8 }
  | { type: 'clear' }
  | { type: 'load'; track: Track }

const INITIAL: Track = {
  bpm: 90,
  bars: 4,
  beats: [],
}

function reducer(state: Track, action: Action): Track {
  switch (action.type) {
    case 'addBeat':
      return { ...state, beats: [...state.beats, action.beat] }
    case 'removeBeat':
      return { ...state, beats: state.beats.filter((b) => b.id !== action.id) }
    case 'setBpm':
      return { ...state, bpm: Math.max(60, Math.min(140, action.bpm)) }
    case 'setBars':
      return { ...state, bars: action.bars }
    case 'clear':
      return { ...state, beats: [] }
    case 'load':
      return action.track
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

  const loadTrack = useCallback((next: Track) => {
    dispatch({ type: 'load', track: next })
  }, [])

  const api = useMemo(
    () => ({ track, addBeat, removeBeat, setBpm, setBars, clear, loadTrack }),
    [track, addBeat, removeBeat, setBpm, setBars, clear, loadTrack],
  )

  return api
}

export type TrackApi = ReturnType<typeof useTrack>
