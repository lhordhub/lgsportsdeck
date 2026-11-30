import { Clock } from 'lucide-react'
import { useNow } from '../lib/useNow'

export default function LiveClock() {
  const now = useNow()

  const time =
    now > 0
      ? new Date(now)
          .toLocaleTimeString('en-PH', {
            timeZone: 'Asia/Manila',
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
          })
          .toUpperCase()
      : '--:--:--'

  return (
    <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold tabular-nums text-navy-800">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-500 opacity-70" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-orange-500" />
      </span>
      <Clock className="h-4 w-4 text-orange-500" />
      {time}
      <span className="text-[10px] font-semibold text-slate-400">PHT</span>
    </span>
  )
}