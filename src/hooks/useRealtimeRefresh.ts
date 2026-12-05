import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase' // adjust this path, see below

export function useRealtimeRefresh(tables: string[], onChange: () => void) {
  const callback = useRef(onChange)
  useEffect(() => {
    callback.current = onChange
  })

  const key = tables.join(',')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const trigger = () => {
      clearTimeout(timer)
      timer = setTimeout(() => callback.current(), 300)
    }

    const channel = supabase.channel(`rt-${key}-${Math.random().toString(36).slice(2)}`)
    for (const table of key.split(',')) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        trigger,
      )
    }
    channel.subscribe()

    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [key])
}