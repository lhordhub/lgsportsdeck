import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6.9.16'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FRESH_MS = 30 * 60 * 1000

interface Row {
  label: string
  value: string
}

interface Account {
  provider: string
  account_name: string | null
  account_number: string | null
  qr_path: string | null
  notes: string | null
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function esc(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function peso(value: number) {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function dateText(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function timeText(iso: string) {
  return new Date(iso).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-PH', {
    timeZone: 'Asia/Manila',
    month: 'long',
    day: 'numeric',
  })
}

function buildEmail(input: {
  name: string
  what: string
  isOpenPlay: boolean
  rows: Row[]
  total: number
  online: boolean
  accounts: Account[]
  supabaseUrl: string
  siteUrl: string
  venueName: string
  venueAddress: string
  rules: string[]
}) {
  const {
    name,
    what,
    isOpenPlay,
    rows,
    total,
    online,
    accounts,
    supabaseUrl,
    siteUrl,
    venueName,
    venueAddress,
    rules,
  } = input

  const arrival = isOpenPlay
    ? 'Show it to the admin to check in and join the open play queue.'
    : 'Show it to the court admin when you arrive.'

  const steps = online
    ? [
        'Pay the total amount to any of the accounts below.',
        'Open My bookings and requests in the app and upload a screenshot of your receipt.',
        'The admin checks your payment and approves your booking.',
        `Once approved, your QR permit appears in My bookings and requests. ${arrival}`,
      ]
    : [
        'Pay at the venue. The admin approves your booking once the payment is received.',
        'After approval, your QR permit appears in My bookings and requests.',
        arrival,
      ]

  const detailsHtml = rows
    .map(
      (row) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid #F1D9A3;font-size:14px;color:#64748B;">${esc(row.label)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid #F1D9A3;font-size:14px;font-weight:700;color:#0B1426;">${esc(row.value)}</td></tr>`,
    )
    .join('')

  const accountsHtml =
    accounts.length === 0
      ? '<p style="margin:0;font-size:14px;color:#64748B;">No payment account is listed right now. Please contact the club to arrange payment.</p>'
      : accounts
          .map((account) => {
            const qr = account.qr_path
              ? `<img src="${esc(`${supabaseUrl}/storage/v1/object/public/gcash-qr/${encodeURIComponent(account.qr_path)}`)}" alt="${esc(account.provider)} QR code" width="160" height="160" style="display:block;margin-top:10px;border:1px solid #F1D9A3;border-radius:8px;background:#ffffff;" />`
              : ''
            const holder = account.account_name
              ? `<div style="font-size:14px;margin-top:6px;">Name: <strong>${esc(account.account_name)}</strong></div>`
              : ''
            const number = account.account_number
              ? `<div style="font-size:14px;margin-top:4px;">Number: <strong>${esc(account.account_number)}</strong></div>`
              : ''
            const notes = account.notes
              ? `<div style="font-size:12px;color:#64748B;margin-top:6px;">${esc(account.notes)}</div>`
              : ''
            return `<div style="border:1px solid #F1D9A3;border-radius:12px;padding:14px;margin-bottom:12px;background:#FFFCF5;"><div style="font-size:16px;font-weight:800;">${esc(account.provider)}</div>${holder}${number}${notes}${qr}</div>`
          })
          .join('')

  const stepsHtml = steps
    .map(
      (step, index) =>
        `<tr><td valign="top" style="padding:6px 12px 6px 0;font-size:14px;font-weight:800;color:#F5B301;">${index + 1}.</td><td style="padding:6px 0;font-size:14px;line-height:1.5;">${esc(step)}</td></tr>`,
    )
    .join('')

  const button = siteUrl
    ? `<p style="margin:16px 0 0;"><a href="${esc(siteUrl)}/player/rentals" style="display:inline-block;background:#F5B301;color:#0B1426;font-weight:700;font-size:14px;text-decoration:none;padding:12px 22px;border-radius:10px;">Open My bookings and requests</a></p>`
    : ''

  const rulesHtml =
    rules.length === 0
      ? ''
      : `<tr><td style="padding:0 28px 28px;"><div style="background:#FFF8EB;border:1px solid #F1D9A3;border-radius:12px;padding:18px;"><div style="font-size:16px;font-weight:800;margin-bottom:10px;">Court rules and regulations</div>${rules
          .map(
            (rule) =>
              `<p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#0B1426;">${esc(rule)}</p>`,
          )
          .join('')}</div></td></tr>`

  const paySection = online
    ? `<tr><td style="padding:0 28px 8px;"><div style="font-size:16px;font-weight:800;margin-bottom:10px;">How to pay</div>${accountsHtml}${button}</td></tr>`
    : `<tr><td style="padding:0 28px 8px;"><div style="font-size:16px;font-weight:800;margin-bottom:10px;">How to pay</div><p style="margin:0;font-size:14px;line-height:1.5;">You chose to pay onsite. Please pay <strong>${esc(peso(total))}</strong> at the venue. Your booking is approved once the admin receives the payment.</p></td></tr>`

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background:#FFF8EB;font-family:Arial,Helvetica,sans-serif;color:#0B1426;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF8EB;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #F1D9A3;">
<tr><td style="background:#0B1426;padding:26px 28px;text-align:center;">
<div style="font-size:24px;font-weight:800;color:#ffffff;">LG Sports <span style="color:#F5B301;">Deck</span></div>
<div style="font-size:12px;color:#FFD75E;margin-top:6px;">${esc(venueName)}</div>
</td></tr>
<tr><td style="height:4px;background:#F5B301;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:28px 28px 8px;">
<div style="font-size:22px;font-weight:800;line-height:1.3;">Hi ${esc(name)}, welcome to LG Sports Deck!</div>
<p style="margin:12px 0 0;font-size:15px;line-height:1.6;">Thank you for booking with us. We received your ${esc(what)} request, and it is now waiting for payment and approval. Here are your booking details.</p>
</td></tr>
<tr><td style="padding:12px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${detailsHtml}</table>
</td></tr>
<tr><td style="padding:4px 28px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0B1426;border-radius:12px;"><tr>
<td style="padding:16px 18px;font-size:14px;color:#ffffff;">Total to pay</td>
<td align="right" style="padding:16px 18px;font-size:22px;font-weight:800;color:#F5B301;">${esc(peso(total))}</td>
</tr></table>
</td></tr>
${paySection}
<tr><td style="padding:16px 28px 8px;">
<div style="font-size:16px;font-weight:800;margin-bottom:6px;">What happens next</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${stepsHtml}</table>
</td></tr>
<tr><td style="padding:16px 28px 20px;">
<div style="font-size:16px;font-weight:800;margin-bottom:6px;">Where to find us</div>
<p style="margin:0;font-size:14px;line-height:1.5;">${esc(venueName)}<br />${esc(venueAddress)}</p>
</td></tr>
${rulesHtml}
<tr><td style="background:#FFF8EB;padding:18px 28px;text-align:center;font-size:12px;color:#64748B;">
This is an automated message from LG Sports Deck about your booking.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`

  const textLines: string[] = [
    `Hi ${name}, welcome to LG Sports Deck!`,
    '',
    `Thank you for booking with us. We received your ${what} request, and it is now waiting for payment and approval.`,
    '',
    'BOOKING DETAILS',
    ...rows.map((row) => `${row.label}: ${row.value}`),
    `Total to pay: ${peso(total)}`,
    '',
    'HOW TO PAY',
  ]

  if (online) {
    if (accounts.length === 0) {
      textLines.push('No payment account is listed right now. Please contact the club.')
    }
    for (const account of accounts) {
      textLines.push(account.provider)
      if (account.account_name) textLines.push(`  Name: ${account.account_name}`)
      if (account.account_number) textLines.push(`  Number: ${account.account_number}`)
      if (account.notes) textLines.push(`  ${account.notes}`)
    }
    if (siteUrl) textLines.push('', `Upload your receipt: ${siteUrl}/player/rentals`)
  } else {
    textLines.push(
      `You chose to pay onsite. Please pay ${peso(total)} at the venue. Your booking is approved once the admin receives the payment.`,
    )
  }

  textLines.push(
    '',
    'WHAT HAPPENS NEXT',
    ...steps.map((step, index) => `${index + 1}. ${step}`),
    '',
    'WHERE TO FIND US',
    venueName,
    venueAddress,
  )

  if (rules.length > 0) {
    textLines.push('', 'COURT RULES AND REGULATIONS', ...rules)
  }

  return { html, text: textLines.join('\n') }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const gmailUser = Deno.env.get('GMAIL_USER')
  const gmailPass = Deno.env.get('GMAIL_APP_PASSWORD')
  const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '')

  if (!gmailUser || !gmailPass) {
    return json({ error: 'Email is not configured' }, 500)
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Not authenticated' }, 401)

  const admin = createClient(supabaseUrl, serviceKey)

  const token = authHeader.replace('Bearer ', '')
  const { data: userData, error: userError } = await admin.auth.getUser(token)
  if (userError || !userData.user) return json({ error: 'Not authenticated' }, 401)
  const user = userData.user

  let payload: { kind?: string; id?: string }
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Invalid request body' }, 400)
  }

  const kind = payload.kind
  const id = payload.id ?? ''
  if ((kind !== 'rental' && kind !== 'open_play') || !UUID.test(id)) {
    return json({ error: 'Invalid request' }, 400)
  }

  const isOpenPlay = kind === 'open_play'
  const table = isOpenPlay ? 'open_play_requests' : 'reservations'
  const columns = isOpenPlay
    ? 'id, player_id, status, created_at, email_sent_at, amount, payment_method, session_start, session_end, paddle_rental'
    : 'id, player_id, status, created_at, email_sent_at, amount, payment_method, start_at, end_at, hours, sport, paddle_count, courts(name)'

  const { data: found } = await admin
    .from(table)
    .select(columns)
    .eq('id', id)
    .maybeSingle()
  const booking = found as Record<string, any> | null

  if (!booking || booking.player_id !== user.id) {
    return json({ error: 'Booking not found' }, 404)
  }
  if (booking.email_sent_at) return json({ sent: false, reason: 'already_sent' })
  if (!['awaiting_payment', 'awaiting_confirmation'].includes(booking.status)) {
    return json({ sent: false, reason: 'not_pending' })
  }
  if (Date.now() - new Date(booking.created_at).getTime() > FRESH_MS) {
    return json({ sent: false, reason: 'too_old' })
  }

  const { data: fullUser } = await admin.auth.admin.getUserById(user.id)
  const googleIdentity = fullUser.user?.identities?.find(
    (identity) => identity.provider === 'google',
  )
  const recipient = googleIdentity?.identity_data?.email
  if (typeof recipient !== 'string' || !recipient) {
    return json({ sent: false, reason: 'no_google_email' })
  }

  const { data: claimed } = await admin
    .from(table)
    .update({ email_sent_at: new Date().toISOString() })
    .eq('id', id)
    .is('email_sent_at', null)
    .select('id')
  if (!claimed || claimed.length === 0) {
    return json({ sent: false, reason: 'already_sent' })
  }

  const online = booking.payment_method === 'gcash'

  const [profileResult, settingsResult, accountsResult] = await Promise.all([
    admin
      .from('profiles')
      .select('username, full_name')
      .eq('id', user.id)
      .maybeSingle(),
    admin
      .from('app_settings')
      .select('court_rules, venue_name, venue_address')
      .eq('id', 1)
      .maybeSingle(),
    online
      ? admin
          .from('payment_accounts')
          .select('provider, account_name, account_number, qr_path, notes')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true })
      : Promise.resolve({ data: [] as Account[] }),
  ])

  const profile = profileResult.data as {
    username: string
    full_name: string | null
  } | null
  const settings = settingsResult.data as {
    court_rules: string
    venue_name: string
    venue_address: string
  } | null

  const name = profile?.full_name || profile?.username || 'there'
  const rules = (settings?.court_rules ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')

  let rows: Row[]
  if (isOpenPlay) {
    rows = [
      { label: 'Booking type', value: 'Open play' },
      { label: 'Date', value: dateText(booking.session_start) },
      {
        label: 'Session time',
        value: `${timeText(booking.session_start)} to ${timeText(booking.session_end)}`,
      },
      {
        label: 'Paddle',
        value: booking.paddle_rental ? 'Renting a paddle' : 'Own paddle',
      },
      { label: 'Payment', value: online ? 'Online payment' : 'Pay onsite' },
    ]
  } else {
    const badminton = booking.sport === 'badminton'
    rows = [
      { label: 'Booking type', value: 'Court rental' },
      { label: 'Court', value: booking.courts?.name ?? 'Court' },
      { label: 'Sport', value: badminton ? 'Badminton' : 'Pickleball' },
      { label: 'Date', value: dateText(booking.start_at) },
      {
        label: 'Time',
        value: `${timeText(booking.start_at)} to ${timeText(booking.end_at)}`,
      },
      { label: 'Hours', value: String(booking.hours) },
      {
        label: badminton ? 'Rackets' : 'Paddles',
        value: String(booking.paddle_count),
      },
      { label: 'Payment', value: online ? 'Online payment' : 'Pay onsite' },
    ]
  }

  const { html, text } = buildEmail({
    name,
    what: isOpenPlay ? 'open play' : 'court rental',
    isOpenPlay,
    rows,
    total: Number(booking.amount),
    online,
    accounts: (accountsResult.data as Account[] | null) ?? [],
    supabaseUrl,
    siteUrl,
    venueName: settings?.venue_name ?? 'Luckygold Plaza',
    venueAddress:
      settings?.venue_address ?? '58 Ortigas Avenue Ext., Brgy. Rosario, Pasig City',
    rules,
  })

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: gmailPass },
  })

  try {
    await transporter.sendMail({
      from: `LG Sports Deck <${gmailUser}>`,
      to: recipient,
      subject: isOpenPlay
        ? `We received your open play request for ${shortDate(booking.session_start)}`
        : `We received your ${booking.courts?.name ?? 'court'} rental request for ${shortDate(booking.start_at)}`,
      html,
      text,
    })
  } catch (error) {
    await admin.from(table).update({ email_sent_at: null }).eq('id', id)
    return json(
      {
        sent: false,
        error: 'Email could not be sent',
        detail: (error as Error).message.slice(0, 300),
      },
      502,
    )
  }

  return json({ sent: true })
})