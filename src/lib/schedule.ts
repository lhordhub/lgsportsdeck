export type BlockType = 'open_play' | 'rental'

export interface ScheduleBlock {
  id: string
  day_of_week: number
  start_minute: number
  end_minute: number
  block_type: BlockType
}

export interface AppSettings {
  paddle_price: number
  racket_price: number
  open_play_price: number
  open_play_max_two_courts: number
  open_play_max_one_court: number
}

export const dayNames = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

export const dayOrder = [1, 2, 3, 4, 5, 6, 0]

export function minutesToTime(minutes: number) {
  if (minutes >= 1440) return '00:00'
  const h = String(Math.floor(minutes / 60)).padStart(2, '0')
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}:${m}`
}

export function timeToMinutes(time: string, isEnd: boolean) {
  const [h, m] = time.split(':').map(Number)
  const value = h * 60 + m
  if (isEnd && value === 0) return 1440
  return value
}

export function formatMinutes(minutes: number) {
  const total = minutes % 1440
  const h24 = Math.floor(total / 60)
  const m = total % 60
  const suffix = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}