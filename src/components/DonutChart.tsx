import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export interface DonutSegment {
  label: string
  value: number
  color: string
}

interface DonutChartProps {
  segments: DonutSegment[]
  centerValue: string
  centerLabel: string
  formatValue?: (value: number) => string
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function DonutChart({
  segments,
  centerValue,
  centerLabel,
  formatValue = (value) => String(value),
}: DonutChartProps) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 50)
    return () => clearTimeout(timer)
  }, [])

  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const gap = segments.filter((s) => s.value > 0).length > 1 ? 2 : 0

  const arcs = segments.map((segment, index) => {
    const before = segments
      .slice(0, index)
      .reduce((sum, s) => sum + s.value, 0)
    return {
      ...segment,
      length: total > 0 ? (segment.value / total) * CIRCUMFERENCE : 0,
      offset: total > 0 ? (before / total) * CIRCUMFERENCE : 0,
      percent: total > 0 ? Math.round((segment.value / total) * 100) : 0,
    }
  })

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg
        viewBox="0 0 120 120"
        className="h-44 w-44 shrink-0"
        role="img"
        aria-label={`${centerLabel}: ${centerValue}`}
      >
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          stroke="#F4E9D1"
          strokeWidth="14"
        />
        {arcs.map(
          (arc) =>
            arc.value > 0 && (
              <circle
                key={arc.label}
                cx="60"
                cy="60"
                r={RADIUS}
                fill="none"
                stroke={arc.color}
                strokeWidth="14"
                strokeDasharray={`${
                  ready ? Math.max(arc.length - gap, 0) : 0
                } ${CIRCUMFERENCE}`}
                strokeDashoffset={-(arc.offset + gap / 2)}
                transform="rotate(-90 60 60)"
                style={{ transition: 'stroke-dasharray 0.9s ease' }}
              />
            ),
        )}
        <text
          x="60"
          y="60"
          textAnchor="middle"
          className="fill-navy-900 font-display text-[15px] font-bold"
        >
          {centerValue}
        </text>
        <text x="60" y="73" textAnchor="middle" className="fill-slate-500 text-[7px]">
          {centerLabel}
        </text>
      </svg>

      <ul className="w-full space-y-2">
        {arcs.map((arc) => (
          <li
            key={arc.label}
            className="flex items-center justify-between gap-3 rounded-xl bg-cream-100 px-3 py-2"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-navy-800">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: arc.color }}
              />
              {arc.label}
            </span>
            <span className="text-sm font-bold text-navy-900">
              {formatValue(arc.value)}
              <span className="ml-2 text-xs font-medium text-slate-400">
                {arc.percent}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface DonutCardProps {
  title: string
  subtitle: string
  icon: LucideIcon
  tone: string
  children: ReactNode
}

export function DonutCard({
  title,
  subtitle,
  icon: Icon,
  tone,
  children,
}: DonutCardProps) {
  return (
    <section className="animate-fade-up rounded-3xl border border-cream-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-navy-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}