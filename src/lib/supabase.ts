import { createClient } from '@supabase/supabase-js'

const REMEMBER_KEY = 'lgsd-remember'
const SESSION_COOKIE = 'lgsd-session'

export function setRememberMe(remember: boolean) {
  localStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false')
  if (!remember) {
    document.cookie = `${SESSION_COOKIE}=1; path=/; SameSite=Lax`
  }
}

function clearSessionIfBrowserWasClosed() {
  const forgetOnClose = localStorage.getItem(REMEMBER_KEY) === 'false'
  const browserStillOpen = new RegExp(`(?:^|; )${SESSION_COOKIE}=`).test(
    document.cookie,
  )

  if (forgetOnClose && !browserStillOpen) {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('sb-'))
      .forEach((key) => localStorage.removeItem(key))
    localStorage.removeItem(REMEMBER_KEY)
  }
}

clearSessionIfBrowserWasClosed()

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)