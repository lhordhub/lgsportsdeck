import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import NotificationBadge from './NotificationBadge'

interface PhotoTileProps {
  title: string
  text: string
  to: string
  icon: LucideIcon
  tone: string
  image: string
  badge?: number
  urgent?: boolean
}

export default function PhotoTile({
  title,
  text,
  to,
  icon: Icon,
  tone,
  image,
  badge = 0,
  urgent = false,
}: PhotoTileProps) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="animate-fade-up group relative transition hover:-translate-y-1">
      {badge > 0 && <NotificationBadge count={badge} urgent={urgent} />}

      <Link
        to={to}
        className="block overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm transition group-hover:border-orange-500/40 group-hover:shadow-lg"
      >
        <div className="relative h-28 overflow-hidden sm:h-32">
          {failed ? (
            <div className="bg-brand-gradient h-full w-full opacity-70" />
          ) : (
            <img
              src={image}
              alt=""
              loading="lazy"
              onError={() => setFailed(true)}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-navy-900/35 via-transparent to-transparent" />
        </div>

        <div className="px-5 pb-5">
          <span className="relative z-10 -mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-white p-1 shadow-md">
            <span
              className={`flex h-full w-full items-center justify-center rounded-xl ${tone}`}
            >
              <Icon className="h-6 w-6" />
            </span>
          </span>

          <h2 className="mt-3 flex items-center justify-between text-lg font-bold text-navy-900">
            {title}
            <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-orange-500" />
          </h2>
          <p className="mt-1 text-sm text-slate-500">{text}</p>
        </div>
      </Link>
    </div>
  )
}