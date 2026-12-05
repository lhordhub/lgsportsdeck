import Avatar from './Avatar'
import RankBadge from './RankBadge'

interface PlayerChipProps {
  username: string
  avatar: string | null
  rankName: string | null
  rankBadge: number
  stars?: number
  you?: boolean
  size?: 'sm' | 'md'
}

export default function PlayerChip({
  username,
  avatar,
  rankName,
  rankBadge,
  stars,
  you = false,
  size = 'md',
}: PlayerChipProps) {
  const avatarSize = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12'
  const badgeSize = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11'

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar
        value={avatar}
        name={username}
        className={avatarSize}
        textClassName={size === 'sm' ? 'text-sm' : 'text-lg'}
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-bold text-navy-900">
          <span className="truncate">{username}</span>
          {you && (
            <span className="shrink-0 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
              You
            </span>
          )}
        </p>
        <p className="truncate text-xs text-slate-500">
          {rankName ?? 'Unranked'}
          {stars !== undefined && ` · ${stars} ★`}
        </p>
      </div>
      <span title={rankName ?? 'Unranked'}>
        <RankBadge badge={rankBadge} className={`${badgeSize} shrink-0`} />
      </span>
    </div>
  )
}