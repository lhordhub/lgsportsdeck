import { useState } from 'react'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  light?: boolean
  showAddress?: boolean
}

const boxSizes = {
  sm: 'h-12 w-12 text-lg sm:h-14 sm:w-14 sm:text-xl',
  md: 'h-20 w-20 text-2xl',
  lg: 'h-24 w-24 text-3xl',
}

const textSizes = {
  sm: 'text-xl sm:text-2xl',
  md: 'text-2xl',
  lg: 'text-4xl',
}

const addressSizes = {
  sm: 'text-xs',
  md: 'text-[11px] sm:text-xs',
  lg: 'text-sm',
}

export default function BrandLogo({
  size = 'sm',
  light = true,
  showAddress = false,
}: BrandLogoProps) {
  const [logoFailed, setLogoFailed] = useState(false)

  return (
    <div className="flex items-center gap-3">
      <span
        className={`relative flex shrink-0 items-center justify-center ${boxSizes[size]}`}
      >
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

      <div>
        <p
          className={`font-display font-extrabold leading-tight tracking-tight ${textSizes[size]} ${
            light ? 'text-white' : 'text-navy-900'
          }`}
        >
          LG Sports <span className="text-brand-gradient">Deck</span>
        </p>
        {showAddress && (
          <p
            className={`mt-1 leading-snug ${addressSizes[size]} ${
              light ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            <span className="block">Luckygold Plaza</span>
            <span className="block">58 Ortigas Avenue Ext.</span>
            <span className="block">Brgy. Rosario, Pasig City</span>
          </p>
        )}
      </div>
    </div>
  )
}