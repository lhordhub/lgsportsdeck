import BrandLogo from './BrandLogo'
import { PickleballBall } from './SportIcons'

interface LoadingScreenProps {
  message: string
}

export default function LoadingScreen({ message }: LoadingScreenProps) {
  return (
    <div className="bg-court relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute -right-16 top-16 h-56 w-56 animate-float rounded-full bg-brand-gradient opacity-80 shadow-glow" />
      <div className="pointer-events-none absolute bottom-16 left-10 h-16 w-16 animate-bounce-ball rounded-full bg-gold-400/80" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 animate-spin-slow rounded-full border-4 border-dashed border-white/10" />

      <div className="relative z-10 flex flex-col items-center gap-6">
        <BrandLogo size="md" showAddress />
        <PickleballBall className="h-16 w-16 animate-bounce-ball drop-shadow-xl" />
        <p className="font-display text-lg font-semibold text-white">
          {message}
        </p>
      </div>
    </div>
  )
}