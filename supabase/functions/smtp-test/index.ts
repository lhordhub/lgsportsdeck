import nodemailer from 'npm:nodemailer@6.9.16'

Deno.serve(async () => {
  const user = Deno.env.get('GMAIL_USER')
  const pass = Deno.env.get('GMAIL_APP_PASSWORD')

  if (!user || !pass) {
    return new Response('Gmail is not configured', { status: 500 })
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  })

  try {
    const info = await transporter.sendMail({
      from: `LG Sports Deck <${user}>`,
      to: user,
      subject: 'Test from LG Sports Deck',
      text: 'It works! Gmail SMTP can send email for LG Sports Deck.',
      html: '<h2>It works!</h2><p>Gmail SMTP can send email for LG Sports Deck.</p>',
    })
    return new Response(`Sent. Message id: ${info.messageId}`)
  } catch (error) {
    return new Response(`Failed: ${(error as Error).message}`, { status: 500 })
  }
})