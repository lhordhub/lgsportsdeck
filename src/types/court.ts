export type CourtType = 'indoor' | 'outdoor'

export interface Court {
  id: string
  name: string
  description: string | null
  court_type: CourtType
  reserve_rate: number
  open_play_rate: number
  max_players: number
  is_active: boolean
  created_at: string
}