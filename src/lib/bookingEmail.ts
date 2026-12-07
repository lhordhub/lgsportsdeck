import { supabase } from './supabase'

export async function sendBookingEmail(
  kind: 'rental' | 'open_play',
  id: string,
) {
  const { data, error } = await supabase.functions.invoke(
    'send-booking-email',
    { body: { kind, id } },
  )

  if (error) {
    return 'We could not send the confirmation email, but your request was received.'
  }
  if (data?.sent === true) {
    return "We emailed your booking details to your linked Google account. If you don't see it, check your Spam folder and mark it as Not spam."
  }
  return null
}