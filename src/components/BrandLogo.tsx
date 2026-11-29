import { useState } from 'react'

interface BrandLogoProps {
  size?: 'sm' | 'lg'
  light?: boolean
}

export default function BrandLogo({ size = 'sm', light = true }: BrandLogoProps) {
  const [logoFailed, setLogoFailed] = useState(false)
    const box =
    size === 'lg'
      ? 'h-24 w-24 text-3xl'
      : 'h-12 w-12 text-lg sm:h-14 sm:w-14 sm:text-xl'
  const text = size === 'lg' ? 'text-3xl' : 'text-xl'

  return (
    <div className="flex items-center gap-3">
      <span className={`relative flex shrink-0 items-center justify-center ${box}`}>
        <span className="logo-ring animate-ring absolute -inset-1 rounded-full opacity-70 blur-md" />
        <span className="logo-ring animate-ring absolute inset-0 rounded-full" />
        <span className="absolute inset-0.75 overflow-hidden rounded-full bg-navy-900">
          {logoFailed ? (
            <span className="bg-brand-gradient flex h-full w-full items-center justify-center font-display font-extrabold text-navy-900">
              LG
            </span>
          ) : (
            <img
              src="/logo.png"
              alt="LG Sports Deck logo"
              onError={() => setLogoFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
        </span>
      </span>
      <span
        className={`${text} font-display font-extrabold tracking-tight ${
          light ? 'text-white' : 'text-navy-900'
        }`}
      >
        LG Sports <span className="text-brand-gradient">Deck</span>
      </span>
    </div>
  )
}