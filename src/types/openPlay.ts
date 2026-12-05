export type QueueMode = 'automatic' | 'manual'
export type WinnerRule = 'stay_on_court' | 'back_of_list'

export interface SessionInfo {
  id: string
  status: 'queuing' | 'closed'
  mode: QueueMode
  winner_rule: WinnerRule
  session_start: string
  session_end: string
}

export interface QueuePlayer {
  player_id: string
  username: string
  avatar: string | null
  checked_in_at: string
  queue_since: string | null
  state: 'waiting' | 'staying' | 'playing'
  stay_court_id: string | null
  stars: number
  wins: number
  losses: number
  rank_name: string | null
  rank_badge: number
}

export interface RemovedPlayer {
  player_id: string
  username: string
  avatar: string | null
}

export interface MatchPlayer {
  player_id: string
  username: string
  avatar: string | null
  team: 1 | 2
  stars: number
  rank_name: string | null
  rank_badge: number
}

export interface OpenPlayMatch {
  id: string
  court_id: string
  court_name: string
  status: 'playing' | 'finished' | 'cancelled'
  team_size: 1 | 2
  started_at: string
  ended_at: string | null
  winner_team: 1 | 2 | null
  players: MatchPlayer[]
}

export interface SessionState {
  session: SessionInfo | null
  players: QueuePlayer[]
  removed: RemovedPlayer[]
  matches: OpenPlayMatch[]
  approved: number
}

export interface OpenPlayCourt {
  id: string
  name: string
  is_active: boolean
}