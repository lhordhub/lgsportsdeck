export interface RefundRow {
  id: string
  reservation_id: string | null
  open_play_request_id: string | null
  amount: number
  method: 'onsite' | 'online'
  status: 'pending' | 'approved' | 'rejected'
  decision_note: string | null
}