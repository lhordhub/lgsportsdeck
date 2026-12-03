export interface PaymentAccount {
  id: string
  provider: string
  account_name: string | null
  account_number: string | null
  qr_path: string | null
  notes: string | null
  is_active: boolean
  sort_order: number
}