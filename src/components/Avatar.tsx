import { supabase } from '../lib/supabase'
import AvatarArt from './AvatarArt'
import { avatarPresets } from './avatarList'

interface AvatarProps {
  value: string | null | undefined
  name: string
  className?: string
  textClassName?: string
}

export default function Avatar({
  value,
  name,
  className = 'h-10 w-10',
  textClassName = 'text-base',
}: AvatarProps) {
  const initial = name.charAt(0).toUpperCase()
  const presetId = value?.startsWith('preset:') ? value.slice(7) : null
  const isPreset = presetId !== null && avatarPresets.some((p) => p.id === presetId)

  let content
  if (isPreset && presetId) {
    content = <AvatarArt id={presetId} className="h-full w-full" />
  } else if (value?.startsWith('upload:')) {
    const url = supabase.storage
      .from('avatars')
      .getPublicUrl(value.slice(7)).data.publicUrl
    content = <img src={url} alt="" className="h-full w-full object-cover" />
  } else {
    content = (
      <span
        className={`bg-brand-gradient flex h-full w-full items-center justify-center font-display font-extrabold text-navy-900 ${textClassName}`}
      >
        {initial}
      </span>
    )
  }

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full ${className}`}
    >
      {content}
    </span>
  )
}