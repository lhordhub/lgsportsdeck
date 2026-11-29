import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

interface BackLinkProps {
  to: string
  label?: string
}

export default function BackLink({
  to,
  label = 'Back to dashboard',
}: BackLinkProps) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-3 rounded-full border border-orange-500/30 bg-white py-1.5 pl-1.5 pr-5 text-sm font-bold text-navy-900 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-lg hover:shadow-orange-500/25"
    >
      <span className="bg-brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-navy-900 transition group-hover:-translate-x-0.5">
        <ArrowLeft className="h-5 w-5" strokeWidth={2.5} />
      </span>
      {label}
    </Link>
  )
}