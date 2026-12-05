export interface MyStats {
  stars: number
  wins: number
  losses: number
  current_streak: number
  best_streak: number
  rank_name: string | null
  rank_badge: number
  rank_min: number
  next_rank_name: string | null
  next_rank_min: number | null
  position: number | null
  total_ranked: number
}

export interface LeaderboardEntry {
  position: number
  player_id: string
  username: string
  avatar: string | null
  stars: number
  wins: number
  losses: number
  games: number
  winrate: number
  rank_name: string | null
  rank_badge: number
}