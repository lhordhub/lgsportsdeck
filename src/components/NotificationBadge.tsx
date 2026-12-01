interface NotificationBadgeProps {
  count: number
  urgent: boolean
}

export default function NotificationBadge({
  count,
  urgent,
}: NotificationBadgeProps) {
  return (
    <span
      className="absolute -right-2.5 -top-2.5 z-10 flex h-7 min-w-7 items-center justify-center"
      aria-label={`${count} new`}
    >
      {urgent && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-40" />
      )}
      <span
        className={`relative flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white px-1.5 text-xs font-bold shadow-lg ${
          urgent ? 'bg-red-500 text-white' : 'bg-navy-900 text-gold-400'
        }`}
      >
        {count > 99 ? '99+' : count}
      </span>
    </span>
  )
}